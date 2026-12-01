import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { Palette, Spacing } from '@/constants/theme';

import { FilterChip } from '@/components/ui/filter-chip';

const meta = {
  title: 'UI/FilterChip',
  component: FilterChip,
  args: {
    label: 'Timeframe',
    active: false,
    icon: require('@/assets/images/mapIcons/timer-dark.svg'),
    trailingIcon: require('@/assets/images/mapIcons/chevron-down-dark.svg'),
    onPress: fn(),
    accessibilityLabel: 'Open timeframe filter',
  },
  // The chips sit on the map, so show them on a gray background like the map tiles.
  decorators: [
    (Story) => (
      <View style={{ padding: Spacing.three, backgroundColor: Palette.background.neutral.secondary, alignItems: 'flex-start' }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Inactive: Story = {};

export const Active: Story = {
  args: {
    active: true,
    icon: require('@/assets/images/mapIcons/timer-light.svg'),
    trailingIcon: require('@/assets/images/mapIcons/chevron-down-light.svg'),
  },
};

/** An applied filter: the x is its own button that removes the filter. */
export const Removable: Story = {
  args: {
    label: 'Flooding',
    active: true,
    icon: require('@/assets/images/mapIcons/waves.svg'),
    trailingIcon: require('@/assets/images/mapIcons/close.svg'),
    accessibilityLabel: 'Open map overlay filters',
    onTrailingPress: fn(),
    trailingAccessibilityLabel: 'Remove flooding overlay',
  },
};
