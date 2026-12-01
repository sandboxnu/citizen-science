import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

import { BottomSheet, BottomSheetHeader } from './bottom-sheet';
import { Button } from './button';

const meta = {
  title: 'UI/BottomSheet',
  component: BottomSheet,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof BottomSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Drag the handle or the header down, or tap the backdrop, to close. */
export const Default: Story = {
  args: { visible: true, onClose: () => {} },
  render: function Render() {
    const [visible, setVisible] = useState(true);
    return (
      <View>
        <Button label="Open sheet" onPress={() => setVisible(true)} />
        <BottomSheet visible={visible} onClose={() => setVisible(false)} accessibilityLabel="Close map overlay">
          <BottomSheetHeader>
            <Text style={{ ...Type.title, color: Palette.text.neutral.deep, paddingHorizontal: Spacing.four }}>
              Map Overlay
            </Text>
          </BottomSheetHeader>
          <View style={{ padding: Spacing.four, gap: Spacing.three }}>
            <Text style={{ ...Type.body, color: Palette.text.neutral.dark }}>
              Customize which disaster boundaries you would like to see on the map.
            </Text>
            <Button label="Done" onPress={() => setVisible(false)} />
          </View>
        </BottomSheet>
      </View>
    );
  },
};
