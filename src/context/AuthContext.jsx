import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  getSessionUser,
  onAuthStateChange,
  signIn as backendSignIn,
  signOut as backendSignOut,
  signUp as backendSignUp,
} from "../services/backend";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const current = await getSessionUser();
        if (active) setUser(current);
      } catch (error) {
        if (active) setAuthError(error?.message || "Could not check your session.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    const unsubscribe = onAuthStateChange((nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setLoading(false);
    });

    return () => {
      active = false;
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const nextUser = await backendSignIn(email, password);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signUp = useCallback(async (values) => {
    const result = await backendSignUp(values);
    if (result.user) setUser(result.user);
    return result;
  }, []);

  const signOut = useCallback(async () => {
    await backendSignOut();
    setUser(null);
  }, []);

  const updateUser = useCallback((updates) => {
    setUser((previous) => (previous ? { ...previous, ...updates } : previous));
  }, []);

  const value = useMemo(
    () => ({ user, loading, authError, signIn, signUp, signOut, updateUser }),
    [user, loading, authError, signIn, signUp, signOut, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
