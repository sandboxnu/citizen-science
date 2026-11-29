import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamily, ProfileColors, Spacing } from '@/constants/theme';

type ProfileFieldProps = {
  label: string;
  value: string;
  onEdit: () => void;
};

export function ProfileField({ label, value, onEdit }: ProfileFieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.fieldBody}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue}>{value}</Text>
      </View>
      <Pressable
        style={styles.editButton}
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${label.toLowerCase()}`}>
        <SymbolView
          name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
          size={12}
          tintColor={ProfileColors.primary}
        />
        <Text style={styles.editText}>Edit</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ProfileColors.border,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.seven,
    paddingVertical: Spacing.seven,
  },
  fieldBody: { flex: 1, gap: Spacing.one },
  fieldLabel: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.label },
  fieldValue: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.text },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: ProfileColors.primary,
    borderRadius: 500,
    paddingHorizontal: Spacing.seven,
    paddingVertical: Spacing.two,
  },
  editText: { fontFamily: FontFamily.regular, fontSize: 12, color: ProfileColors.primary },
});
