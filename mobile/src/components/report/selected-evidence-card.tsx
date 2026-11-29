import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamily, ReportColors, Spacing } from '@/constants/theme';

export function SelectedEvidenceCard({ title, onRemove }: { title: string; onRemove: () => void }) {
  return (
    <View style={styles.selectedEvidenceCard}>
      <Text style={styles.selectedEvidenceTitle}>{title}</Text>
      <Pressable
        onPress={onRemove}
        hitSlop={Spacing.two}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${title}`}>
        <SymbolView
          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
          size={20}
          tintColor={ReportColors.tileSelectedText}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  selectedEvidenceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.seven,
    paddingVertical: Spacing.eleven,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: ReportColors.tileBorder,
  },
  selectedEvidenceTitle: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: ReportColors.tileSelectedText,
  },
});
