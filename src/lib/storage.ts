import AsyncStorage from '@react-native-async-storage/async-storage';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { validateData } from './importExport';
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
  if (row && row.user_version > MIGRATIONS.length) throw new Error('Database più recente di questa app.');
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

/** Returns the saved data, or null on the very first launch (the app then shows the sample drills). */
export async function loadData(): Promise<AppData | null> {
  const db = await database();
  const init = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'initialized'");
  if (init && init.value !== '1') throw new Error('Database incompleto');
  if (!init) {
    const existing = await db.getFirstAsync(
      `SELECT 1 FROM drills UNION ALL SELECT 1 FROM sessions UNION ALL SELECT 1 FROM meta
       UNION ALL SELECT 1 FROM favorites UNION ALL SELECT 1 FROM session_items LIMIT 1`,
    );
    if (existing) throw new Error('Database incompleto');
    return migrateFromAsyncStorage();
  }

  const drills = await db.getAllAsync<DrillRow>('SELECT * FROM drills ORDER BY position');
  const sessions = await db.getAllAsync<SessionRow>('SELECT id, name, note FROM sessions ORDER BY position');
  const items = await db.getAllAsync<ItemRow>('SELECT session_id, drill_id FROM session_items ORDER BY session_id, position');
  const favorites = await db.getAllAsync<{ drill_id: string }>('SELECT drill_id FROM favorites ORDER BY position');

  const bySession = new Map<string, string[]>();
  for (const s of sessions) bySession.set(s.id, []);
  for (const it of items) {
    const list = bySession.get(it.session_id);
    if (!list) throw new Error('Sessione mancante');
    list.push(it.drill_id);
  }

  // run through the same checks as an import, so a damaged row can never crash the app
  return validateData({
    drills: drills.map((r) => ({
      ...r,
      material: JSON.parse(r.material),
      video: r.video === null ? null : JSON.parse(r.video),
      scheme: JSON.parse(r.scheme),
    })),
    sessions: sessions.map((s) => ({ ...s, items: bySession.get(s.id) ?? [] })),
    favorites: favorites.map((f) => f.drill_id),
  });
}

/** One-time move of the data that versions up to 1.2.0 saved in AsyncStorage. */
async function migrateFromAsyncStorage(): Promise<AppData | null> {
  const raw = await AsyncStorage.getItem(LEGACY_KEY);
  if (raw === null) return null;
  const data = validateData(JSON.parse(raw));
  await saveData(data);
  return data;
}

/** Preserve the unreadable source before an explicitly requested recovery. */
export async function recoverySource() {
  const db = await database();
  return { database: await db.serializeAsync(), legacy: await AsyncStorage.getItem(LEGACY_KEY) };
}

function changes<T extends { id: string }>(before: T[], after: T[]) {
  const ids = new Set(after.map((row) => row.id));
  return {
    removed: before.filter((row) => !ids.has(row.id)),
    changed: Array.from(after.entries()).filter(([index, row]) => before[index] !== row),
  };
}

/** Missing means an older installation. An empty value marks an already consumed undo. */
export async function readImportUndo(): Promise<string | null | undefined> {
  const db = await database();
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'import_undo'");
  return row ? row.value || null : undefined;
}

/** The baseline must be the last committed immutable state, never a pending save. */
export async function saveData(data: AppData, previous?: AppData, undo?: string | null): Promise<void> {
  const db = await database();
  const drills = changes(previous?.drills ?? [], data.drills);
  const sessions = changes(previous?.sessions ?? [], data.sessions);
  const oldSessions = new Map(previous?.sessions.map((s) => [s.id, s]));
  await db.withExclusiveTransactionAsync(async (tx) => {
    // The undo and the imported data must commit or roll back together.
    if (undo !== undefined) {
      await tx.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('import_undo', ?)", undo ?? '');
    }
    if (!previous) {
      await tx.execAsync('DELETE FROM session_items; DELETE FROM favorites; DELETE FROM sessions; DELETE FROM drills;');
    }
    if (previous && previous.favorites !== data.favorites) await tx.execAsync('DELETE FROM favorites');
    for (const s of sessions.removed) {
      await tx.runAsync('DELETE FROM session_items WHERE session_id = ?', s.id);
      await tx.runAsync('DELETE FROM sessions WHERE id = ?', s.id);
    }
    for (const [i, d] of drills.changed) {
      // REPLACE would delete the existing row and cascade into sessions and favorites.
      await tx.runAsync(
        `INSERT INTO drills
          (id, position, name, stroke, level, players, material, goal, description, easier, harder, video, scheme)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET position=excluded.position, name=excluded.name, stroke=excluded.stroke,
          level=excluded.level, players=excluded.players, material=excluded.material, goal=excluded.goal,
          description=excluded.description, easier=excluded.easier, harder=excluded.harder,
          video=excluded.video, scheme=excluded.scheme`,
        d.id, i, d.name, d.stroke, d.level, d.players, JSON.stringify(d.material), d.goal,
        d.description, d.easier, d.harder, d.video ? JSON.stringify(d.video) : null, JSON.stringify(d.scheme),
      );
    }
    for (const [i, s] of sessions.changed) {
      await tx.runAsync(
        `INSERT INTO sessions (id, position, name, note) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET position=excluded.position, name=excluded.name, note=excluded.note`,
        s.id, i, s.name, s.note,
      );
      const old = oldSessions.get(s.id);
      if (old?.items === s.items) continue;
      if (old) await tx.runAsync('DELETE FROM session_items WHERE session_id = ?', s.id);
      for (const [j, id] of s.items.entries())
        await tx.runAsync('INSERT INTO session_items (session_id, position, drill_id) VALUES (?, ?, ?)', s.id, j, id);
    }
    for (const d of drills.removed) await tx.runAsync('DELETE FROM drills WHERE id = ?', d.id);
    if (previous?.favorites !== data.favorites) {
      for (const [i, id] of data.favorites.entries())
        await tx.runAsync('INSERT INTO favorites (drill_id, position) VALUES (?, ?)', id, i);
    }
    if (!previous) await tx.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('initialized', '1')");
    await tx.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('saved_at', ?)", new Date().toISOString());
  });
}
