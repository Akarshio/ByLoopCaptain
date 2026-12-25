import {CONFIGURED_API_BASE_URL} from './apiBaseUrl.generated';

declare const __DEV__: boolean;
declare global { var __BYLOOP_CONFIG__: {API_BASE_URL?: string} | undefined; }

const injected = globalThis.__BYLOOP_CONFIG__?.API_BASE_URL?.trim();
const configured = (injected || CONFIGURED_API_BASE_URL || '').trim().replace(/\/$/, '');
const developmentFallback = __DEV__ ? 'http://10.0.2.2:4000/api' : '';
const resolved = configured || developmentFallback;

if (!resolved) {
  throw new Error('ByLoop API URL is not configured. Set BYLOOP_API_BASE_URL before creating a production build.');
}
if (!/^https?:\/\//i.test(resolved) || !resolved.endsWith('/api')) {
  throw new Error('BYLOOP_API_BASE_URL must be an absolute HTTP(S) URL ending in /api.');
}
if (!__DEV__ && resolved.startsWith('http://')) {
  throw new Error('Production ByLoop builds require an HTTPS API URL.');
}

export const API_BASE_URL = resolved;
