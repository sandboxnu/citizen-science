import { signInWithEmailAndPassword } from '@react-native-firebase/auth';
import { doc, getDoc } from '@react-native-firebase/firestore';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { AuthSheet } from '@/components/auth/auth-sheet';
import { PasswordField, UsernameField } from '@/components/auth/form-field';
import { Button } from '@/components/ui/button';
import { AuthColors, FontFamily, Spacing } from '@/constants/theme';
import { auth, firestore } from '@/api/firebase';
import { SignInFormSchema, firebaseErrorCode, firstFieldErrors } from '@/lib/auth-forms';
import { UsernameDocSchema } from '@/lib/users';

type FieldErrors = Partial<Record<'email' | 'password', string>>;

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function handleSignIn() {
    setError(null);
    const form = SignInFormSchema.safeParse({ email, password });
    if (!form.success) {
      setFieldErrors(firstFieldErrors(form.error));
      return;
    }
    setFieldErrors({});

    try {
      // Anything without an @ is a username; look up its email first.
      let loginEmail = form.data.email;
      if (!loginEmail.includes('@')) {
        const snapshot = await getDoc(doc(firestore, 'usernames', loginEmail.toLowerCase()));
        const usernameDoc = UsernameDocSchema.safeParse(snapshot.data());
        if (!usernameDoc.success) {
          setFieldErrors({ email: 'No account exists with this username.' });
          return;
        }
        loginEmail = usernameDoc.data.email;
      }
      await signInWithEmailAndPassword(auth, loginEmail, password);
    } catch (err) {
      switch (firebaseErrorCode(err)) {
        case 'auth/invalid-email':
          setFieldErrors({ email: 'Enter a valid username or email.' });
          break;
        case 'auth/user-not-found':
          setFieldErrors({ email: 'No account exists for this email. Please create an account first.' });
          break;
        case 'auth/wrong-password':
          setFieldErrors({ password: 'Incorrect password.' });
          break;
        case 'auth/invalid-credential':
          setFieldErrors({ password: 'Email or password is incorrect.' });
          break;
        default:
          setError(err instanceof Error ? err.message : 'Sign in failed');
      }
    }
  }

  return (
    <AuthSheet heading="Welcome back" headingSize={24} sheetRatio={0.51}>
      <UsernameField
        required
        placeholder="Enter your username or email"
        keyboardType="email-address"
        value={email}
        error={fieldErrors.email}
        onChangeText={(text) => {
          setEmail(text);
          clearFieldError('email');
        }}
      />
      <PasswordField
        required
        placeholder="Enter your password"
        value={password}
        error={fieldErrors.password}
        onChangeText={(text) => {
          setPassword(text);
          clearFieldError('password');
        }}
      />

      {/* TODO: wire up password reset */}
      <Pressable style={styles.forgot}>
        <Text style={styles.link}>Forgot password?</Text>
      </Pressable>

      {error && <Text style={styles.error}>{error}</Text>}

      <Button label="Login" onPress={handleSignIn} style={styles.button} />

      <Link href="/(auth)/sign-up" asChild>
        <Pressable style={styles.signUp}>
          <Text style={[styles.link, styles.centered]}>Don&apos;t have an account? Sign up</Text>
        </Pressable>
      </Link>
    </AuthSheet>
  );
}

const styles = StyleSheet.create({
  forgot: { alignSelf: 'flex-end' },
  error: { color: AuthColors.error, fontFamily: FontFamily.regular, fontSize: 14 },
  button: { marginTop: Spacing.four },
  signUp: { marginTop: Spacing.two },
  link: { color: AuthColors.primary, fontFamily: FontFamily.regular, fontSize: 14 },
  centered: { textAlign: 'center', fontFamily: FontFamily.regular, fontSize: 14, color: AuthColors.primary },
});
