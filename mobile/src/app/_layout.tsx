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
import { useStorybookToggle } from '@/hooks/use-storybook-toggle';

// Release builds bundle an empty module here (see metro.config.js).
import StorybookUI from '../../.rnstorybook';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const showStorybook = useStorybookToggle();
  const [fontsLoaded] = useFonts({
    Figtree_400Regular,
    Figtree_400Regular_Italic,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  useEffect(() => {
    // AnimatedSplashOverlay hides the splash screen in the app; Storybook doesn't render it.
    if (showStorybook && fontsLoaded) SplashScreen.hideAsync();
  }, [showStorybook, fontsLoaded]);

  // The native splash screen stays up until the fonts are ready.
  if (!fontsLoaded) {
    return null;
  }

  if (showStorybook) {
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
