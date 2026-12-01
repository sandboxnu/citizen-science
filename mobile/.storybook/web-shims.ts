import { readFile } from 'node:fs/promises';

import type { Plugin as EsbuildPlugin } from 'esbuild';
import type { Plugin as VitePlugin } from 'vite';

// Small source patches for native-first packages running in Storybook's browser build (Vite instead of Metro).
const PATCHES: { file: RegExp; patch: (code: string) => string }[] = [
  {
    // Imports used only as types, compiled to real imports.
    file: /expo-modules-core\/build\/ts-declarations\/global\.js$/,
    patch: () => 'export {};',
  },
  {
    file: /expo-symbols\/build\/SymbolView\.js$/,
    patch: (code) =>
      code
        // PlatformColor is Android/iOS only; SymbolView calls it only when Platform.OS === 'android'.
        .replace(
          "import { Platform, PlatformColor, Text, View } from 'react-native';",
          "import { Platform, Text, View } from 'react-native';\nconst PlatformColor = () => undefined;"
        )
        // Vite turns `require('./font.ttf')` into a module object, not Metro's URL string.
        .replace('uri: font.font', 'uri: font.font?.default ?? font.font'),
  },
  {
    // The native alert-dialog (see main.ts) moves screen-reader focus with findNodeHandle, which throws on web.
    file: /@rn-primitives\/hooks\/dist\/index\.mjs$/,
    patch: (code) => code.replace('const node = findNodeHandle(ref.current);', 'const node = null;'),
  },
];

const FILTER = new RegExp(PATCHES.map((p) => p.file.source).join('|'));

function patch(id: string, code: string) {
  const match = PATCHES.find((p) => p.file.test(id));
  return match ? match.patch(code) : null;
}

const ASSET_REQUIRE = /require\((['"])([^'"]+\.(?:ttf|otf|png|jpe?g|svg))\1\)/g;

// Expo font packages are ES modules that `require()` their .ttf files, which Metro allows. The dev server's
// pre-bundler converts these, but `storybook build` leaves them as-is and the page throws "require is not defined".
function assetRequiresToImports(code: string) {
  const imports: string[] = [];
  const body = code.replace(ASSET_REQUIRE, (_match, _quote, path: string) => {
    const name = `__expoAsset${imports.length}`;
    imports.push(`import ${name} from ${JSON.stringify(path)};`);
    return name;
  });
  return imports.length ? `${imports.join('\n')}\n${body}` : null;
}

/** For `storybook build` (Rollup). */
export const webShimsVite: VitePlugin = {
  name: 'expo-web-shims',
  enforce: 'pre',
  transform(code, id) {
    let patched = patch(id, code);
    if (id.includes('/node_modules/@expo-google-fonts/')) patched = assetRequiresToImports(patched ?? code) ?? patched;
    return patched === null ? null : { code: patched, map: null };
  },
};

/** For `storybook dev`, which pre-bundles node_modules with esbuild. */
export const webShimsEsbuild: EsbuildPlugin = {
  name: 'expo-web-shims',
  setup(build) {
    build.onLoad({ filter: FILTER }, async ({ path }) => ({
      contents: patch(path, await readFile(path, 'utf8')) ?? undefined,
      loader: 'js',
    }));
  },
};
