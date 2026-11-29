import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

type CardProps = {
  /** `gray` fills the card; `default` is white. Both have the light grey border. */
  variant?: 'default' | 'gray';
  children?: ReactNode;
  /** Layout for the contents (padding, row direction, gap, ...). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Design-system card (Figma "Card"): a rounded container with a light grey border. It sets no title or text styles;
 * each use lays out its own content, e.g. an alert's "Impacts" section or a profile field row.
 */
export function Card({ variant = 'default', children, style }: CardProps) {
  return <View style={[styles.card, variant === 'gray' && styles.gray, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.seven,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: Palette.background.neutral.secondary,
    backgroundColor: Palette.background.neutral.primary,
  },
  gray: { backgroundColor: Palette.background.neutral.secondary },
});
