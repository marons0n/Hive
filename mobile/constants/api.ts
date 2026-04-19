import { Platform } from 'react-native';

function normalizeOrigin(origin: string): string {
  return origin.replace(/\/$/, '');
}

export function getApiOrigin(): string {
  const envOrigin = process.env.EXPO_PUBLIC_API_URL;
  if (envOrigin && envOrigin.trim().length > 0) return normalizeOrigin(envOrigin.trim());

  if (Platform.OS === 'web') {
    const webOrigin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : '';
    if (webOrigin) return normalizeOrigin(webOrigin);
  }

  return 'http://localhost:8080';
}

export const API_ORIGIN = getApiOrigin();
export const API_V1_BASE_URL = `${API_ORIGIN}/api/v1`;
