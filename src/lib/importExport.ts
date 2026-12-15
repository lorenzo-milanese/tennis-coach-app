import { LEVELS, MATERIALS, newId } from './constants';
import { SAMPLE_DRILLS, SAMPLE_SESSIONS } from './seed';
import type { AppData, Drill, Level, Scheme, Session } from './types';

/** A drill as the web app saves it (short field names). */
export type PwaDrill = {
  id: string;
  n: string;
  c: string;
  l: string;
  g: string;
  mat?: string;
  o?: string;
  d?: string;
  v?: string[];
  vid?: string;
  s?: Scheme;
  u?: number;
  t?: number;
};

type PwaSession = { name?: string; note?: string; items?: unknown[] };

export const BACKUP_FORMAT = 'tennis-coach-app';
export const PWA_FORMAT = 'esercizi-tennis-pwa';

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const dash = (v: unknown) => {
  const s = str(v);
  return s === '—' || s === '-' ? '' : s;
};

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function cleanTuples(v: unknown, size: number): number[][] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((t): t is unknown[] => Array.isArray(t) && t.length === size)
    .map((t) => t.map(num))
    .filter((t): t is number[] => t.every((x) => x !== null));
}

export function cleanScheme(s: unknown): Scheme {
  const o = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
  const out: Scheme = {};
  const p = cleanTuples(o.p, 2), c = cleanTuples(o.c, 2), k = cleanTuples(o.k, 2);
  const b = cleanTuples(o.b, 4), m = cleanTuples(o.m, 4), z = cleanTuples(o.z, 4);
  if (p.length) out.p = p as Scheme['p'];
  if (c.length) out.c = c as Scheme['c'];
  if (k.length) out.k = k as Scheme['k'];
  if (b.length) out.b = b as Scheme['b'];
  if (m.length) out.m = m as Scheme['m'];
  if (z.length) out.z = z as Scheme['z'];
  return out;
}

const level = (v: unknown): Level => (LEVELS.includes(v as Level) ? (v as Level) : 'Tutti');

/** "Cesto, coni" → ["Cesto", "Coni"], using the standard list's names when they match. */
export function splitMaterial(m: unknown): string[] {
  const s = dash(m);
  if (!s) return [];
  return s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => MATERIALS.find((k) => k.toLowerCase() === x.toLowerCase()) ?? x[0].toUpperCase() + x.slice(1));
}

const stripPrefix = (list: string[], prefix: string) => {
  const hit = list.find((x) => x.toLowerCase().startsWith(prefix.toLowerCase()));
  return hit ? hit.slice(prefix.length).trim() : '';
};

export function fromPwaDrill(d: PwaDrill): Drill {
  const v = Array.isArray(d.v) ? d.v.filter((x): x is string => typeof x === 'string') : [];
  let easier = stripPrefix(v, 'Più facile:');
  let harder = stripPrefix(v, 'Più difficile:');
  // variants without a prefix: the first becomes "easier", the second "harder"
  const loose = v.filter((x) => !/^più (facile|difficile):/i.test(x));
  if (!easier && loose[0]) easier = loose.shift()!;
  if (!harder && loose[0]) harder = loose.shift()!;
  return {
    id: str(d.id) || newId(),
    name: str(d.n) || 'Esercizio senza nome',
    stroke: str(d.c) || 'Dritto',
    level: level(d.l),
    players: str(d.g) || '1–4',
    material: splitMaterial(d.mat),
    goal: dash(d.o),
    description: str(d.d),
    easier,
    harder,
    video: null,
    scheme: cleanScheme(d.s),
  };
}

