import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthColors, FontFamily, Spacing } from '@/constants/theme';

export function SignOutErrorScreen({ retrying, onRetry }: { retrying: boolean; onRetry: () => void }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        Something went wrong
      </Text>
      <Text style={styles.body}>We couldn’t start a new session. Please try again.</Text>
      <Pressable
        style={styles.button}
        onPress={onRetry}
        disabled={retrying}
        accessibilityRole="button"
        accessibilityLabel="Try again"
        accessibilityState={{ busy: retrying }}>
        {retrying ? (
          <ActivityIndicator color={AuthColors.onPrimary} />
        ) : (
          <Text style={styles.buttonText}>Try again</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    backgroundColor: AuthColors.sheet,
  },
  title: { fontFamily: FontFamily.semiBold, fontSize: 20, color: AuthColors.heading, textAlign: 'center' },
  body: { fontFamily: FontFamily.regular, fontSize: 14, lineHeight: 19.6, color: AuthColors.inputText, textAlign: 'center' },
  button: {
    alignSelf: 'stretch',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
    borderRadius: 8,
    backgroundColor: AuthColors.primary,
  },
  buttonText: { fontFamily: FontFamily.regular, fontSize: 16, color: AuthColors.signInButtonText },
});
