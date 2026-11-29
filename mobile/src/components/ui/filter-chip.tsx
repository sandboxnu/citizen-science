import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

export type FilterChipProps = {
  label: string;
  active: boolean;
  icon: ImageSource | number;
  trailingIcon: ImageSource | number;
  onPress: () => void;
  accessibilityLabel: string;
  onTrailingPress?: () => void;
  trailingAccessibilityLabel?: string;
};

/**
 * Design-system filter chip (Figma "Map Overlay & Timeframe Button"): a rounded pill, white by default and blue when
 * active. With `onTrailingPress`, the trailing icon is its own button (e.g. an x that removes an applied filter).
 */
export function FilterChip({
  label,
  active,
  icon,
  trailingIcon,
  onPress,
  accessibilityLabel,
  onTrailingPress,
  trailingAccessibilityLabel,
}: FilterChipProps) {
  const chipStyle = [styles.chip, active ? styles.chipActive : styles.chipInactive];
  const content = (
    <>
      <Image source={icon} style={styles.icon} />
      <Text style={[styles.chipText, active ? styles.chipTextActive : styles.chipTextInactive]}>{label}</Text>
    </>
  );

  if (!onTrailingPress) {
    return (
      <Pressable
        style={[...chipStyle, styles.chipPadding]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}>
        {content}
        <Image source={trailingIcon} style={styles.icon} />
      </Pressable>
    );
  }

  return (
    <View style={chipStyle}>
      <Pressable
        style={[styles.chipBody, styles.chipBodyLeading]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}>
        {content}
      </Pressable>
      <Pressable
        style={[styles.chipBody, styles.chipBodyTrailing]}
        onPress={onTrailingPress}
        hitSlop={Spacing.two}
        accessibilityRole="button"
        accessibilityLabel={trailingAccessibilityLabel}>
        <Image source={trailingIcon} style={styles.icon} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 16, height: 16 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    borderRadius: 30,
  },
  chipPadding: { padding: Spacing.ten },
  chipBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.ten,
  },
  chipBodyLeading: { paddingLeft: Spacing.ten, paddingRight: Spacing.half },
  chipBodyTrailing: { paddingLeft: Spacing.half, paddingRight: Spacing.ten },
  chipActive: { backgroundColor: Palette.brand.primary.light },
  chipInactive: { backgroundColor: Palette.background.neutral.primary },
  chipText: Type.subtitle,
  chipTextActive: { color: Palette.background.neutral.primary },
  chipTextInactive: { color: Palette.text.neutral.dark },
});