function cleanDrill(x: unknown): Drill | null {
  if (!x || typeof x !== 'object') return null;
  const d = x as Record<string, unknown>;
  if (!str(d.id) || !str(d.name)) return null;
  const vid = d.video as Record<string, unknown> | null | undefined;
  let video: Drill['video'] = null;
  if (vid && vid.kind === 'link' && str(vid.url)) video = { kind: 'link', url: str(vid.url) };
  if (vid && vid.kind === 'file' && str(vid.uri)) video = { kind: 'file', uri: str(vid.uri), name: str(vid.name) };
  return {
    id: str(d.id),
    name: str(d.name),
    stroke: str(d.stroke) || 'Dritto',
    level: level(d.level),
    players: str(d.players) || '1–4',
    material: Array.isArray(d.material) ? d.material.map(str).filter(Boolean) : splitMaterial(d.material),
    goal: str(d.goal),
    description: str(d.description),
    easier: str(d.easier),
    harder: str(d.harder),
    video,
    scheme: cleanScheme(d.scheme),
  };
}

function cleanSessions(list: unknown, drillIds: Set<string>): Session[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const uniqueId = (v: unknown) => {
    let id = str(v);
    if (!id || seen.has(id)) id = newId('s');
    seen.add(id);
    return id;
  };
  return list
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
    .map((s) => ({
      id: uniqueId(s.id),
      name: str(s.name) || 'Sessione',
      note: str(s.note),
      items: (Array.isArray(s.items) ? s.items : [])
        // the web app also saved {id, t}: keep only the id, no minutes
        .map((it) => (typeof it === 'string' ? it : str((it as { id?: unknown } | null)?.id)))
        .filter((id) => drillIds.has(id)),
    }));
}

function finish(drills: Drill[], sessions: unknown, favorites: unknown): AppData {
  // duplicate ids: keep the last one
  const map = new Map<string, Drill>();
  drills.forEach((d) => map.set(d.id, d));
  const list = [...map.values()];
  const ids = new Set(list.map((d) => d.id));
  return {
    drills: list,
    sessions: cleanSessions(sessions, ids),
    favorites: Array.isArray(favorites) ? favorites.map(str).filter((id) => ids.has(id)) : [],
  };
}

/** Checks data in this app's own shape (a backup or the saved data), dropping anything malformed. */
export function cleanAppData(o: unknown): AppData {
  const d = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
  const drills = (Array.isArray(d.drills) ? d.drills : []).map(cleanDrill).filter((x): x is Drill => !!x);
  return finish(drills, d.sessions, d.favorites);
}

/** Converts the web app's raw save (localStorage "tennis-drills-v1"). */
function fromPwaStorage(o: Record<string, unknown>): AppData {
  const D: PwaDrill[] = SAMPLE_DRILLS.map((d) => ({ ...d }));
  (Array.isArray(o.u) ? o.u : []).forEach((u: PwaDrill) => {
    if (!u || !u.id) return;
    const i = D.findIndex((d) => d.id === u.id);
    if (i < 0) D.push(u);
    else D[i] = u;
  });
  const gone = new Set(Array.isArray(o.x) ? o.x : []);
  const drills = D.filter((d) => !gone.has(d.id)).map(fromPwaDrill);
  const S = Array.isArray(o.S) ? o.S : [];
  const sessions = SAMPLE_SESSIONS.map((s, i) => ({ ...s, items: Array.isArray(S[i]) ? S[i] : s.items }));
  return finish(drills, sessions, o.f);
}

function record(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x);
}

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Dati incompleti o non validi. Nessun dato è stato sostituito.');
}

const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string');

function validScheme(x: unknown) {
  return record(x) && Object.entries(x).every(([key, values]) =>
    ['p', 'c', 'k', 'm', 'b', 'z'].includes(key) && Array.isArray(values) &&
    cleanTuples(values, ['p', 'c', 'k'].includes(key) ? 2 : 4).length === values.length);
}

