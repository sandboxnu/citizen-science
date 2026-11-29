import * as LabelPrimitive from '@rn-primitives/label';
import { type ComponentRef, useId, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  required?: boolean;
  /** Shows the error border and this message under the field. */
  error?: string;
  style?: ViewStyle;
};

/**
 * Design-system text input (Figma "Text input"): label, box, and an optional error message. The border follows the
 * Figma states: grey by default, blue while focused, orange on error. Tapping the label focuses the input.
 */
export function TextField({ label, required, error, style, onFocus, onBlur, ...inputProps }: TextFieldProps) {
  const labelId = useId();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.field, style]}>
      <LabelPrimitive.Root onPress={() => input.current?.focus()}>
        <LabelPrimitive.Text nativeID={labelId} style={styles.label}>
          {label}
          {required && <Text style={styles.required}>*</Text>}
        </LabelPrimitive.Text>
      </LabelPrimitive.Root>
      <View style={styles.inputWrap}>
        <TextInput
          ref={input}
          aria-labelledby={labelId}
          style={[styles.input, focused && styles.inputFocused, error ? styles.inputError : null]}
          placeholderTextColor={Palette.background.neutral.disabled}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...inputProps}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  label: { ...Type.body, color: Palette.brand.primary.default },
  required: { color: Palette.text.brand.accent },
  inputWrap: { gap: Spacing.one },
  input: {
    ...Type.body,
    color: Palette.text.neutral.primary,
    backgroundColor: Palette.background.neutral.primary,
    borderWidth: 1,
    borderColor: Palette.background.neutral.disabled,
    borderRadius: Spacing.one,
    paddingTop: Spacing.seven,
    paddingBottom: Spacing.two,
    paddingHorizontal: Spacing.seven,
  },
  inputFocused: { borderColor: Palette.brand.secondary.active },
  inputError: { borderColor: Palette.brand.accent.default },
  error: { ...Type.subtitle, color: Palette.text.brand.accent },
});
