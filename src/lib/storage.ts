import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppData } from './types';

/**
 * The only place where the app reads and writes its data.
 * Today it saves locally on the phone; to move to an online database
 * (Supabase or Firebase), replace these two functions.
 */
const KEY = 'tennis-coach-data-v1';

export async function loadData(): Promise<AppData | null> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as AppData) : null;
}

export async function saveData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}
