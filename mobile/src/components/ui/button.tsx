import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

/** The pressed look is the Figma "Active" state. `destructive` (orange) only appears in the handoff delete dialogs. */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

type ButtonProps = {
  label: string;
  /** Optional so the button can sit inside `<Link asChild>`, which supplies it. */
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: ReactNode;
  disabled?: boolean;
  /** Shows a spinner in place of the label and ignores presses, without the disabled gray. */
  loading?: boolean;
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
  loading,
  labelColor,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const colors = COLORS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? colors.pressed : colors.background },
        variant === 'destructive' && pressed && styles.pressedDim,
        // Tertiary has no fill, so disabled only greys its label.
        disabled && variant !== 'tertiary' && styles.disabled,
        style,
      ]}>
      {({ pressed }) => {
        const color =
          disabled && variant === 'tertiary'
            ? Palette.background.neutral.disabled
            : (labelColor ?? (pressed ? colors.pressedLabel : colors.label));
        if (loading) return <ActivityIndicator color={color} style={styles.spinner} />;
        return (
          <>
            {icon ? <View style={styles.icon}>{icon}</View> : null}
            <Text style={[styles.label, { color }]}>{label}</Text>
          </>
        );
      }}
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
  // Same height as a line of label text, so the button doesn't resize while loading.
  spinner: { height: Type.button.lineHeight },
  pressedDim: { opacity: 0.85 },
  disabled: { backgroundColor: Palette.background.neutral.disabled },
});
