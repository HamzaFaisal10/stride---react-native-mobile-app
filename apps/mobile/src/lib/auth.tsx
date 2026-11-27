import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, loadToken, saveToken, setUnauthorizedHandler } from "./api";

export type Me = {
  user: { id: string; name: string; email: string; role: string; plan: string };
  profile: null | { goal: string; calories: number; proteinG: number; carbsG: number; fatG: number; startWeightKg: number; reminderTime: string; checkinDay: number; notifications: { workouts: boolean; checkins: boolean; messages: boolean } };
  onboarded: boolean;
  coach: { id: string; name: string } | null;
};

type AuthState = {
  ready: boolean;
  me: Me | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<Me | null>;
  deleteAccount: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);

  const refresh = useCallback(async () => {
    try { const m = await api<Me>("/api/me"); setMe(m); return m; } catch { setMe(null); return null; }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setMe(null));
    (async () => { if (await loadToken()) await refresh(); setReady(true); })();
  }, [refresh]);

  const value = useMemo<AuthState>(() => ({
    ready, me, refresh,
    signIn: async (email, password) => {
      await api("/api/auth/sign-in/email", { body: { email: email.trim().toLowerCase(), password } });
      await refresh();
    },
    signUp: async (name, email, password) => {
      await api("/api/auth/sign-up/email", { body: { name: name.trim(), email: email.trim().toLowerCase(), password } });
      await refresh();
    },
    signOut: async () => {
      try { await api("/api/auth/sign-out", { body: {} }); } catch {}
      await saveToken(null); setMe(null);
    },
    deleteAccount: async () => {
      await api("/api/auth/delete-user", { body: {} });
      await saveToken(null); setMe(null);
    },
  }), [ready, me, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside provider");
  return v;
}
