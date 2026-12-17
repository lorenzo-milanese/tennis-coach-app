import type { AppData } from './types';

type Write = (data: AppData, previous?: AppData, undo?: string | null) => Promise<void>;

/** Only advance the baseline after a commit. Import failures are never retried as normal edits. */
export function createSaver(save: Write, onFailure: (failed: boolean) => void, initial?: AppData) {
  let committed = initial;
  let pending: AppData | undefined;
  let running: Promise<void> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let replacing = false;

  async function flush(): Promise<boolean> {
    clearTimeout(timer);
    while (running) await running;
    if (!pending) return true;
    const data = pending;
    pending = undefined;
    running = save(data, committed).then(
      () => {
        committed = data;
        onFailure(false);
      },
      () => {
        pending ??= data;
        onFailure(true);
      },
    ).finally(() => {
      running = undefined;
    });
    await running;
    return committed === data;
  }

  return {
    schedule(data: AppData) {
      if (data === committed && !pending && !running) return;
      pending = data;
      clearTimeout(timer);
      timer = setTimeout(flush, 300);
    },
    flush,
    async replace(next: AppData, prepareUndo: () => Promise<string | null>) {
      if (replacing) throw new Error('Ripristino già in corso.');
      replacing = true;
      try {
        if (!await flush()) throw new Error('Salva le modifiche in sospeso prima di importare.');
        let undo: string | null;
        try {
          undo = await prepareUndo();
        } catch {
          throw new Error('Impossibile creare la copia di sicurezza. Operazione annullata.');
        }
        try {
          await save(next, undefined, undo);
        } catch {
          throw new Error('Salvataggio non riuscito. I dati precedenti sono stati mantenuti.');
        }
        committed = next;
        onFailure(false);
      } finally {
        replacing = false;
      }
    },
  };
}
