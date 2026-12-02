import { Image } from 'expo-image';
import type { ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';

import { BorderWidth, Palette, Spacing, Type } from '@/constants/theme';

type SearchBarProps = Omit<TextInputProps, 'style'> & {
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function SearchBar({ value, onChangeText, onClear, style, ref, ...inputProps }: SearchBarProps) {
  return (
    <View style={[styles.bar, style]}>
      <Image source={require('@/assets/images/mapIcons/search.svg')} style={styles.icon} />
      <TextInput
        ref={ref}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={Palette.background.neutral.disabled}
        autoCorrect={false}
        returnKeyType="search"
        {...inputProps}
      />
      {value.length > 0 && (
        <Pressable
          onPress={onClear ?? (() => onChangeText(''))}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Clear search">
          <Image source={require('@/assets/images/mapIcons/cancel.svg')} style={styles.icon} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.ten,
    borderRadius: Spacing.two,
    borderWidth: BorderWidth.hairline,
    borderColor: Palette.background.neutral.disabled,
    backgroundColor: Palette.background.neutral.primary,
  },
  icon: { width: 16, height: 16 },
  input: { ...Type.body, flex: 1, padding: 0, color: Palette.text.neutral.dark },
});
