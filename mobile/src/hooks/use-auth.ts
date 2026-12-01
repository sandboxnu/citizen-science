import { useContext } from 'react';

import { AuthContext } from '@/context/auth-context';

/** Needs an AuthProvider above. */
export function useAuth() {
  return useContext(AuthContext);
}
