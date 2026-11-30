import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import type { AuthSession } from "../../types/api";
import { authApi } from "./auth";

type AuthContextValue = {
  session: AuthSession | null;
  isRestoring: boolean;
  clearSession: () => void;
  startSession: (token: string) => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
export const tokenKey = "event-platform-token";

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => localStorage.getItem(tokenKey));
  const sessionQuery = useQuery({
    queryKey: ["auth", "session"],
    queryFn: authApi.me,
    enabled: Boolean(token),
    retry: false,
  });
  const clearSession = () => {
    localStorage.removeItem(tokenKey);
    setToken(null);
    queryClient.removeQueries({ queryKey: ["auth", "session"] });
  };
  const startSession = (nextToken: string) => {
    localStorage.setItem(tokenKey, nextToken);
    // A different user may have logged in after logout. Do not let their
    // cached /auth/me response determine the next user's role-based route.
    queryClient.removeQueries({ queryKey: ["auth", "session"] });
    setToken(nextToken);
  };

  useEffect(() => {
    const expire = () => clearSession();
    window.addEventListener("auth:expired", expire);
    return () => window.removeEventListener("auth:expired", expire);
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      session: sessionQuery.data ?? null,
      isRestoring: Boolean(token) && sessionQuery.isPending,
      clearSession,
      startSession,
    }),
    [token, sessionQuery.data, sessionQuery.isPending],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
