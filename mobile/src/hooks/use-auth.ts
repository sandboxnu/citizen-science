import { useContext } from 'react';

import { AuthContext } from '@/context/auth-context';

/** The signed-in Firebase user, and whether the first auth check is still running. Needs an AuthProvider above. */
export function useAuth() {
  return useContext(AuthContext);
}
