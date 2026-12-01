const { getDefaultConfig } = require('expo/metro-config');
const { withStorybook } = require('@storybook/react-native/metro/withStorybook');

const config = getDefaultConfig(__dirname);

// Storybook is only bundled for `npm run storybook`; otherwise Metro swaps its imports for empty modules.
// liteMode uses @storybook/react-native-ui-lite, which is pure JS. The full UI needs react-native-svg, a native
// module that would mean rebuilding the dev client.
module.exports = withStorybook(config, {
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true',
  liteMode: true,
});
