import {
  Figtree_400Regular,
  Figtree_400Regular_Italic,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  useFonts,
} from '@expo-google-fonts/figtree';
import { DarkTheme, DefaultTheme, Slot, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import '@/api/firebase';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider } from '@/context/auth-context';

import StorybookUI from '../../.rnstorybook';

// `npm run storybook` sets this; the app then opens into Storybook instead of its screens. Without it, Metro
// leaves Storybook out of the bundle (see metro.config.js).
const STORYBOOK_ENABLED = process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    Figtree_400Regular,
    Figtree_400Regular_Italic,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  useEffect(() => {
    // AnimatedSplashOverlay hides the splash screen in the app; Storybook doesn't render it.
    if (STORYBOOK_ENABLED && fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  // The native splash screen stays up until the fonts are ready.
  if (!fontsLoaded) {
    return null;
  }

  if (STORYBOOK_ENABLED) {
    return <StorybookUI />;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AuthProvider>
        <Slot />
      </AuthProvider>
    </ThemeProvider>
  );
}
