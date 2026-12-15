import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { authService } from '@/services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authService.getSession());

  const signIn = useCallback(async (creds) => setUser(await authService.signIn(creds)), []);
  const signUp = useCallback(async (data) => setUser(await authService.signUp(data)), []);
  const signInWithProvider = useCallback(async (p) => setUser(await authService.signInWithProvider(p)), []);
  const updateUser = useCallback(async (patch) => setUser(await authService.updateUser(patch)), []);
  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, signIn, signUp, signInWithProvider, updateUser, signOut, resetPassword: authService.resetPassword }),
    [user, signIn, signUp, signInWithProvider, updateUser, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
