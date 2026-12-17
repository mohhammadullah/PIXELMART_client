"use client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "buyer" | "seller" | "admin";
  status: "active" | "blocked";
};

let accessToken: string | null = null;

export const tokenStore = {
  get: () => accessToken,
  set: (value: string) => {
    accessToken = value;
  },
  clear: () => {
    accessToken = null;
  },
};

/** Re-issue a short-lived JWT from the server-verified session cookie. */
export async function refreshSession(): Promise<{ token: string; user: SessionUser } | null> {
  try {
    const response = await fetch(`${apiUrl}/api/auth/session-token`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      tokenStore.clear();
      return null;
    }
    const data = (await response.json()) as { token: string; user: SessionUser };
    tokenStore.set(data.token);
    return data;
  } catch {
    tokenStore.clear();
    return null;
  }
}

/** Private API calls always carry the server-issued bearer token. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${apiUrl}${path}`, { ...init, headers, credentials: "include" });
}
