"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getDemoSession, type DemoUser } from "@/lib/indexed-db";

const DemoAuthContext = createContext<{ user: DemoUser | null; ready: boolean; refresh: () => Promise<void> }>({ user: null, ready: false, refresh: async () => undefined });

export function DemoAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [ready, setReady] = useState(false);
  async function refresh() {
    setUser(await getDemoSession());
    setReady(true);
  }
  useEffect(() => { void refresh(); }, []);
  return <DemoAuthContext.Provider value={{ user, ready, refresh }}>{children}</DemoAuthContext.Provider>;
}

export function useDemoAuth() {
  return useContext(DemoAuthContext);
}
