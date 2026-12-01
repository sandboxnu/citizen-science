import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import { EditButton } from '@/components/ui/edit-button';

const meta = {
  title: 'UI/EditButton',
  component: EditButton,
  args: { onPress: fn(), accessibilityLabel: 'Edit location' },
} satisfies Meta<typeof EditButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
