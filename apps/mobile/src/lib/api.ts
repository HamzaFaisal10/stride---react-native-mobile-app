import { Platform } from "react-native";
import { getItem, removeItem, setItem } from "./storage";

const TOKEN_KEY = "stride.token";

/**
 * On the web build the app is served by the same Next.js server, so relative URLs work.
 * Native builds and the Expo dev server use EXPO_PUBLIC_API_URL.
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === "web" ? "" : "https://stride-react-native-mobile-app.vercel.app");

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export async function loadToken() { token = await getItem(TOKEN_KEY); return token; }
export async function saveToken(t: string | null) { token = t; if (t) await setItem(TOKEN_KEY, t); else await removeItem(TOKEN_KEY); }
export function authHeader(): Record<string, string> { return token ? { Authorization: `Bearer ${token}` } : {}; }
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

export function localDate(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        "x-local-date": localDate(),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "No connection. Check your internet and try again.");
  }
  const newToken = res.headers.get("set-auth-token");
  if (newToken) await saveToken(newToken);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { await saveToken(null); onUnauthorized?.(); }
  if (!res.ok) throw new ApiError(res.status, data?.error ?? data?.message ?? "Something went wrong. Please try again.");
  return data as T;
}

/** Media from the API server may be stored as a relative path. */
export function mediaUrl(u: string) {
  return u.startsWith("/") ? API_URL + u : u;
}