/** Refuse partial restores. In particular, never turn a broken archive into an empty one. */
export function validateData(value: unknown): AppData {
  check(record(value));
  const { drills, sessions, favorites } = value;
  check(Array.isArray(drills) && Array.isArray(sessions) && strings(favorites));
  const ids = new Set<string>();
  for (const d of drills) {
    check(record(d) && str(d.id) && str(d.name) && !ids.has(str(d.id)));
    check(str(d.stroke) && str(d.players) && LEVELS.includes(d.level as Level));
    check(strings(d.material) && strings([d.goal, d.description, d.easier, d.harder]) && validScheme(d.scheme));
    const v = d.video;
    check(v === null || (record(v) && (
      (v.kind === 'file' && str(v.uri) && typeof v.name === 'string') ||
      (v.kind === 'link' && str(v.url))
    )));
    ids.add(str(d.id));
  }
  const sessionIds = new Set<string>();
  for (const s of sessions) {
    check(record(s) && str(s.id) && !sessionIds.has(str(s.id)) && str(s.name) && typeof s.note === 'string');
    check(strings(s.items) && s.items.every((id) => ids.has(id)));
    sessionIds.add(str(s.id));
  }
  check(favorites.every((id) => ids.has(id)) && new Set(favorites).size === favorites.length);
  return cleanAppData(value);
}

function validPwaDrill(x: unknown) {
  return record(x) && !!str(x.id) && !!str(x.n) && (x.s == null || validScheme(x.s));
}

function validItems(x: unknown) {
  return Array.isArray(x) && x.every((item) => str(item) || (record(item) && str(item.id)));
}

/** Reads JSON exported from the web app, or a backup of this app. */
export function parseImport(text: string): AppData {
  let r: unknown;
  try {
    r = JSON.parse(text.trim());
  } catch {
    throw new Error('Il testo non è un file di dati valido. Controlla di aver copiato tutto.');
  }
  check(record(r));
  if (r.format === BACKUP_FORMAT) {
    if (r.version !== 1) throw new Error('Versione del backup non supportata.');
    return validateData(r.data);
  }
  if (r.format === PWA_FORMAT) {
    check(Array.isArray(r.drills) && r.drills.every(validPwaDrill));
    check(new Set(r.drills.map((d) => str(d.id))).size === r.drills.length);
    check(r.sessions === undefined || (Array.isArray(r.sessions) &&
      r.sessions.every((s) => record(s) && validItems(s.items))));
    check(r.favorites === undefined || strings(r.favorites));
    const sessions = r.sessions as PwaSession[] | undefined;
    const data = finish(r.drills.map(fromPwaDrill), sessions, r.favorites);
    check(data.sessions.every((s, i) => s.items.length === sessions?.[i].items?.length));
    check(!r.favorites || data.favorites.length === r.favorites.length);
    return validateData(data);
  }
  // The unversioned web save needs more evidence than a single generic key.
  const keys = ['u', 'S', 'f', 'x'].filter((key) => key in r);
  const hasWebLists = ('u' in r || 'S' in r) && keys.length >= 2;
  const hasCustomDrills = Array.isArray(r.u) && r.u.length > 0;
  if (!('format' in r) && (hasWebLists || hasCustomDrills)) {
    check(r.u === undefined || (Array.isArray(r.u) && r.u.every(validPwaDrill)));
    check(r.S === undefined || (Array.isArray(r.S) && r.S.every(validItems)));
    check(r.f === undefined || strings(r.f));
    check(r.x === undefined || strings(r.x));
    return validateData(fromPwaStorage(r));
  }
  throw new Error('File di dati non riconosciuto.');
}

export function makeBackup(data: AppData): string {
  return JSON.stringify(
    { format: BACKUP_FORMAT, version: 1, exportedAt: new Date().toISOString(), data },
    null,
    1,
  );
}

export function sampleData(): AppData {
  const drills = SAMPLE_DRILLS.map(fromPwaDrill);
  return finish(
    drills,
    SAMPLE_SESSIONS.map((s, i) => ({ ...s, id: `s${i + 1}` })),
    ['d1', 'd3', 'd6'],
  );
}
