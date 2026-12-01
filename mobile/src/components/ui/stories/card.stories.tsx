import type { Meta, StoryObj } from '@storybook/react-native';
import { Text } from 'react-native';

import { Palette, Type } from '@/constants/theme';

import { Card } from '@/components/ui/card';

const meta = {
  title: 'UI/Card',
  component: Card,
  argTypes: { variant: { control: 'inline-radio', options: ['default', 'gray'] } },
  // Children go in render, not args: args must be serializable, and a React element isn't.
  render: (args) => (
    <Card {...args}>
      <Text style={{ ...Type.body, color: Palette.text.neutral.dark }}>Card content. Each use lays out its own.</Text>
    </Card>
  ),
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Gray: Story = { args: { variant: 'gray' } };
