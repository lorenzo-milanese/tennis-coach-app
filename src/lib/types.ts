export type Point = [number, number];
export type Segment = [number, number, number, number];
export type Rect = [number, number, number, number];

/**
 * Schema del campo, nelle coordinate del campo verticale (viewBox -10 -20 140 280).
 * Stesso formato della web app, così l'import è diretto.
 * p = allievi, c = maestro, k = coni, b = traiettorie palla, m = spostamenti, z = zone.
 */
export type Scheme = {
  p?: Point[];
  c?: Point[];
  k?: Point[];
  b?: Segment[];
  m?: Segment[];
  z?: Rect[];
};

export type Level = 'Base' | 'Intermedio' | 'Avanzato' | 'Tutti';

export type Video =
  | { kind: 'file'; uri: string; name: string }
  | { kind: 'link'; url: string };

export type Drill = {
  id: string;
  name: string;
  stroke: string;
  level: Level;
  players: string;
  material: string[];
  goal: string;
  description: string;
  easier: string;
  harder: string;
  video: Video | null;
  scheme: Scheme;
};

export type Session = {
  id: string;
  name: string;
  note: string;
  /** Id degli esercizi, in ordine. Lo stesso esercizio può comparire più volte. */
  items: string[];
};

export type AppData = {
  drills: Drill[];
  sessions: Session[];
  favorites: string[];
};
