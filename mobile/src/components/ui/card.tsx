import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

type CardProps = {
  /** `gray` fills the card; `default` is white with a light border. */
  variant?: 'default' | 'gray';
  title?: string;
  /** 20px icon before the title. */
  icon?: ReactNode;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Design-system card (Figma "Card"): an optional icon and title over body content. Plain strings in `children` get
 * the body text style.
 */
export function Card({ variant = 'default', title, icon, children, style }: CardProps) {
  return (
    <View style={[styles.card, variant === 'gray' && styles.gray, style]}>
      {title ? (
        <View style={styles.header}>
          {icon}
          <Text style={styles.title}>{title}</Text>
        </View>
      ) : null}
      {typeof children === 'string' ? <Text style={styles.body}>{children}</Text> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.one,
    padding: Spacing.seven,
    borderRadius: Spacing.two,
    borderWidth: 1,
    borderColor: Palette.background.neutral.secondary,
    backgroundColor: Palette.background.neutral.primary,
  },
  gray: { backgroundColor: Palette.background.neutral.secondary },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  title: { ...Type.heading, color: Palette.text.neutral.dark },
  body: { ...Type.body, color: Palette.text.neutral.dark },
});
