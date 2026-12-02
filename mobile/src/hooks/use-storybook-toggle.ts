import { registerDevMenuItems } from 'expo-dev-client';
import { useEffect, useState } from 'react';

// `npm run storybook` sets this so the app opens into Storybook.
const OPEN_INTO_STORYBOOK = process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true';

/** Whether to show Storybook instead of the app; the dev menu's "Toggle Storybook" flips it. Always false in release. */
export function useStorybookToggle(): boolean {
  const [showStorybook, setShowStorybook] = useState(OPEN_INTO_STORYBOOK);

  useEffect(() => {
    if (!__DEV__) return;
    registerDevMenuItems([
      { name: 'Toggle Storybook', callback: () => setShowStorybook((shown) => !shown), shouldCollapse: true },
    ]);
  }, []);

  return __DEV__ && showStorybook;
}
