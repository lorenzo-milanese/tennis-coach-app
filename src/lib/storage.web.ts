import AsyncStorage from '@react-native-async-storage/async-storage';

import { validateData } from './importExport';
import type { AppData } from './types';

/**
 * Web build only (used for quick previews in the browser): the data stays in the
 * browser's storage. On the phone the app uses `storage.ts` (SQLite).
 */
const KEY = 'tennis-coach-data-v1';

export async function loadData(): Promise<AppData | null> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw === null ? null : validateData(JSON.parse(raw));
}

export async function saveData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}

export async function recoverySource() {
  return { database: null, legacy: await AsyncStorage.getItem(KEY) };
}
