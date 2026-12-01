import { onAuthStateChanged, signOut, type User } from '@react-native-firebase/auth';
import { createContext, useEffect, useState, type ReactNode } from 'react';

import { auth } from '@/api/firebase';
import { SignOutErrorScreen } from '@/components/auth/sign-out-error-screen';

export type AuthContextValue = {
  user: User | null;
  initializing: boolean;
};

// Module-level so it survives remounts but resets on a cold start of the app. Only set once the
// listener has seen a signed-out state, so a failed sign-out is retried rather than treated as done.
let launchSessionCleared = false;

export const AuthContext = createContext<AuthContextValue>({ user: null, initializing: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [signOutFailed, setSignOutFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // Firebase restores the previous session from device storage on launch. Clear it once per cold
  // start so opening the app always lands on the sign-in flow.
  const clearLaunchSession = async () => {
    try {
      await signOut(auth);
      setSignOutFailed(false);
    } catch (err) {
      console.error('Failed to clear the previous session', err);
      setSignOutFailed(true);
    }
  };

  useEffect(() => {
    return onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !launchSessionCleared) {
        await clearLaunchSession();
        return;
      }
      launchSessionCleared = true;
      setUser(nextUser);
      setInitializing(false);
    });
  }, []);

  const retry = async () => {
    setRetrying(true);
    await clearLaunchSession();
    setRetrying(false);
  };

  if (signOutFailed && initializing) {
    return <SignOutErrorScreen retrying={retrying} onRetry={retry} />;
  }

  return <AuthContext.Provider value={{ user, initializing }}>{children}</AuthContext.Provider>;
}
