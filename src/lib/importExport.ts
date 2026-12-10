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

/** Reads JSON exported from the web app, or a backup of this app. */
export function parseImport(text: string): AppData {
  let o: unknown;
  try {
    o = JSON.parse(text.trim().replace(/^﻿/, ''));
  } catch {
    throw new Error('Il testo non è un file di dati valido. Controlla di aver copiato tutto.');
  }
  if (!o || typeof o !== 'object') throw new Error('File di dati non riconosciuto.');
  const r = o as Record<string, unknown>;

  if (r.format === BACKUP_FORMAT && r.data && typeof r.data === 'object') return cleanAppData(r.data);
  if (r.format === PWA_FORMAT && Array.isArray(r.drills)) {
    const drills = (r.drills as PwaDrill[]).filter((d) => d && d.id && d.n).map(fromPwaDrill);
    return finish(drills, r.sessions as PwaSession[], r.favorites);
  }
  if ('u' in r || 'S' in r || 'f' in r || 'x' in r) return fromPwaStorage(r);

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
