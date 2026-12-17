import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { newId } from './constants';
import { readImportUndo, recoverySource } from './storage';
import { makeBackup, parseImport } from './importExport';
import type { AppData } from './types';

const supported = Platform.OS !== 'web';

function folder(): Directory {
  const dir = new Directory(Paths.document, 'backups');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

function files(): File[] {
  return folder()
    .list()
    .filter((f): f is File => f instanceof File && f.name.endsWith('.json'))
    .sort((a, b) => (b.modificationTime ?? 0) - (a.modificationTime ?? 0));
}

const WEB_COPY = 'tennis-coach-before-import';

async function webCopy(key: string, text: string) {
  await AsyncStorage.setItem(key, text);
  if (await AsyncStorage.getItem(key) !== text) throw new Error('Copia non verificata');
}

/** Keep a raw snapshot for manual recovery when a normal JSON export is impossible. */
export async function preserveUnreadable() {
  const { database, legacy } = await recoverySource();
  const id = newId('recovery-');
  if (!supported) {
    if (legacy === null) throw new Error('Dati non disponibili');
    return webCopy(id, legacy);
  }
  if (!database?.length) throw new Error('Database non disponibile');
  const snapshot = new File(folder(), id + '.db');
  snapshot.create();
  await snapshot.write(database);
  if (snapshot.size !== database.length) throw new Error('Copia incompleta');
  if (legacy !== null) {
    const raw = new File(folder(), id + '.txt');
    raw.create();
    await raw.write(legacy);
    if (await raw.text() !== legacy) throw new Error('Copia incompleta');
  }
}

/** Only a real import gets an undo. Never fall back to a daily copy. */
export function prepareImportUndo(data: AppData): string {
  const text = makeBackup(data);
  parseImport(text);
  return text;
}

export async function lastImportCopy(): Promise<AppData | null> {
  let text = await readImportUndo();
  if (text === undefined) {
    // Older versions kept separate files. Leave them intact, but offer only the latest pre-import copy.
    if (supported) {
      const latest = files().find((file) => file.name.startsWith('before-import-'));
      if (latest) text = await latest.text();
    } else {
      text = await AsyncStorage.getItem(WEB_COPY);
    }
  }
  return text == null ? null : parseImport(text);
}

/** Only consider app-owned clips that existed at launch. Never prune on incomplete reads. */
export async function pruneUnusedVideos(current: AppData) {
  if (!supported) return;
  const dir = new Directory(Paths.document, 'video');
  if (!dir.exists || folder().list().some((f) => f.name.startsWith('recovery-') || f.name.endsWith('.invalid'))) return;
  const cutoff = Date.now() - 86400000;
  const candidates = dir.list().filter((f): f is File =>
    f instanceof File && /^clip-\w+-/.test(f.name) && !!f.modificationTime && f.modificationTime < cutoff);

  if (!candidates.length) return;
  const refs = new Set<string>();
  function collect(data: AppData) {
    for (const { video } of data.drills) {
      if (video?.kind !== 'file') continue;
      const name = video.uri.split('/').pop();
      if (name) refs.add(name);
    }
  }
  collect(current);
  const undo = await lastImportCopy();
  if (undo) collect(undo);
  // Files from older versions may still refer to local clips.
  for (const backup of files()) collect(parseImport(await backup.text()));
  for (const clip of candidates) if (!refs.has(clip.name)) clip.delete();
}
