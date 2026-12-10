import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { makeBackup, parseImport } from './importExport';
import type { AppData } from './types';

/**
 * Automatic copies of the data, kept as JSON files in the app's own folder on the phone:
 * one a day (the data as it was at the day's first launch) and one before every import or restore.
 * They use the same format as the backups the coach shares, so restoring is just an import.
 */
const KEEP = 14;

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

/** Saves a copy of `data`. A daily copy is written only once per day. Never throws. */
export async function autoBackup(data: AppData, kind: BackupKind): Promise<void> {
  if (!supported) return;
  try {
    const now = new Date();
    const name = kind === 'daily' ? `daily-${day(now)}.json` : `before-import-${day(now)}-${time(now)}.json`;
    const file = new File(folder(), name);
    if (file.exists) {
      if (kind === 'daily') return;
      file.delete();
    }
    file.create();
    await file.write(makeBackup(data));
    files()
      .slice(KEEP)
      .forEach((f) => f.delete());
  } catch {
    // a missing copy must never stop the app
  }
}

/** The automatic copies, newest first. Unreadable files are skipped. */
export async function listBackups(): Promise<BackupInfo[]> {
  if (!supported) return [];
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
  return out;
}

/** The newest readable copy, used if the database itself cannot be read. */
export async function latestBackup(): Promise<BackupInfo | null> {
  return (await listBackups())[0] ?? null;
}
