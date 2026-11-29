import { FormField, type PresetFieldProps } from '@/components/auth/form-field';

export function UsernameField({ label = 'Username', ...props }: PresetFieldProps) {
  return (
    <FormField
      label={label}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="username"
      textContentType="username"
      {...props}
    />
  );
}
