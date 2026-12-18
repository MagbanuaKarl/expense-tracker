"use client";

import { useState, useEffect, useCallback, createContext, useContext } from "react";
import { User } from "firebase/auth";
import { subscribeToAuthState } from "../services/authService";

export const DEMO_USER = {
  uid: "demo",
  displayName: "Demo User",
  photoURL: "",
} as unknown as User;

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isDemo: boolean;
  enterDemo: () => void;
  exitDemo: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isDemo: false,
  enterDemo: () => {},
  exitDemo: () => {},
});

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

export function useAuthState(): AuthContextValue {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((u) => {
      setUser(u);
      if (u) setIsDemo(false);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const enterDemo = useCallback(() => setIsDemo(true), []);
  const exitDemo = useCallback(() => setIsDemo(false), []);

  return { user, loading, isDemo, enterDemo, exitDemo };
}
