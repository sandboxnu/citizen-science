import { TextField, type TextFieldProps } from '@/components/ui/text-field';

/** A design-system TextField whose label defaults to the field's usual name. */
export type PresetFieldProps = Omit<TextFieldProps, 'label'> & { label?: string };

export function UsernameField({ label = 'Username', ...props }: PresetFieldProps) {
  return (
    <TextField
      label={label}
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="username"
      textContentType="username"
      {...props}
    />
  );
}

export function PasswordField({ label = 'Password', ...props }: PresetFieldProps) {
  return (
    <TextField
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
