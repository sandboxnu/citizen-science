import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from './button';
import { Dialog, DialogActions, DialogBody, DialogCancel, DialogClose, DialogDescription, DialogTitle } from './dialog';
import { TextField } from './text-field';

const meta = {
  title: 'UI/Dialog',
  component: Dialog,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

// Dialog's own props are supplied by each render, so the stories don't need args.
const noArgs = { open: true, onOpenChange: () => {}, children: null };

export const Confirm: Story = {
  args: noArgs,
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <View>
        <Button label="Open dialog" onPress={() => setOpen(true)} />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogClose />
          <DialogTitle>Delete this report?</DialogTitle>
          <DialogDescription>
            This removes the report and its photos from the community feed. You can&apos;t undo this.
          </DialogDescription>
          <DialogActions>
            <DialogCancel>
              <Button label="Cancel" variant="tertiary" />
            </DialogCancel>
            <Button label="Delete report" variant="destructive" onPress={() => setOpen(false)} />
          </DialogActions>
        </Dialog>
      </View>
    );
  },
};

export const WithForm: Story = {
  args: noArgs,
  render: function Render() {
    const [open, setOpen] = useState(true);
    const [name, setName] = useState('');
    return (
      <View>
        <Button label="Open dialog" onPress={() => setOpen(true)} />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogClose />
          <DialogTitle>Edit username</DialogTitle>
          <DialogBody>
            <TextField label="Username" required value={name} onChangeText={setName} />
          </DialogBody>
          <DialogActions>
            <DialogCancel>
              <Button label="Cancel" variant="tertiary" />
            </DialogCancel>
            <Button label="Save" onPress={() => setOpen(false)} disabled={!name} />
          </DialogActions>
        </Dialog>
      </View>
    );
  },
};
