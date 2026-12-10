import AsyncStorage from '@react-native-async-storage/async-storage';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { cleanAppData } from './importExport';
import type { AppData, Drill } from './types';

/**
 * The only place where the app reads and writes its data.
 *
 * Data lives in a SQLite database on the phone (`tennis-coach.db`), one table per kind of
 * record, so moving to an online database (Supabase or Firebase) later only means
 * replacing `loadData` and `saveData`.
 *
 * Every save is a single transaction: either the whole new state is written or nothing
 * changes, so a crash halfway through a save cannot leave half-written data.
 */
const DB_NAME = 'tennis-coach.db';
/** Where versions up to 1.2.0 kept everything, as one JSON string. Read once, then left as a spare copy. */
const LEGACY_KEY = 'tennis-coach-data-v1';

/** Each entry upgrades the schema by one version; `PRAGMA user_version` stores the current one. */
const MIGRATIONS = [
  `
  CREATE TABLE meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  CREATE TABLE drills (
    id TEXT PRIMARY KEY NOT NULL,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    stroke TEXT NOT NULL,
    level TEXT NOT NULL,
    players TEXT NOT NULL,
    material TEXT NOT NULL,
    goal TEXT NOT NULL,
    description TEXT NOT NULL,
    easier TEXT NOT NULL,
    harder TEXT NOT NULL,
    video TEXT,
    scheme TEXT NOT NULL
  );
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY NOT NULL,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    note TEXT NOT NULL
  );
  CREATE TABLE session_items (
    session_id TEXT NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    drill_id TEXT NOT NULL REFERENCES drills (id) ON DELETE CASCADE,
    PRIMARY KEY (session_id, position)
  );
  CREATE TABLE favorites (
    drill_id TEXT PRIMARY KEY NOT NULL REFERENCES drills (id) ON DELETE CASCADE,
    position INTEGER NOT NULL
  );
  `,
];

let opening: Promise<SQLiteDatabase> | null = null;

function database(): Promise<SQLiteDatabase> {
  if (!opening)
    opening = open().catch((e) => {
      opening = null; // try again next time
      throw e;
    });
  return opening;
}

async function open(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let v = row?.user_version ?? 0; v < MIGRATIONS.length; v++) {
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(MIGRATIONS[v]);
      await tx.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return db;
}

type DrillRow = Omit<Drill, 'material' | 'video' | 'scheme'> & {
  position: number;
  material: string;
  video: string | null;
  scheme: string;
};
type SessionRow = { id: string; name: string; note: string };
type ItemRow = { session_id: string; drill_id: string };

function json<T>(text: string | null, fallback: T): T {
  if (!text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

/** Returns the saved data, or null on the very first launch (the app then shows the sample drills). */
export async function loadData(): Promise<AppData | null> {
  const db = await database();
  const init = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'initialized'");
  if (!init) return migrateFromAsyncStorage();

  const drills = await db.getAllAsync<DrillRow>('SELECT * FROM drills ORDER BY position');
  const sessions = await db.getAllAsync<SessionRow>('SELECT id, name, note FROM sessions ORDER BY position');
  const items = await db.getAllAsync<ItemRow>('SELECT session_id, drill_id FROM session_items ORDER BY session_id, position');
  const favorites = await db.getAllAsync<{ drill_id: string }>('SELECT drill_id FROM favorites ORDER BY position');

  const bySession = new Map<string, string[]>();
  items.forEach((it) => bySession.set(it.session_id, [...(bySession.get(it.session_id) ?? []), it.drill_id]));

  // run through the same checks as an import, so a damaged row can never crash the app
  return cleanAppData({
    drills: drills.map((r) => ({
      ...r,
      material: json<string[]>(r.material, []),
      video: json<Drill['video']>(r.video, null),
      scheme: json<Drill['scheme']>(r.scheme, {}),
    })),
    sessions: sessions.map((s) => ({ ...s, items: bySession.get(s.id) ?? [] })),
    favorites: favorites.map((f) => f.drill_id),
  });
}

/** One-time move of the data that versions up to 1.2.0 saved in AsyncStorage. */
async function migrateFromAsyncStorage(): Promise<AppData | null> {
  const raw = await AsyncStorage.getItem(LEGACY_KEY);
  if (!raw) return null;
  const parsed = json<unknown>(raw, null);
  if (!parsed) return null;
  const data = cleanAppData(parsed);
  await saveData(data);
  await setMeta('migrated_from', 'async-storage');
  return data;
}

async function setMeta(key: string, value: string) {
  const db = await database();
  await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', key, value);
}

/** Replaces everything saved with `data`, in a single transaction. */
export async function saveData(data: AppData): Promise<void> {
  const db = await database();
  const ids = new Set(data.drills.map((d) => d.id));

  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.execAsync('DELETE FROM session_items; DELETE FROM favorites; DELETE FROM sessions; DELETE FROM drills;');

    const drill = await tx.prepareAsync(
      `INSERT OR REPLACE INTO drills
        (id, position, name, stroke, level, players, material, goal, description, easier, harder, video, scheme)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const session = await tx.prepareAsync('INSERT OR REPLACE INTO sessions (id, position, name, note) VALUES (?, ?, ?, ?)');
    const item = await tx.prepareAsync('INSERT INTO session_items (session_id, position, drill_id) VALUES (?, ?, ?)');
    const favorite = await tx.prepareAsync('INSERT OR IGNORE INTO favorites (drill_id, position) VALUES (?, ?)');
    try {
      for (const [i, d] of data.drills.entries())
        await drill.executeAsync(
          d.id, i, d.name, d.stroke, d.level, d.players, JSON.stringify(d.material), d.goal,
          d.description, d.easier, d.harder, d.video ? JSON.stringify(d.video) : null, JSON.stringify(d.scheme),
        );
      for (const [i, s] of data.sessions.entries()) {
        await session.executeAsync(s.id, i, s.name, s.note);
        // links to drills that no longer exist are skipped instead of failing the whole save
        for (const [j, id] of s.items.filter((x) => ids.has(x)).entries()) await item.executeAsync(s.id, j, id);
      }
      for (const [i, id] of data.favorites.filter((x) => ids.has(x)).entries()) await favorite.executeAsync(id, i);
    } finally {
      await Promise.all([drill, session, item, favorite].map((st) => st.finalizeAsync()));
    }

    await tx.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('initialized', '1')");
    await tx.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('saved_at', ?)", new Date().toISOString());
  });
}
