export type Role = "employee" | "manager" | "finance";

export type SessionUser = {
  id: string;
  email: string;
  role: Role;
  orgId: string;
};

const TOKEN_KEY = "spendops_token";
const USER_KEY = "spendops_user";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function setSession(input: { token: string; user: SessionUser }) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_KEY, input.token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(input.user));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

