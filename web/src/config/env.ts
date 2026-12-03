export interface Env {
  apiBaseUrl: string | null;
  vapidPublicKey: string | null;
  confirmAvailable: boolean;
  pushAvailable: boolean;
}

interface RawEnv {
  apiBaseUrl: string | undefined;
  vapidPublicKey: string | undefined;
}

function readApiBaseUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    const secure = url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === 'localhost');
    if (!secure) return null;
    return url.origin + url.pathname.replace(/\/$/, '');
  } catch {
    return null;
  }
}

function readKey(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function readEnv(raw: RawEnv): Env {
  const apiBaseUrl = readApiBaseUrl(raw.apiBaseUrl);
  const vapidPublicKey = readKey(raw.vapidPublicKey);
  return {
    apiBaseUrl,
    vapidPublicKey,
    confirmAvailable: apiBaseUrl !== null,
    pushAvailable: vapidPublicKey !== null,
  };
}

export const env: Env = readEnv({
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL,
  vapidPublicKey: import.meta.env.VITE_VAPID_PUBLIC_KEY,
});
