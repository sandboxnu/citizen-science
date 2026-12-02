import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { AuthColors, FontFamily, Spacing } from '@/constants/theme';

export default function LandingScreen() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.hero}>
        <Text style={styles.wordmark}>sightline</Text>
      </View>

      <View style={styles.sheet}>
        <Text style={styles.welcome}>Welcome</Text>

        <View style={styles.buttons}>
          <Link href="/(auth)/sign-in" asChild>
            <Button label="Get started" />
          </Link>

          <Link href="/(auth)/sign-up" asChild>
            <Button label="Sign up" variant="secondary" />
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AuthColors.primary },
  hero: {
    flex: 0.55,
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
    flex: 0.45,
    backgroundColor: AuthColors.sheet,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: Spacing.nine,
    paddingBottom: Spacing.twelve,
    paddingHorizontal: Spacing.four,
    justifyContent: 'space-between',
  },
  welcome: {
    color: AuthColors.heading,
    fontSize: 24,
    fontFamily: FontFamily.semiBold,
    textAlign: 'center',
  },
  buttons: { gap: Spacing.seven },
});
