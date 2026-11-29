import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamily, ReportColors, Spacing } from '@/constants/theme';
import type { ConcernType } from '@/lib/reports';

export type EvidenceOption = {
  value: ConcernType;
  title: string;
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
      accessibilityLabel={`${option.title}. ${option.description}`}
      accessibilityState={{ checked: selected }}>
      <View style={styles.evidenceText}>
        <Text style={styles.evidenceTitle}>{option.title}</Text>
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
    borderBottomWidth: 1,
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
});
