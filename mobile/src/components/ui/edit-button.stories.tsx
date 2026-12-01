import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { fn } from 'storybook/test';

import { EditButton } from './edit-button';

const meta = {
  title: 'UI/EditButton',
  component: EditButton,
  args: { onPress: fn(), accessibilityLabel: 'Edit location' },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof EditButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
