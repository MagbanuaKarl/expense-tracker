"use client";

import { useAuth, DEMO_USER } from "@/features/auth/hooks/useAuth";
import { LoginPage } from "@/features/auth/components/LoginPage";
import { Dashboard } from "@/features/expenses/components/Dashboard";

export default function Home() {
  const { user, loading, isDemo, enterDemo } = useAuth();

  if (loading) {
    return <AppLoader />;
  }

  if (!user && !isDemo) {
    return <LoginPage onDemo={enterDemo} />;
  }

  return <Dashboard user={user ?? DEMO_USER} />;
}

function AppLoader() {
  return (
    <div
      role="status"
      aria-label="Loading"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--bg-primary)",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          fontSize: "28px",
          color: "var(--accent)",
          animation: "spin 1s linear infinite",
        }}
      >
        ◈
      </span>
    </div>
  );
}
