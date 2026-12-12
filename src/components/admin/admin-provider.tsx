"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { adminApi, type PlatformAdmin } from "@/lib/api/admin";
import { ADMIN_UNAUTHORIZED_EVENT, adminTokenStore } from "@/lib/api/http";

interface AdminContextValue {
  admin: PlatformAdmin | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin precisa estar dentro de <AdminProvider>");
  return ctx;
}

/** Sessão do painel admin da plataforma — independente da sessão das empresas. */
export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<PlatformAdmin | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const restore = adminTokenStore.get() ? adminApi.me().then((r) => setAdmin(r.admin)) : Promise.resolve();
    restore.catch(() => adminTokenStore.clear()).finally(() => setReady(true));
  }, []);

  const logout = useCallback(() => {
    adminTokenStore.clear();
    setAdmin(null);
  }, []);

  useEffect(() => {
    window.addEventListener(ADMIN_UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(ADMIN_UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await adminApi.login(email, password);
    adminTokenStore.set(r.token);
    setAdmin(r.admin);
  }, []);

  const value = useMemo(() => ({ admin, ready, login, logout }), [admin, ready, login, logout]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
