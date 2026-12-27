"use client";

import { useState, useEffect, useCallback, createContext, useContext } from "react";
import { User } from "firebase/auth";
import { subscribeToAuthState } from "../services/authService";
import { resetDemoExpenses } from "@/features/expenses/services/demoExpenses";
import { resetDemoSalary } from "@/features/salary/services/salaryFirebaseService";
import { clearSalaryCache } from "@/features/salary/hooks/useSalary";

const DEMO_STORAGE_KEY = "ledger_demo_mode";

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
    try {
      if (window.sessionStorage.getItem(DEMO_STORAGE_KEY) === "1") {
        setIsDemo(true);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }

    const unsubscribe = subscribeToAuthState((u) => {
      setUser(u);
      if (u) {
        setIsDemo(false);
        try {
          window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const enterDemo = useCallback(() => {
    setIsDemo(true);
    try {
      window.sessionStorage.setItem(DEMO_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const exitDemo = useCallback(() => {
    setIsDemo(false);
    resetDemoExpenses();
    resetDemoSalary();
    clearSalaryCache("demo");
    try {
      window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return { user, loading, isDemo, enterDemo, exitDemo };
}
