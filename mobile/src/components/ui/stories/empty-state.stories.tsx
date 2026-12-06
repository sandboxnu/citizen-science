import type { Meta, StoryObj } from '@storybook/react-native';

import { EmptyState } from '@/components/ui/empty-state';

const meta = {
  title: 'UI/EmptyState',
  component: EmptyState,
  args: { title: 'There are no alerts yet.', body: 'Alerts will show up here.' },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const CaughtUp: Story = { args: { title: 'You’re all caught!', body: 'New alerts will appear here.' } };
