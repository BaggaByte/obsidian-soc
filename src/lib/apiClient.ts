const TOKEN_KEY = 'obsidian_soc_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

// Fired when a request comes back 401/403 so AuthContext can clear state and
// bounce the user back to the login screen, instead of every component
// having to special-case an auth failure.
type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;
export function onUnauthorized(listener: UnauthorizedListener): void {
  unauthorizedListener = listener;
}

/**
 * Drop-in replacement for `fetch` that attaches the Bearer token to every
 * request and centrally handles session expiry. Use this everywhere instead
 * of the global `fetch` for calls to our own `/api/*` backend.
 */
export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(input, { ...init, headers });

  if ((response.status === 401 || response.status === 403) && unauthorizedListener) {
    unauthorizedListener();
  }

  return response;
}
