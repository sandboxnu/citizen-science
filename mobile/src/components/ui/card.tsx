import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { BorderWidth, Palette, Spacing } from '@/constants/theme';

type CardProps = {
  variant?: 'default' | 'gray';
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Border only. The Figma title styling differs between the profile and alerts designs, so each use
 * lays out its own content.
 */
export function Card({ variant = 'default', children, style }: CardProps) {
  return <View style={[styles.card, variant === 'gray' && styles.gray, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.seven,
    borderRadius: Spacing.two,
    borderWidth: BorderWidth.default,
    borderColor: Palette.background.neutral.secondary,
    backgroundColor: Palette.background.neutral.primary,
  },
  gray: { backgroundColor: Palette.background.neutral.secondary },
});
