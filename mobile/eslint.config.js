// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const storybook = require('eslint-plugin-storybook');

const SPACING_PROPS = '/^((padding|margin)(Top|Bottom|Left|Right|Horizontal|Vertical|Start|End)?|gap|rowGap|columnGap)$/';
const SPACING_MESSAGE =
  'Use a Spacing token from constants/theme.ts for padding, margin and gap (0 is fine). If no token fits, ask design before adding one.';

module.exports = defineConfig([
  expoConfig,
  storybook.configs['flat/recommended'],
  {
    ignores: ['dist/*', 'storybook-static/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'warn',
        { selector: `Property[key.name=${SPACING_PROPS}] > Literal[value>0]`, message: SPACING_MESSAGE },
        { selector: `Property[key.name=${SPACING_PROPS}] > UnaryExpression > Literal[value>0]`, message: SPACING_MESSAGE },
      ],
    },
  },
]);
