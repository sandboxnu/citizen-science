import type { Preview } from '@storybook/react-native';
import { View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

const preview: Preview = {
  parameters: {
    controls: { matchers: { color: /(background|color)$/i } },
  },
  decorators: [
    (Story) => (
      <View style={{ flex: 1, padding: Spacing.four, backgroundColor: Palette.background.neutral.primary }}>
        <Story />
      </View>
    ),
  ],
};

export default preview;
