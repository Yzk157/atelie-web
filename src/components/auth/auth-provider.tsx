"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "@/lib/api/auth";
import { tokenStore, UNAUTHORIZED_EVENT } from "@/lib/api/http";
import { isDemo, setDemo } from "@/lib/api/mode";
import { setMockBusiness } from "@/lib/api/mock/db";
import type { RegisterInput, User } from "@/lib/api/types";
import { can, type Permission } from "@/lib/permissions";

const USER_KEY = "atelie.user";
const bizKey = (id: string) => `atelie.business.${id}`;

interface AuthState {
  user: User | null;
  businessName: string;
  ready: boolean;
  demo: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  enterDemo: () => Promise<User>;
  logout: () => void;
  setBusinessName: (name: string) => void;
  can: (p: Permission) => boolean;
}

const Ctx = createContext<AuthState | null>(null);

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth fora do AuthProvider");
  return c;
}

/** Lê o "exp" do JWT (sem validar assinatura — quem valida é o backend). */
function isExpired(token: string) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" && payload.exp * 1000 < Date.now();
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [businessName, setBiz] = useState("");
  const [ready, setReady] = useState(false);
  const [demo, setDemoState] = useState(false);

  const activate = useCallback((u: User) => {
    setMockBusiness(u.businessId, { demo: isDemo(), owner: { id: u.id, name: u.name } });
    setBiz(localStorage.getItem(bizKey(u.businessId)) ?? (isDemo() ? "Studio Bella" : "Meu negócio"));
    setDemoState(isDemo());
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    setDemo(false);
    setDemoState(false);
    setUser(null);
  }, []);

  useEffect(() => {
    const token = tokenStore.get();
    const raw = localStorage.getItem(USER_KEY);
    // Restaura a sessão salva no navegador (só existe no cliente, por isso no efeito).
    if (token && raw && !isExpired(token)) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        activate(JSON.parse(raw));
      } catch {
        logout();
      }
    } else if (token) {
      logout();
    }
    setReady(true);
    const onUnauthorized = () => logout();
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [activate, logout]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { token, user } = await authApi.login({ email, password });
      tokenStore.set(token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      activate(user);
      return user;
    },
    [activate],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { user } = await authApi.register(input);
      localStorage.setItem(bizKey(user.businessId), input.businessName);
      // O cadastro não devolve token: entramos em seguida com as mesmas credenciais.
      return login(input.email, input.password);
    },
    [login],
  );

  const enterDemo = useCallback(async () => {
    setDemo(true);
    return login("demo@atelie.app", "demo");
  }, [login]);

  const setBusinessName = useCallback(
    (name: string) => {
      if (!user) return;
      localStorage.setItem(bizKey(user.businessId), name);
      setBiz(name);
    },
    [user],
  );

  const value = useMemo<AuthState>(
    () => ({ user, businessName, ready, demo, login, register, enterDemo, logout, setBusinessName, can: (p) => can(user?.role, p) }),
    [user, businessName, ready, demo, login, register, enterDemo, logout, setBusinessName],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
