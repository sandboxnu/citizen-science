import { FormField, type PresetFieldProps } from '@/components/auth/form-field';

export function PasswordField({ label = 'Password', ...props }: PresetFieldProps) {
  return (
    <FormField
      label={label}
      secureTextEntry
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="password"
      textContentType="password"
      {...props}
    />
  );
}
