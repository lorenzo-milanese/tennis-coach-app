import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { autoBackup, preserveUnreadable, pruneUnusedVideos } from './backups';
import { newId } from './constants';
import { sampleData } from './importExport';
import { createSaver } from './persistence';
import { loadData, saveData } from './storage';
import type { AppData, Drill, Session } from './types';

type Store = {
  ready: boolean;
  data: AppData;
  drill: (id: string) => Drill | undefined;
  session: (id: string) => Session | undefined;
  isFav: (id: string) => boolean;
  saveDrill: (d: Drill) => void;
  deleteDrill: (id: string) => void;
  toggleFav: (id: string) => void;
  createSession: (name: string, note: string) => string;
  updateSession: (id: string, patch: Partial<Pick<Session, 'name' | 'note'>>) => void;
  deleteSession: (id: string) => void;
  addToSession: (id: string, drillIds: string[]) => void;
  removeFromSession: (id: string, index: number) => void;
  moveInSession: (id: string, index: number, delta: number) => void;
  replaceAll: (d: AppData) => Promise<void>;
  recovery: boolean;
  saveFailed: boolean;
  retry: () => void;
};

const Ctx = createContext<Store | null>(null);

/* Snackbar globale (messaggi brevi in basso, come i toast della web app) */
type Toast = (msg: string) => void;
export const ToastCtx = createContext<Toast>(() => {});
export const useToast = () => useContext(ToastCtx);

export function DataProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [data, setData] = useState<AppData>({ drills: [], sessions: [], favorites: [] });
  const [ready, setReady] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const saver = useRef<ReturnType<typeof createSaver> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = await loadData();
        if (cancelled) return;
        const initial = saved ?? sampleData();
        saver.current = createSaver(saveData, setSaveFailed, saved ?? undefined);
        setData(initial);
        setRecovery(false);
        void autoBackup(initial, 'daily').then(
          () => { if (!cancelled) void pruneUnusedVideos(initial).catch(() => {}); },
          () => toast('Copia giornaliera non riuscita'),
        );
      } catch {
        if (cancelled) return;
        saver.current = createSaver(saveData, setSaveFailed);
        setRecovery(true);
      }
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, [toast, attempt]);

  useEffect(() => {
    if (ready && !recovery) saver.current?.schedule(data);
  }, [data, ready, recovery]);

  const retry = useCallback(() => {
    if (recovery) {
      setReady(false);
      setAttempt((n) => n + 1);
    } else void saver.current?.flush();
  }, [recovery]);

  // write any change still waiting as soon as the app goes to the background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') void saver.current?.flush();
    });
    return () => sub.remove();
  }, []);

  const mapSession = useCallback((id: string, fn: (s: Session) => Session) => {
    setData((d) => ({ ...d, sessions: d.sessions.map((s) => (s.id === id ? fn(s) : s)) }));
  }, []);

  const store = useMemo<Store>(
    () => ({
      ready,
      data,
      drill: (id) => data.drills.find((d) => d.id === id),
      session: (id) => data.sessions.find((s) => s.id === id),
      isFav: (id) => data.favorites.includes(id),
      saveDrill: (drill) =>
        setData((d) => {
          const i = d.drills.findIndex((x) => x.id === drill.id);
          const drills = [...d.drills];
          if (i < 0) drills.push(drill);
          else drills[i] = drill;
          return { ...d, drills };
        }),
      deleteDrill: (id) =>
        setData((d) => ({
          drills: d.drills.filter((x) => x.id !== id),
          favorites: d.favorites.filter((x) => x !== id),
          sessions: d.sessions.map((s) => ({ ...s, items: s.items.filter((x) => x !== id) })),
        })),
      toggleFav: (id) =>
        setData((d) => ({
          ...d,
          favorites: d.favorites.includes(id) ? d.favorites.filter((x) => x !== id) : [...d.favorites, id],
        })),
      createSession: (name, note) => {
        const id = newId('s');
        setData((d) => ({ ...d, sessions: [...d.sessions, { id, name, note, items: [] }] }));
        return id;
      },
      updateSession: (id, patch) => mapSession(id, (s) => ({ ...s, ...patch })),
      deleteSession: (id) => setData((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) })),
      addToSession: (id, drillIds) => mapSession(id, (s) => ({ ...s, items: [...s.items, ...drillIds] })),
      removeFromSession: (id, index) =>
        mapSession(id, (s) => ({ ...s, items: s.items.filter((_, i) => i !== index) })),
      moveInSession: (id, index, delta) =>
        mapSession(id, (s) => {
          const j = index + delta;
          if (j < 0 || j >= s.items.length) return s;
          const items = [...s.items];
          [items[index], items[j]] = [items[j], items[index]];
          return { ...s, items };
        }),
      recovery,
      saveFailed,
      retry,
      replaceAll: async (d) => {
        if (!saver.current) throw new Error('Archivio non ancora pronto.');
        await saver.current.replace(d, () => recovery ? preserveUnreadable() : autoBackup(data, 'before-import'));
        setData(d);
        setRecovery(false);
      },
    }),
    [data, ready, mapSession, recovery, saveFailed, retry],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useData() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useData fuori da DataProvider');
  return s;
}

