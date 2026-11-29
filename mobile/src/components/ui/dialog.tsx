import * as AlertDialog from '@rn-primitives/alert-dialog';
import { SymbolView } from 'expo-symbols';
import { Children, type ReactElement, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

/**
 * The handoff file's "modal" (not in the Figma library). Rendered in a React Native `Modal` rather than an
 * rn-primitives portal so it also shows above screens that are themselves native modals.
 *
 *   <Dialog open={open} onOpenChange={setOpen}>
 *     <DialogClose />
 *     <DialogTitle icon={...}>Delete this report?</DialogTitle>
 *     <DialogDescription>...</DialogDescription>
 *     <DialogActions>
 *       <DialogCancel><Button label="Cancel" variant="tertiary" /></DialogCancel>
 *       <Button label="Delete" variant="destructive" onPress={handleDelete} />
 *     </DialogActions>
 *   </Dialog>
 */
export function Dialog({ open, onOpenChange, children }: DialogProps) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => onOpenChange(false)}>
      <AlertDialog.Root open={open} onOpenChange={onOpenChange} style={styles.root}>
        <AlertDialog.Overlay style={styles.overlay}>
          <AlertDialog.Cancel style={StyleSheet.absoluteFill} accessibilityLabel="Close" />
          <AlertDialog.Content style={styles.card}>{children}</AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Root>
    </Modal>
  );
}

/** The x in the top-right corner. */
export function DialogClose() {
  return (
    <AlertDialog.Cancel asChild>
      <Pressable style={styles.close} hitSlop={Spacing.two} accessibilityRole="button" accessibilityLabel="Close">
        <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={20} tintColor={Palette.text.neutral.deep} />
      </Pressable>
    </AlertDialog.Cancel>
  );
}

export function DialogTitle({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.titleRow}>
      {icon}
      <AlertDialog.Title style={styles.title}>{children}</AlertDialog.Title>
    </View>
  );
}

export function DialogDescription({ children }: { children: ReactNode }) {
  return <AlertDialog.Description style={styles.description}>{children}</AlertDialog.Description>;
}

/** Any other content, e.g. a form field or a list, spaced like the description. */
export function DialogBody({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.body, style]}>{children}</View>;
}

/** A row of buttons that share the width equally. */
export function DialogActions({ children }: { children: ReactNode }) {
  return (
    <View style={styles.actions}>
      {Children.map(children, (child) => (child ? <View style={styles.action}>{child}</View> : null))}
    </View>
  );
}

/** Wraps a button so pressing it closes the dialog (after its own onPress, if any). */
export function DialogCancel({ children }: { children: ReactElement }) {
  return <AlertDialog.Cancel asChild>{children}</AlertDialog.Cancel>;
}

const styles = StyleSheet.create({
  // Root renders a View too; without flex it collapses to the card's height and the overlay can't fill the screen.
  root: { flex: 1 },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    backgroundColor: Palette.backdrop,
  },
  card: {
    backgroundColor: Palette.background.neutral.primary,
    borderRadius: Spacing.two,
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.eleven,
    paddingBottom: Spacing.five,
  },
  close: { alignSelf: 'flex-end' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginBottom: Spacing.two },
  title: { ...Type.title, color: Palette.text.neutral.deep, flexShrink: 1 },
  description: { ...Type.body, color: Palette.text.neutral.dark },
  body: { marginTop: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.four },
  action: { flex: 1 },
});
