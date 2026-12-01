import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { fn } from 'storybook/test';

import { SearchBar } from '@/components/ui/search-bar';

const meta = {
  title: 'UI/SearchBar',
  component: SearchBar,
  args: { value: '', onChangeText: fn(), placeholder: 'Search for a location' },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <SearchBar {...args} value={value} onChangeText={setValue} />;
  },
} satisfies Meta<typeof SearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
/** The clear (x) button shows once there is text. */
export const WithText: Story = { args: { value: 'Boston, MA' } };
