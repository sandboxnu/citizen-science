import * as AlertDialog from '@rn-primitives/alert-dialog';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Button, type ButtonVariant } from '@/components/ui/button';
import { Palette, Spacing, Type } from '@/constants/theme';

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  icon?: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  confirmVariant?: Extract<ButtonVariant, 'primary' | 'destructive'>;
  cancelLabel?: string;
  /** Black by default, as in the Figma delete dialog. */
  cancelColor?: string;
};

/**
 * The handoff file's "modal" (not in the Figma library). Rendered in a React Native `Modal` rather than an
 * rn-primitives portal so it also shows above screens that are themselves native modals.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  message,
  icon,
  confirmLabel,
  onConfirm,
  confirmVariant = 'primary',
  cancelLabel = 'Cancel',
  cancelColor = Palette.text.neutral.deep,
}: DialogProps) {
  const close = () => onOpenChange(false);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <AlertDialog.Root open={open} onOpenChange={onOpenChange} style={styles.root}>
        <AlertDialog.Overlay style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
          <AlertDialog.Content style={styles.card}>
            <Pressable
              style={styles.close}
              onPress={close}
              hitSlop={Spacing.two}
              accessibilityRole="button"
              accessibilityLabel="Close">
              <SymbolView
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                size={20}
                tintColor={Palette.text.neutral.deep}
              />
            </Pressable>
            <View style={styles.titleRow}>
              {icon}
              <AlertDialog.Title style={styles.title}>{title}</AlertDialog.Title>
            </View>
            <AlertDialog.Description style={styles.message}>{message}</AlertDialog.Description>
            <View style={styles.actions}>
              <AlertDialog.Cancel asChild>
                <Button label={cancelLabel} variant="tertiary" labelColor={cancelColor} onPress={close} style={styles.action} />
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button label={confirmLabel} variant={confirmVariant} onPress={onConfirm} style={styles.action} />
              </AlertDialog.Action>
            </View>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Root>
    </Modal>
  );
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
  message: { ...Type.body, color: Palette.text.neutral.dark },
  actions: { flexDirection: 'row', gap: Spacing.two, marginTop: Spacing.four },
  action: { flex: 1 },
});
