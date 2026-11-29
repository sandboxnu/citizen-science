import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { Palette, Spacing, Type } from '@/constants/theme';

export type TagVariant = 'primary' | 'secondary' | 'tertiary' | 'warning' | 'success';

const COLORS: Record<TagVariant, { background: string; text: string }> = {
  primary: { background: Palette.brand.primary.default, text: Palette.background.neutral.primary },
  secondary: { background: Palette.brand.secondary.active, text: Palette.background.neutral.primary },
  tertiary: { background: Palette.background.neutral.secondary, text: Palette.text.neutral.dark },
  warning: { background: Palette.brand.accent.default, text: Palette.background.neutral.primary },
  success: { background: Palette.brand.success.default, text: Palette.background.neutral.primary },
};

type TagProps = {
  label: string;
  variant?: TagVariant;
  /** Optional 12px icon before the label. */
  icon?: ReactNode;
  /** Shows an x that calls this, for removable tags (e.g. an applied filter). */
  onRemove?: () => void;
};

/** Design-system tag (Figma "tag"): a small filled label, optionally removable. */
export function Tag({ label, variant = 'primary', icon, onRemove }: TagProps) {
  const colors = COLORS[variant];
  return (
    <View style={[styles.tag, { backgroundColor: colors.background }]}>
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
      {onRemove ? (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${label}`}>
          <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={12} tintColor={colors.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
    paddingHorizontal: Spacing.seven,
    paddingVertical: 6,
    borderRadius: Spacing.one,
  },
  icon: { width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
  label: { ...Type.subtitle, flexShrink: 1 },
});
