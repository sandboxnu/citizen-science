import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/react-native-web-vite';

import { webShimsEsbuild, webShimsVite } from './web-shims';

// Storybook renders the components in a browser through react-native-web, so it runs without the simulator or a
// dev-client rebuild. SF Symbols and native gestures still need checking on iOS.
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  framework: {
    name: '@storybook/react-native-web-vite',
    options: {
      modulesToTranspile: ['@rn-primitives', 'react-native-reanimated', 'react-native-worklets'],
      // Reanimated needs its Babel plugin for `useAnimatedStyle` and friends, as in the app's Metro build.
      pluginReactOptions: { babel: { plugins: ['react-native-worklets/plugin'] } },
    },
  },
  async viteFinal(viteConfig) {
    viteConfig.resolve ??= {};
    viteConfig.resolve.alias = {
      ...viteConfig.resolve.alias,
      // The app only ships on iOS/Android. rn-primitives' web build of alert-dialog is a different component
      // (it requires Cancel inside Content), so use the native one, which react-native-web renders fine.
      '@rn-primitives/alert-dialog': fileURLToPath(
        new URL('../node_modules/@rn-primitives/alert-dialog/dist/alert-dialog.mjs', import.meta.url)
      ),
      '@/assets': fileURLToPath(new URL('../assets', import.meta.url)),
      '@': fileURLToPath(new URL('../src', import.meta.url)),
    };
    viteConfig.define = { ...viteConfig.define, 'process.env.EXPO_OS': JSON.stringify('web') };
    viteConfig.plugins = [...(viteConfig.plugins ?? []), webShimsVite];
    viteConfig.optimizeDeps ??= {};
    viteConfig.optimizeDeps.esbuildOptions ??= {};
    viteConfig.optimizeDeps.esbuildOptions.plugins = [...(viteConfig.optimizeDeps.esbuildOptions.plugins ?? []), webShimsEsbuild];
    return viteConfig;
  },
};

export default config;
