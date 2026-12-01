import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';

import { AuthColors, FontFamily, Spacing } from '@/constants/theme';

type AuthSheetProps = {
  heading: string;
  headingSize?: number;
  // Minimum fraction of the screen height the white sheet takes up; it grows to fit its content.
  sheetRatio?: number;
  children: ReactNode;
};

// Blue hero with the wordmark and a white rounded sheet holding the form.
export function AuthSheet({
  heading,
  headingSize = 20,
  sheetRatio = 0.67,
  children,
}: AuthSheetProps) {
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />

      <View style={styles.hero}>
        <Text style={styles.wordmark}>sightline</Text>
      </View>

      <View style={[styles.sheet, { minHeight: `${sheetRatio * 100}%` }]}>
        <View style={styles.form}>
          <Text style={[styles.heading, { fontSize: headingSize }]}>{heading}</Text>
          {children}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AuthColors.primary },
  hero: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: Spacing.eight,
  },
  wordmark: {
    color: AuthColors.wordmark,
    fontSize: 40,
    fontFamily: FontFamily.bold,
    letterSpacing: -1,
  },
  sheet: {
    backgroundColor: AuthColors.sheet,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: 'hidden',
  },
  form: {
    paddingTop: Spacing.nine,
    paddingBottom: Spacing.twelve,
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  heading: {
    color: AuthColors.primary,
    fontFamily: FontFamily.semiBold,
    marginBottom: Spacing.two,
  },
});
