import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';

import { TextField } from '@/components/ui/text-field';

const meta = {
  title: 'UI/TextField',
  component: TextField,
  args: { label: 'Email', placeholder: 'you@example.com' },
  render: function Render(args) {
    const [value, setValue] = useState('');
    return <TextField {...args} value={value} onChangeText={setValue} />;
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Required: Story = { args: { required: true } };
export const WithError: Story = { args: { required: true, error: 'Enter a valid email address' } };
export const Password: Story = { args: { label: 'Password', placeholder: '', secureTextEntry: true } };
