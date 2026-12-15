import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { newId } from './constants';
import { recoverySource } from './storage';
import { makeBackup, parseImport } from './importExport';
import type { AppData } from './types';

/**
 * Automatic copies of the data, kept as JSON files in the app's own folder on the phone:
 * one a day (the data as it was at the day's first launch) and one before every import or restore.
 * They use the same format as the backups the coach shares, so restoring is just an import.
 */
const KEEP = 3;

export type BackupKind = 'daily' | 'before-import';

export type BackupInfo = {
  uri: string;
  kind: BackupKind;
  date: Date;
  data: AppData;
};

const supported = Platform.OS !== 'web';

function folder(): Directory {
  const dir = new Directory(Paths.document, 'backups');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

const pad = (n: number) => String(n).padStart(2, '0');
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const time = (d: Date) => `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;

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

export async function autoBackup(data: AppData, kind: BackupKind): Promise<void> {
  const text = makeBackup(data);
  parseImport(text);
  if (!supported) {
    if (kind === 'before-import') await webCopy(WEB_COPY, text);
    return;
  }
  const now = new Date();
  const name = kind === 'daily' ? `daily-${day(now)}.json` : `before-import-${day(now)}-${time(now)}-${newId()}.json`;
  const file = new File(folder(), name);
  if (kind === 'daily' && file.exists) {
    try {
      parseImport(await file.text());
      rotate(file);
      return;
    } catch {
      // Keep damaged copies outside the rotation.
      await file.move(new File(folder(), name + '.' + newId() + '.invalid'));
    }
  }
  const temp = new File(folder(), name + '.tmp');
  try {
    temp.create({ overwrite: true });
    await temp.write(text);
    if (await temp.text() !== text) throw new Error('Copia incompleta');
    await temp.move(file);
  } catch (error) {
    if (temp.exists) temp.delete();
    throw error;
  }
  rotate(file);
}

/** Keep only the newest copies. Best effort, and never deletes the copy just verified. */
function rotate(keep: File) {
  try {
    for (const old of files().filter((f) => f.uri !== keep.uri).slice(KEEP - 1)) old.delete();
  } catch {
    // Retry on the next backup.
  }
}

/** The automatic copies, newest first. Unreadable files are skipped. */
export async function listBackups(): Promise<BackupInfo[]> {
  if (!supported) {
    const text = await AsyncStorage.getItem(WEB_COPY);
    return text ? [{ uri: WEB_COPY, kind: 'before-import', date: new Date(JSON.parse(text).exportedAt), data: parseImport(text) }] : [];
  }
  const out: BackupInfo[] = [];
  for (const f of files()) {
    try {
      const text = await f.text();
      const at = (JSON.parse(text) as { exportedAt?: string }).exportedAt;
      out.push({
        uri: f.uri,
        kind: f.name.startsWith('before-import') ? 'before-import' : 'daily',
        date: at ? new Date(at) : new Date(f.modificationTime ?? 0),
        data: parseImport(text),
      });
    } catch {
      // skip
    }
  }
  return out.slice(0, KEEP);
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
  for (const backup of files()) collect(parseImport(await backup.text()));
  for (const clip of candidates) if (!refs.has(clip.name)) clip.delete();
}
