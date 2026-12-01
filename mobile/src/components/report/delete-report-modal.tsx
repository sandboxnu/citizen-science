import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamily, ReportColors, Spacing } from '@/constants/theme';

type DeleteReportModalProps = {
  visible: boolean;
  onClose: () => void;
  onDelete: () => void;
};

export function DeleteReportModal({ visible, onClose, onDelete }: DeleteReportModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.modalCard} accessibilityViewIsModal>
          <Pressable
            style={styles.modalClose}
            onPress={onClose}
            hitSlop={Spacing.two}
            accessibilityRole="button"
            accessibilityLabel="Close">
            <SymbolView
              name={{ ios: 'xmark', android: 'close', web: 'close' }}
              size={20}
              tintColor={ReportColors.modalText}
            />
          </Pressable>

          <View style={styles.modalTitleRow}>
            <SymbolView
              name={{ ios: 'trash', android: 'delete', web: 'delete' }}
              size={22}
              tintColor={ReportColors.destructive}
            />
            <Text style={styles.modalTitle} accessibilityRole="header">
              Delete this report?
            </Text>
          </View>
          <Text style={styles.modalBody}>
            Your evidence selections and any photos you added will be deleted. This can’t be undone.
          </Text>

          <View style={styles.modalActions}>
            <Pressable style={[styles.button, styles.modalButton]} onPress={onClose} accessibilityRole="button">
              <Text style={[styles.buttonText, styles.modalCancelText]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.modalButton, styles.deleteButton]}
              onPress={onDelete}
              accessibilityRole="button">
              <Text style={[styles.buttonText, styles.deleteText]}>Delete report</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.seven,
    borderRadius: 8,
  },
  buttonText: { fontFamily: FontFamily.regular, fontSize: 16, lineHeight: 22 },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    backgroundColor: ReportColors.overlay,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    paddingHorizontal: Spacing.eleven,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.eleven,
    gap: Spacing.two,
    borderRadius: 8,
    backgroundColor: ReportColors.background,
  },
  modalClose: {
    position: 'absolute',
    top: Spacing.three,
    right: Spacing.three,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.seven,
  },
  modalTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 20,
    color: ReportColors.modalText,
  },
  modalBody: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 19.6,
    color: ReportColors.modalText,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: Spacing.three,
  },
  modalButton: { flex: 1 },
  modalCancelText: { color: ReportColors.modalText },
  deleteButton: { backgroundColor: ReportColors.destructive },
  deleteText: { color: ReportColors.onPrimary },
});
