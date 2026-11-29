import { Image } from 'expo-image';
import { Pressable, type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native';

import { BorderWidth, Palette, Spacing, Type } from '@/constants/theme';

type EditButtonProps = {
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function EditButton({ onPress, accessibilityLabel, disabled, style }: EditButtonProps) {
  return (
    <Pressable
      style={[styles.button, style]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}>
      <Image source={require('@/assets/images/reportIcons/edit.svg')} style={styles.icon} />
      <Text style={styles.text}>Edit</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.seven,
    paddingVertical: Spacing.two,
    borderWidth: BorderWidth.default,
    borderRadius: 500,
    borderColor: Palette.brand.primary.default,
    backgroundColor: Palette.background.neutral.primary,
  },
  icon: { width: 13, height: 13 },
  text: { ...Type.subtitle, color: Palette.brand.primary.default },
});
