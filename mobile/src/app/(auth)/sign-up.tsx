import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { signUp, UsernameTakenError } from '@/api/auth';
import { AuthSheet } from '@/components/auth/auth-sheet';
import { PasswordField, UsernameField } from '@/components/auth/form-field';
import { TextField } from '@/components/ui/text-field';
import { Button } from '@/components/ui/button';
import { AuthColors, FontFamily, Spacing } from '@/constants/theme';
import { SignUpFormSchema, authErrorCode, firstFieldErrors } from '@/lib/auth-forms';

type FieldErrors = Partial<Record<'firstName' | 'email' | 'username' | 'password', string>>;

export default function SignUpScreen() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function handleSignUp() {
    setError(null);
    const form = SignUpFormSchema.safeParse({ firstName, email, username, password });
    if (!form.success) {
      setFieldErrors(firstFieldErrors(form.error));
      return;
    }
    setFieldErrors({});

    try {
      await signUp({
        email: form.data.email,
        password: form.data.password,
        firstName: form.data.firstName,
        lastName: lastName.trim() || undefined,
        username: username.trim(),
      });
    } catch (err) {
      if (err instanceof UsernameTakenError) {
        setFieldErrors({ username: 'That username is taken.' });
        return;
      }
      switch (authErrorCode(err)) {
        case 'email_address_invalid':
        case 'validation_failed':
          setFieldErrors({ email: 'Enter a valid email.' });
          break;
        case 'user_already_exists':
        case 'email_exists':
          setFieldErrors({ email: 'An account with this email already exists.' });
          break;
        case 'weak_password':
          setFieldErrors({ password: err instanceof Error ? err.message : 'Choose a stronger password.' });
          break;
        default:
          setError(err instanceof Error ? err.message : 'Sign up failed');
      }
    }
  }

  return (
    <AuthSheet heading="Create your account">
      <View style={styles.row}>
        <TextField
          style={styles.rowItem}
          label="First name"
          required
          placeholder="Enter first name"
          value={firstName}
          error={fieldErrors.firstName}
          onChangeText={(text) => {
            setFirstName(text);
            clearFieldError('firstName');
          }}
        />
        <TextField
          style={styles.rowItem}
          label="Last name"
          placeholder="Enter last name"
          value={lastName}
          onChangeText={setLastName}
        />
      </View>
      <TextField
        label="Email"
        required
        placeholder="Enter a email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        error={fieldErrors.email}
        onChangeText={(text) => {
          setEmail(text);
          clearFieldError('email');
        }}
      />
      <UsernameField
        required
        placeholder="Enter a username"
        value={username}
        error={fieldErrors.username}
        onChangeText={(text) => {
          setUsername(text);
          clearFieldError('username');
        }}
      />
      <PasswordField
        required
        placeholder="Enter a password"
        autoComplete="new-password"
        textContentType="newPassword"
        value={password}
        error={fieldErrors.password}
        onChangeText={(text) => {
          setPassword(text);
          clearFieldError('password');
        }}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <Button label="Signup" onPress={handleSignUp} style={styles.button} />

      <Link href="/(auth)/sign-in" asChild>
        <Pressable>
          <Text style={styles.link}>Already have an account? Login</Text>
        </Pressable>
      </Link>
    </AuthSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.three },
  rowItem: { flex: 1, fontSize: 14 },
  error: { color: AuthColors.error, fontFamily: FontFamily.regular, fontSize: 14 },
  button: { marginTop: Spacing.four },
  link: { color: AuthColors.primary, fontFamily: FontFamily.regular, fontSize: 14, textAlign: 'center' },
});
