import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { FontFamily, ProfileColors, Spacing } from '@/constants/theme';

type EditingFieldProps = {
  label: string;
  initialValue: string;
  onCancel: () => void;
  onSave: (value: string) => void;
};
// Inline editor that replaces a field's card while it's being edited.
export function EditingField({ label, initialValue, onCancel, onSave }: EditingFieldProps) {
  const [value, setValue] = useState(initialValue);

  return (
    <View style={styles.editingField}>
      <Text style={styles.editingLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={setValue}
        autoFocus
        autoCapitalize={label === 'Name' ? 'words' : 'none'}
        keyboardType={label === 'Email' ? 'email-address' : 'default'}
        accessibilityLabel={label}
      />
      <View style={styles.editingActions}>
        <Pressable style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
        <Pressable style={styles.saveButton} onPress={() => onSave(value)}>
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  editingField: {
    gap: Spacing.seven,
    backgroundColor: ProfileColors.editingBackground,
    borderWidth: 1,
    borderColor: ProfileColors.editingBorder,
    borderRadius: Spacing.one,
    padding: Spacing.three,
  },
  editingLabel: { fontFamily: FontFamily.regular, fontSize: 12, color: ProfileColors.text },
  input: {
    backgroundColor: ProfileColors.background,
    borderWidth: 1,
    borderColor: ProfileColors.inputBorder,
    borderRadius: Spacing.one,
    paddingHorizontal: Spacing.seven,
    paddingVertical: Spacing.seven,
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: ProfileColors.text,
  },
  editingActions: { flexDirection: 'row', gap: Spacing.two },
  cancelButton: {
    backgroundColor: ProfileColors.background,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.ten,
  },
  cancelText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.primary },
  saveButton: {
    backgroundColor: ProfileColors.primary,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.ten,
  },
  saveText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.onPrimary },
});
