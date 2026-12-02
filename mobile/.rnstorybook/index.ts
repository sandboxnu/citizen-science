// Keep this import first: it sets up polyfills that must run before any other Storybook package loads.
import { view } from './storybook.requires';

import { LiteUI } from '@storybook/react-native-ui-lite';

// Storybook remembers the selected story across reloads in memory only. Keeping it across launches would need
// @react-native-async-storage/async-storage, a native module.
const memory = new Map<string, string>();

const StorybookUIRoot = view.getStorybookUI({
  CustomUIComponent: LiteUI,
  storage: {
    getItem: async (key) => memory.get(key) ?? null,
    setItem: async (key, value) => {
      memory.set(key, value);
    },
  },
});

export default StorybookUIRoot;
