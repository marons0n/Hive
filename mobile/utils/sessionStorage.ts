import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const KEY_PREFIX = 'hive:';

function webGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(`${KEY_PREFIX}${key}`);
  } catch {
    return null;
  }
}

function webSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${KEY_PREFIX}${key}`, value);
  } catch {
    // ignore
  }
}

function webDelete(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${KEY_PREFIX}${key}`);
  } catch {
    // ignore
  }
}

export const sessionStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return webGet(key);
    return SecureStore.getItemAsync(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      webSet(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      webDelete(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};
