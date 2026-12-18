import React, { createContext, useContext, useEffect, useState } from "react";
import { User } from "../types";

const AUTH_BASE = "/v1/auth/better";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

async function authRequest(path: string, body?: Record<string, string>) {
  const response = await fetch(`${AUTH_BASE}${path}`, {
    method: body ? "POST" : "GET",
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error?.message || "Authentication failed");
  return data;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const data = await authRequest("/get-session");
      setUser(data?.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { void refreshUser(); }, []);

  const login = async (email: string, password: string) => {
    await authRequest("/sign-in/email", { email, password });
    await refreshUser();
  };
  const register = async (name: string, email: string, password: string) => {
    await authRequest("/sign-up/email", { name, email, password });
    await refreshUser();
  };
  const loginWithGoogle = async () => {
    const data = await authRequest("/sign-in/social", { provider: "google", callbackURL: "/dashboard" });
    if (!data.url) throw new Error("Google sign-in is not configured");
    window.location.assign(data.url);
  };
  const logout = async () => {
    try {
      await authRequest("/sign-out", {});
    } catch {
      // Clear client state even if server session was already cleared
    } finally {
      localStorage.removeItem("anyllm_session_token");
      setUser(null);
    }
  };

  return <AuthContext.Provider value={{ user, isLoading, login, register, loginWithGoogle, logout, refreshUser }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
