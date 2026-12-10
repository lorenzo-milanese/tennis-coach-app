import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppData } from './types';

/**
 * Unico punto in cui l'app legge e scrive i dati.
 * Oggi salva in locale sul telefono; per passare a un database online
 * (Supabase o Firebase) basta sostituire queste due funzioni.
 */
const KEY = 'tennis-coach-data-v1';

export async function loadData(): Promise<AppData | null> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as AppData) : null;
}

export async function saveData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}
