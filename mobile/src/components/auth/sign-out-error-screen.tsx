import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { AuthColors, FontFamily, Spacing } from '@/constants/theme';

export function SignOutErrorScreen({ retrying, onRetry }: { retrying: boolean; onRetry: () => void }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        Something went wrong
      </Text>
      <Text style={styles.body}>We couldn’t start a new session. Please try again.</Text>
      <Button label="Try again" onPress={onRetry} loading={retrying} style={styles.button} />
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
  button: { alignSelf: 'stretch', marginTop: Spacing.two },
});
