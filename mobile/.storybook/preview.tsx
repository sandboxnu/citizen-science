import {
  Figtree_400Regular,
  Figtree_400Regular_Italic,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  useFonts,
} from '@expo-google-fonts/figtree';
import type { Preview } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Palette, Spacing } from '@/constants/theme';

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    controls: { matchers: { color: /(background|color)$/i } },
  },
  decorators: [
    (Story) => {
      // Same fonts as app/_layout.tsx; Type tokens name these families directly.
      const [fontsLoaded] = useFonts({
        Figtree_400Regular,
        Figtree_400Regular_Italic,
        Figtree_500Medium,
        Figtree_600SemiBold,
        Figtree_700Bold,
      });
      if (!fontsLoaded) return <></>;
      return (
        <SafeAreaProvider>
          <View style={{ padding: Spacing.four, backgroundColor: Palette.background.neutral.primary, minHeight: '100%' }}>
            <Story />
          </View>
        </SafeAreaProvider>
      );
    },
  ],
};

export default preview;
