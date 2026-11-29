import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

/**
 * Design-system button (Figma "Buttons"). `primary`, `secondary` and `tertiary` match the Figma types, and their
 * pressed look is the Figma "Active" state. `destructive` is the orange confirm button in delete dialogs.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

type ButtonProps = {
  label: string;
  /** Optional so the button can sit inside `<Link asChild>`, which supplies it. */
  onPress?: () => void;
  variant?: ButtonVariant;
  /** Optional 20px icon before the label. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Overrides the label color, e.g. a black Cancel in a dialog. */
  labelColor?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const COLORS: Record<ButtonVariant, { background: string; pressed: string; label: string; pressedLabel: string }> = {
  primary: {
    background: Palette.brand.primary.default,
    pressed: Palette.brand.primary.active,
    label: Palette.brand.secondary.accent,
    pressedLabel: Palette.brand.secondary.accent,
  },
  secondary: {
    background: Palette.brand.secondary.default,
    pressed: Palette.brand.secondary.active,
    label: Palette.brand.primary.active,
    pressedLabel: Palette.brand.secondary.accent,
  },
  tertiary: {
    background: Palette.background.neutral.primary,
    pressed: Palette.background.neutral.secondary,
    label: Palette.brand.primary.default,
    pressedLabel: Palette.brand.primary.default,
  },
  destructive: {
    background: Palette.brand.accent.default,
    pressed: Palette.brand.accent.default,
    label: Palette.brand.secondary.accent,
    pressedLabel: Palette.brand.secondary.accent,
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  labelColor,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const colors = COLORS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? colors.pressed : colors.background },
        variant === 'destructive' && pressed && styles.pressedDim,
        disabled && styles.disabled,
        style,
      ]}>
      {({ pressed }) => (
        <>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <Text style={[styles.label, { color: labelColor ?? (pressed ? colors.pressedLabel : colors.label) }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.ten,
    borderRadius: Spacing.two,
  },
  icon: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  label: Type.button,
  pressedDim: { opacity: 0.85 },
  disabled: { backgroundColor: Palette.background.neutral.disabled },
});
