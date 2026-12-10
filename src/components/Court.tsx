import { memo } from 'react';
import { useTheme } from 'react-native-paper';
import Svg, { Circle, G, Path, Polygon, Rect } from 'react-native-svg';

import { COURT } from '@/lib/theme';
import type { Scheme } from '@/lib/types';

/**
 * Campo in terra rossa disegnato come nella web app.
 * Le coordinate dello schema sono sempre quelle del campo verticale (x 10–110, y 11.5–228.5);
 * miniatura e dettaglio lo ruotano in orizzontale, l'editor lo mostra verticale.
 */
export type CourtVariant = 'thumb' | 'big' | 'edit';

const VIEWBOX: Record<CourtVariant, string> = {
  thumb: '0 0 240 120',
  big: '-20 -10 280 140',
  edit: '-10 -20 140 280',
};

// Accorcia il segmento di a all'inizio e di b alla fine (per non coprire i giocatori).
function cut(x1: number, y1: number, x2: number, y2: number, a: number, b: number) {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  return {
    sx: x1 + ux * a,
    sy: y1 + uy * a,
    ex: x2 - ux * b,
    ey: y2 - uy * b,
    ux,
    uy,
  };
}

function Arrow({
  seg,
  a,
  b,
  color,
  width,
  dash,
  head,
}: {
  seg: number[];
  a: number;
  b: number;
  color: string;
  width: number;
  dash?: string;
  head: number;
}) {
  const [x1, y1, x2, y2] = seg;
  const c = cut(x1, y1, x2, y2, a, b);
  // la punta finisce in (ex,ey); la linea si ferma alla base della punta
  const bx = c.ex - c.ux * head;
  const by = c.ey - c.uy * head;
  const px = -c.uy * head * 0.55;
  const py = c.ux * head * 0.55;
  const f = (n: number) => n.toFixed(1);
  return (
    <G>
      <Path
        d={`M${f(c.sx)} ${f(c.sy)}L${f(bx)} ${f(by)}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeDasharray={dash}
        strokeLinecap="round"
      />
      <Polygon points={`${f(c.ex)},${f(c.ey)} ${f(bx + px)},${f(by + py)} ${f(bx - px)},${f(by - py)}`} fill={color} />
    </G>
  );
}

function CourtBase({ scheme, variant }: { scheme?: Scheme; variant: CourtVariant }) {
  const theme = useTheme();
  const pal = theme.dark ? COURT.dark : COURT.light;
  const s = scheme ?? {};
  const t = variant === 'thumb';
  const v = variant === 'edit';
  const w = t ? 2.6 : 1;
  const r = t ? 6 : 4.4;
  const sw = t ? 1.6 : 1.1;
  const head = t ? 6 : 3.6;

  return (
    <Svg viewBox={VIEWBOX[variant]} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      {v ? (
        <Rect x={-10} y={-20} width={140} height={280} fill={pal.outer} />
      ) : (
        <Rect x={-20} y={-10} width={280} height={140} fill={pal.outer} />
      )}
      <G transform={v ? undefined : 'matrix(0 1 -1 0 240 0)'}>
        <Rect x={10} y={11.5} width={100} height={217} fill={pal.clay} />
        <G fill="none" stroke="#fff" strokeWidth={w}>
          <Rect x={10} y={11.5} width={100} height={217} />
          <Path d="M22.5 11.5V228.5M97.5 11.5V228.5M22.5 61.7H97.5M22.5 178.3H97.5M60 61.7V178.3M60 11.5v3M60 228.5v-3" />
        </G>
        <Path d="M1.7 120H118.3" stroke={COURT.ink} strokeWidth={t ? 3 : 1.8} />
        {(s.z ?? []).map(([x, y, a, b], i) => (
          <Rect
            key={`z${i}`}
            x={x}
            y={y}
            width={a}
            height={b}
            rx={1.5}
            fill="rgba(255,255,255,0.26)"
            stroke="#fff"
            strokeWidth={w * 0.8}
            strokeDasharray={t ? undefined : '2.5 2'}
          />
        ))}
        {(s.m ?? []).map((seg, i) => (
          <Arrow key={`m${i}`} seg={seg} a={r + 1} b={r + 2} color={COURT.ink} width={t ? 2.6 : 1.3} head={head} />
        ))}
        {(s.b ?? []).map((seg, i) => (
          <Arrow
            key={`b${i}`}
            seg={seg}
            a={r}
            b={r + 1.5}
            color={COURT.ball}
            width={t ? 3 : 1.7}
            dash={t ? undefined : '3.5 2.4'}
            head={head}
          />
        ))}
        {(s.k ?? []).map(([x, y], i) => (
          <Circle key={`k${i}`} cx={x} cy={y} r={t ? 4.5 : 2.6} fill={COURT.cone} stroke="#fff" strokeWidth={t ? 1.2 : 0.7} />
        ))}
        {(s.c ?? []).map(([x, y], i) => (
          <Circle key={`c${i}`} cx={x} cy={y} r={r} fill={COURT.ink} stroke="#fff" strokeWidth={sw} />
        ))}
        {(s.p ?? []).map(([x, y], i) => (
          <Circle key={`p${i}`} cx={x} cy={y} r={r} fill="#fff" stroke={COURT.ink} strokeWidth={sw} />
        ))}
      </G>
    </Svg>
  );
}

export const Court = memo(CourtBase);
