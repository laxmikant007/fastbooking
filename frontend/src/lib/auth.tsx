"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, setToken, getToken } from "./api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  businessId: string | null;
  avatarUrl?: string | null;
}
interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: { name: string; email: string; password: string; businessId?: string }) => Promise<AuthUser>;
  loginWithGoogle: (idToken: string) => Promise<AuthUser>;
  logout: () => void;
}

const Ctx = createContext<AuthState | null>(null);

function decode(token: string): AuthUser | null {
  try {
    const p = JSON.parse(atob(token.split(".")[1]));
    return { id: p.userId, name: p.name ?? "", email: p.email ?? "", role: p.role, businessId: p.businessId ?? null, avatarUrl: p.avatarUrl ?? null };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = getToken();
    if (t) setUser(decode(t));
    setLoading(false);
  }, []);

  async function handle(result: { token: string; user: AuthUser }) {
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }

  const login = async (email: string, password: string) =>
    handle(await api.post<{ token: string; user: AuthUser }>("/auth/login", { email, password }));
  const register = async (input: { name: string; email: string; password: string; businessId?: string }) =>
    handle(await api.post<{ token: string; user: AuthUser }>("/auth/register", input));
  const loginWithGoogle = async (idToken: string) =>
    handle(await api.post<{ token: string; user: AuthUser }>("/auth/google", { idToken }));
  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return <Ctx.Provider value={{ user, loading, login, register, loginWithGoogle, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
