import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { autoBackup, latestBackup } from './backups';
import { newId } from './constants';
import { sampleData } from './importExport';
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
  replaceAll: (d: AppData) => void;
};

const Ctx = createContext<Store | null>(null);

/* Snackbar globale (messaggi brevi in basso, come i toast della web app) */
type Toast = (msg: string) => void;
export const ToastCtx = createContext<Toast>(() => {});
export const useToast = () => useContext(ToastCtx);

/** Writes the latest state shortly after a change, one save at a time, never two at once. */
function createSaver(save: (d: AppData) => Promise<void>, onError: () => void) {
  let pending: AppData | null = null;
  let running: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let failing = false;

  async function flush() {
    clearTimeout(timer);
    while (running) await running;
    if (!pending) return;
    const d = pending;
    pending = null;
    running = save(d)
      .then(
        () => {
          failing = false;
        },
        () => {
          if (!pending) pending = d; // retried with the next change or the next flush
          if (!failing) onError();
          failing = true;
        },
      )
      .finally(() => {
        running = null;
      });
    await running;
  }

  return {
    schedule(d: AppData) {
      pending = d;
      clearTimeout(timer);
      timer = setTimeout(flush, 300);
    },
    flush,
  };
}

const longDate = (d: Date) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });

export function DataProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [data, setData] = useState<AppData>({ drills: [], sessions: [], favorites: [] });
  const [ready, setReady] = useState(false);
  /** False only if the saved data could not be read: then nothing is written until a backup is restored. */
  const canSave = useRef(false);
  /** The data just read from the database, which does not need to be written back. */
  const unchanged = useRef<AppData | null>(null);
  const saver = useRef<ReturnType<typeof createSaver> | null>(null);
  saver.current ??= createSaver(saveData, () => toast('Salvataggio non riuscito: riprovo alla prossima modifica'));

  useEffect(() => {
    (async () => {
      let saved: AppData | null = null;
      let fromDb = false;
      try {
        saved = await loadData();
        fromDb = !!saved;
        canSave.current = true;
      } catch {
        const copy = await latestBackup();
        if (copy) {
          saved = copy.data;
          canSave.current = true;
          toast(`Dati recuperati dalla copia del ${longDate(copy.date)}`);
        } else toast('Non riesco a leggere i dati salvati. Ripristina un backup da Importa ed esporta dati.');
      }
      const initial = saved ?? sampleData();
      if (fromDb) unchanged.current = initial;
      if (canSave.current) void autoBackup(initial, 'daily');
      setData(initial);
      setReady(true);
    })();
  }, [toast]);

  useEffect(() => {
    if (!ready || !canSave.current || data === unchanged.current) return;
    saver.current?.schedule(data);
  }, [data, ready]);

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
      replaceAll: (d) => {
        // keep a copy of what is being replaced, so an import or restore can be undone
        void autoBackup(data, 'before-import');
        canSave.current = true;
        setData(d);
      },
    }),
    [data, ready, mapSession],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useData() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useData fuori da DataProvider');
  return s;
}

