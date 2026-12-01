import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';
import { fn } from 'storybook/test';

import { Spacing } from '@/constants/theme';

import { Button } from '@/components/ui/button';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { label: 'Submit report', onPress: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'tertiary', 'destructive'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Tertiary: Story = { args: { variant: 'tertiary', label: 'Cancel' } };
export const Destructive: Story = { args: { variant: 'destructive', label: 'Delete report' } };
export const Disabled: Story = { args: { disabled: true } };
export const Loading: Story = { args: { loading: true } };

export const AllVariants: Story = {
  render: (args) => (
    <View style={{ gap: Spacing.three }}>
      {(['primary', 'secondary', 'tertiary', 'destructive'] as const).map((variant) => (
        <View key={variant} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
          <Button {...args} variant={variant} label={variant} />
          <Button {...args} variant={variant} label={`${variant} disabled`} disabled />
          <Button {...args} variant={variant} label={variant} loading />
        </View>
      ))}
    </View>
  ),
};
