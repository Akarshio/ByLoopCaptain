import AsyncStorage from '@react-native-async-storage/async-storage';

type Session = { accessToken: string; refreshToken: string; role: string; principalId: string; outletIds?: string[]; restaurantId?: string | null };
type ApiEnvelope<T> = { success: boolean; data?: T; message?: string; code?: string; details?: unknown };

import {API_BASE_URL} from './apiBaseUrl';
export {API_BASE_URL} from './apiBaseUrl';
const SESSION_KEY = '@byloop/session/v1';
const OUTLET_KEY = '@byloop/selected-outlet/v1';
let refreshInFlight: Promise<string | null> | null = null;

export async function getSession(): Promise<Session | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as Session; } catch { await AsyncStorage.removeItem(SESSION_KEY); return null; }
}
export async function saveSession(session: Session) { await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session)); }
export async function clearSession() { await AsyncStorage.multiRemove([SESSION_KEY, OUTLET_KEY]); }
export async function getSelectedOutletId() { return AsyncStorage.getItem(OUTLET_KEY); }
export async function setSelectedOutletId(id: string) { await AsyncStorage.setItem(OUTLET_KEY, id); }

async function renewToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const session = await getSession();
    if (!session?.refreshToken) return null;
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: session.refreshToken }) });
      const payload = await response.json() as ApiEnvelope<Session>;
      if (!response.ok || !payload.data?.accessToken) { await clearSession(); return null; }
      await saveSession({ ...session, ...payload.data });
      return payload.data.accessToken;
    } catch { return null; }
  })();
  try { return await refreshInFlight; } finally { refreshInFlight = null; }
}

export class ApiError extends Error {
  status: number; code?: string; details?: unknown;
  constructor(message: string, status: number, code?: string, details?: unknown) { super(message); this.name = 'ApiError'; this.status = status; this.code = code; this.details = details; }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const session = await getSession();
  const outletId = await getSelectedOutletId();
  const headers = new Headers(init.headers ?? {});
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');
  if (session?.accessToken) headers.set('Authorization', `Bearer ${session.accessToken}`);
  if (outletId) headers.set('x-byloop-outlet-id', outletId);
  const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, { ...init, headers });
  if (response.status === 401 && retry && session?.refreshToken && !path.includes('/auth/refresh')) {
    const next = await renewToken();
    if (next) return apiRequest<T>(path, init, false);
  }
  const payload = await response.json().catch(() => ({})) as ApiEnvelope<T>;
  if (!response.ok || payload.success === false) throw new ApiError(payload.message ?? `Request failed (${response.status})`, response.status, payload.code, payload.details);
  return (payload.data ?? payload) as T;
}
export const apiGet = <T>(path: string) => apiRequest<T>(path);
export const apiPost = <T>(path: string, body?: unknown, idempotencyKey?: string) => apiRequest<T>(path, { method: 'POST', headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined, body: body === undefined ? undefined : JSON.stringify(body) });
export const apiPatch = <T>(path: string, body: unknown) => apiRequest<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
