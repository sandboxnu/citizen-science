import { Image, type ImageSource } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BorderWidth, FontFamily, ReportColors, Spacing } from '@/constants/theme';
import { concernLabel, type ConcernType } from '@/lib/reports';

export type EvidenceOption = {
  value: ConcernType;
  description: string;
  icon: ImageSource;
};

type EvidenceRowProps = {
  option: EvidenceOption;
  selected: boolean;
  showDivider: boolean;
  onPress: () => void;
};

export function EvidenceRow({ option, selected, showDivider, onPress }: EvidenceRowProps) {
  return (
    <Pressable
      style={[styles.evidenceRow, showDivider && styles.evidenceDivider, selected && styles.evidenceRowSelected]}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={`${concernLabel(option.value)}. ${option.description}`}
      accessibilityState={{ checked: selected }}>
      <View style={styles.evidenceText}>
        <Text style={styles.evidenceTitle}>{concernLabel(option.value)}</Text>
        <Text style={styles.evidenceDescription}>{option.description}</Text>
      </View>
      <Image
        source={option.icon}
        style={styles.icon}
        contentFit="contain"
        tintColor={selected ? ReportColors.tileSelectedText : ReportColors.text}
      />
    </Pressable>
  );
}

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
  icon: { width: 36, height: 36 },
  evidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.seven,
  },
  evidenceDivider: {
    borderBottomWidth: BorderWidth.default,
    borderBottomColor: ReportColors.cardBorder,
  },
  evidenceRowSelected: { backgroundColor: ReportColors.tileSelectedBackground },
  evidenceText: { flex: 1, gap: Spacing.one },
  evidenceTitle: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: ReportColors.tileSelectedText,
  },
  evidenceDescription: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 16.8,
    color: ReportColors.tileText,
  },
  addEvidenceText: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    color: ReportColors.tileSelectedText,
  },
  selectedEvidenceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.seven,
    paddingVertical: Spacing.eleven,
    borderWidth: BorderWidth.default,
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
