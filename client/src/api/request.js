const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");

let token = null;
let onUnauthorized;

export function setToken(nextToken) {
  token = nextToken;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

export default async function request(path, { body, ...options } = {}) {
  const sentToken = token;
  const headers = new Headers(options.headers);
  if (sentToken) headers.set("Authorization", `Bearer ${sentToken}`);
  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (response.status === 401 && sentToken && sentToken === token && !options.signal?.aborted) {
    onUnauthorized?.();
  }

  if (response.status === 204) return { data: null, headers: response.headers };

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error(data?.error ?? `The API returned an error (${response.status})`);
    error.status = response.status;
    error.details = data?.details ?? [];
    throw error;
  }

  return { data, headers: response.headers };
}
