import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { Text } from 'react-native';

import { Palette, Type } from '@/constants/theme';

import { Card } from './card';

const meta = {
  title: 'UI/Card',
  component: Card,
  args: {
    children: <Text style={{ ...Type.body, color: Palette.text.neutral.dark }}>Card content. Each use lays out its own.</Text>,
  },
  argTypes: { variant: { control: 'inline-radio', options: ['default', 'gray'] } },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Gray: Story = { args: { variant: 'gray' } };
