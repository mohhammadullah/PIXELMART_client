"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import { authClient } from "@/lib/auth-client";
import { type SessionUser, refreshSession, tokenStore } from "@/lib/session";

type SessionValue = {
  user: SessionUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue>({
  user: null,
  loading: true,
  refresh: async () => undefined,
  signOut: async () => undefined,
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const session = await refreshSession();
    setUser(session?.user ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    // The state update happens in an async callback, not in the effect body.
    refreshSession().then(
      (session) => {
        if (!active) return;
        setUser(session?.user ?? null);
        setLoading(false);
      },
      () => {
        if (active) setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    await authClient.signOut();
    tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <SessionContext.Provider value={{ user, loading, refresh, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionValue {
  return useContext(SessionContext);
}
