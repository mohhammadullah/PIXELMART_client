"use client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "buyer" | "seller" | "admin";
  status: "active" | "blocked";
  image?: string | null;
};

let accessToken: string | null = null;
// A single in-flight refresh is shared so concurrent page-level effects do not
// each issue their own /session-token request on a cold render.
let pendingRefresh: Promise<{ token: string; user: SessionUser } | null> | null = null;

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

async function ensureToken(): Promise<void> {
  if (tokenStore.get()) return;
  if (!pendingRefresh) {
    pendingRefresh = refreshSession().finally(() => {
      pendingRefresh = null;
    });
  }
  await pendingRefresh;
}

async function request(
  path: string,
  init: RequestInit,
  allowRetry: boolean,
): Promise<Response> {
  // Page effects can run before SessionProvider's refresh finishes. Ensure a
  // token first so the first private request is not sent unauthenticated.
  await ensureToken();

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  // A stale/expired token should be refreshed and the request replayed once.
  if (response.status === 401 && allowRetry && tokenStore.get()) {
    tokenStore.clear();
    await refreshSession();
    return request(path, init, false);
  }
  return response;
}

/** Private API calls always carry the server-issued bearer token. */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return request(path, init, true);
}
