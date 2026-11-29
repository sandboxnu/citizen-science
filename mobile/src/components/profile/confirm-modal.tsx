import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamily, ProfileColors, Spacing } from '@/constants/theme';

type ConfirmModalProps = {
  visible: boolean;
  icon: SymbolViewProps['name'];
  iconColor: string;
  title: string;
  message: string;
  confirmLabel: string;
  confirmColor: string;
  cancelColor: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmModal({
  visible,
  icon,
  iconColor,
  title,
  message,
  confirmLabel,
  confirmColor,
  cancelColor,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        {/* Swallow presses on the card so they don't dismiss the dialog. */}
        <Pressable style={styles.dialog} onPress={() => {}}>
          <Pressable
            style={styles.closeButton}
            onPress={onCancel}
            hitSlop={Spacing.two}
            accessibilityRole="button"
            accessibilityLabel="Close">
            <SymbolView
              name={{ ios: 'xmark', android: 'close', web: 'close' }}
              size={20}
              tintColor={ProfileColors.text}
            />
          </Pressable>
          <View style={styles.dialogTitleRow}>
            <SymbolView name={icon} size={18} tintColor={iconColor} />
            <Text style={styles.dialogTitle}>{title}</Text>
          </View>
          <Text style={styles.dialogMessage}>{message}</Text>
          <View style={styles.dialogActions}>
            <Pressable style={styles.dialogCancel} onPress={onCancel}>
              <Text style={[styles.dialogCancelText, { color: cancelColor }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.dialogConfirm, { backgroundColor: confirmColor }]}
              onPress={onConfirm}>
              <Text style={styles.dialogConfirmText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    backgroundColor: ProfileColors.backdrop,
  },
  dialog: {
    backgroundColor: ProfileColors.background,
    borderRadius: Spacing.two,
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.eleven,
    paddingBottom: Spacing.five,
  },
  closeButton: { alignSelf: 'flex-end', marginRight: Spacing.one, marginBottom: Spacing.one },
  dialogTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.two,
  },
  dialogTitle: { fontSize: 20, fontFamily: FontFamily.semiBold, color: ProfileColors.dialogText },
  dialogMessage: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.dialogMessageText, lineHeight: 16.8 },
  dialogActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.four,
  },
  dialogCancel: { flex: 1, alignItems: 'center', paddingVertical: Spacing.ten },
  dialogCancelText: { fontFamily: FontFamily.regular, fontSize: 14 },
  dialogConfirm: {
    flex: 1,
    alignItems: 'center',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.ten,
  },
  dialogConfirmText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.onPrimary },
});
