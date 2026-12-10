import type { Level } from './types';

export const STROKES = [
  'Riscaldamento',
  'Dritto',
  'Rovescio',
  'Servizio',
  'Risposta',
  'Rete',
  'Palleggio',
  'Gambe',
  'Partita',
];

export const LEVELS: Level[] = ['Base', 'Intermedio', 'Avanzato', 'Tutti'];

export const PLAYERS = ['1', '2', '1–2', '1–3', '1–4', '2–4', '1–6', '4–8'];

export const MATERIALS = [
  'Cesto',
  'Coni',
  'Palle',
  'Macchina lanciapalle',
  'Palle depressurizzate',
  'Elastici',
  'Cerchi',
];

export const playersLabel = (g: string) => (g === '1' ? '1 giocatore' : `${g} giocatori`);

export const newId = (prefix = 'u') =>
  prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
