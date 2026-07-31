"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  session: { user: AuthUser } | null;
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string) => Promise<{ error?: string; success?: string }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  signIn: async () => ({}),
  signUp: async () => ({}),
  signOut: () => {},
});

const USERS_KEY = "thyrobalance_users";
const SESSION_KEY = "thyrobalance_session";

function hashPassword(pw: string): string {
  let hash = 0;
  for (let i = 0; i < pw.length; i++) {
    const c = pw.charCodeAt(i);
    hash = ((hash << 5) - hash) + c;
    hash |= 0;
  }
  return "h_" + hash;
}

function getUsers(): Record<string, { name: string; password: string; id: string }> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveUsers(users: Record<string, { name: string; password: string; id: string }>) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getSessionFromStorage(): { user: AuthUser } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(session: { user: AuthUser } | null) {
  if (session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

export function useAuth() {
  return useContext(AuthContext);
}

function initSession(): { user: AuthUser } | null {
  if (typeof window === "undefined") return null;
  const existing = getSessionFromStorage();
  if (existing) {
    return existing;
  }
  // Seed demo user
  const users = getUsers();
  if (!users["demo@thyrobalance.com"]) {
    users["demo@thyrobalance.com"] = {
      name: "Dr. Demo",
      password: hashPassword("demo123"),
      id: "demo-user-id",
    };
    saveUsers(users);
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{ user: AuthUser } | null>(() => initSession());
  const [loading] = useState(false);

  const signIn = useCallback(async (email: string, password: string) => {
    const users = getUsers();
    const user = users[email];
    if (!user || user.password !== hashPassword(password)) {
      return { error: "Invalid email or password." };
    }
    const authUser: AuthUser = { id: user.id, email, name: user.name };
    const newSession = { user: authUser };
    setSession(newSession);
    saveSession(newSession);
    return {};
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const users = getUsers();
    if (users[email]) {
      return { error: "An account with this email already exists." };
    }
    const id = "user_" + Date.now();
    users[email] = { name: email.split("@")[0], password: hashPassword(password), id };
    saveUsers(users);
    const authUser: AuthUser = { id, email, name: email.split("@")[0] };
    const newSession = { user: authUser };
    setSession(newSession);
    saveSession(newSession);
    return { success: "Account created successfully!" };
  }, []);

  const signOut = useCallback(() => {
    setSession(null);
    saveSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
