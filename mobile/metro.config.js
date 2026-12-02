const { getDefaultConfig } = require('expo/metro-config');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');

const config = getDefaultConfig(__dirname);

// Storybook is bundled in every dev build (the dev menu toggles it, see src/app/_layout.tsx) and left out of release
// builds, where Metro swaps its imports for empty modules. liteMode uses @storybook/react-native-ui-lite, which is
// pure JS. The full UI needs react-native-svg, a native module that would mean rebuilding the dev client.
module.exports = withStorybook(config, {
  enabled: process.env.NODE_ENV !== 'production',
  liteMode: true,
});
