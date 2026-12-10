export type Point = [number, number];
export type Segment = [number, number, number, number];
export type Rect = [number, number, number, number];

/**
 * Court scheme, in vertical-court coordinates (viewBox -10 -20 140 280).
 * Same format as the web app, so importing is direct.
 * p = students, c = coach, k = cones, b = ball paths, m = movements, z = zones.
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
  /** Drill ids, in order. The same drill can appear more than once. */
  items: string[];
};

export type AppData = {
  drills: Drill[];
  sessions: Session[];
  favorites: string[];
};
