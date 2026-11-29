import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text } from 'react-native';

import { FontFamily, ReportColors, Spacing } from '@/constants/theme';

export function AddEvidenceRow({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.evidenceRow, styles.evidenceDivider]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Add ${title} as evidence`}>
      <Text style={[styles.evidenceText, styles.addEvidenceText]}>Add “{title}”</Text>
      <SymbolView
        name={{ ios: 'plus', android: 'add', web: 'add' }}
        size={20}
        tintColor={ReportColors.tileSelectedText}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  evidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.seven,
  },
  evidenceDivider: {
    borderBottomWidth: 1,
    borderBottomColor: ReportColors.cardBorder,
  },
  evidenceText: { flex: 1, gap: Spacing.one },
  addEvidenceText: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: ReportColors.tileSelectedText,
  },
});
