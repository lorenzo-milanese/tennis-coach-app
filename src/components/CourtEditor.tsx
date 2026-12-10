import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { COURT, usePalette } from '@/lib/theme';
import type { Point, Scheme } from '@/lib/types';
import { Court } from './Court';
import { GlassButton, NavBar, NavButton, T } from './ui';

type Tool = 'p' | 'c' | 'k' | 'b' | 'm' | 'z';

const HINT: Record<Tool, string> = {
  p: 'Tocca il campo per mettere un allievo.',
  c: 'Tocca il campo per mettere il maestro.',
  k: 'Tocca il campo per mettere un cono.',
  b: 'Trascina per disegnare la traiettoria della palla.',
  m: 'Trascina per disegnare uno spostamento.',
  z: 'Trascina per disegnare una zona bersaglio.',
};

const TOOLS: { key: Tool; label: string }[] = [
  { key: 'p', label: 'Allievo' },
  { key: 'c', label: 'Maestro' },
  { key: 'k', label: 'Cono' },
  { key: 'b', label: 'Palla' },
  { key: 'm', label: 'Corsa' },
  { key: 'z', label: 'Zona' },
];

// Vertical court: viewBox -10 -20 140 280 (1:2 ratio)
const VB = { x: -10, y: -20, w: 140, h: 280 };

const clone = (s: Scheme): Scheme => JSON.parse(JSON.stringify(s));

function put(s: Scheme, t: Tool, a: Point, b: Point) {
  if (t === 'p' || t === 'c' || t === 'k') (s[t] = s[t] ?? []).push(b);
  else if (t === 'z')
    (s.z = s.z ?? []).push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]);
  else (s[t] = s[t] ?? []).push([a[0], a[1], b[0], b[1]]);
}

function ToolIcon({ t, color }: { t: Tool; color: string }) {
  return (
    <Svg width={24} height={16} viewBox="0 0 24 16">
      {t === 'p' && <Circle cx={12} cy={8} r={5.5} fill="none" stroke={color} strokeWidth={1.8} />}
      {t === 'c' && <Circle cx={12} cy={8} r={5.5} fill={color} />}
      {t === 'k' && <Circle cx={12} cy={8} r={4} fill={COURT.cone} />}
      {(t === 'b' || t === 'm') && (
        <>
          <Path d="M2 8H18" stroke={color} strokeWidth={2} strokeDasharray={t === 'b' ? '3.5 2.5' : undefined} />
          <Path d="M17 4l5 4-5 4z" fill={color} />
        </>
      )}
      {t === 'z' && (
        <Rect x={3} y={2} width={18} height={12} rx={2} fill="none" stroke={color} strokeWidth={1.8} strokeDasharray="3 2" />
      )}
    </Svg>
  );
}

export function CourtEditor({
  visible,
  initial,
  onDone,
  onCancel,
}: {
  visible: boolean;
  initial: Scheme;
  onDone: (s: Scheme) => void;
  onCancel: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      {visible && <EditorBody initial={initial} onDone={onDone} onCancel={onCancel} />}
    </Modal>
  );
}

function EditorBody({ initial, onDone, onCancel }: { initial: Scheme; onDone: (s: Scheme) => void; onCancel: () => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [scheme, setScheme] = useState<Scheme>(() => clone(initial));
  const [preview, setPreview] = useState<Scheme | null>(null);
  const [hist, setHist] = useState<Scheme[]>([]);
  const [tool, setTool] = useState<Tool>('p');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const drag = useRef<{ a: Point; b: Point } | null>(null);

  const toCourt = (x: number, y: number): Point => {
    const cx = VB.x + (x / (size.w || 1)) * VB.w;
    const cy = VB.y + (y / (size.h || 1)) * VB.h;
    const r = (n: number) => Math.round(n * 10) / 10;
    return [r(Math.max(-10, Math.min(130, cx))), r(Math.max(-20, Math.min(260, cy)))];
  };

  const onGrant = (e: GestureResponderEvent) => {
    const a = toCourt(e.nativeEvent.locationX, e.nativeEvent.locationY);
    drag.current = { a, b: a };
  };

  const onMove = (e: GestureResponderEvent) => {
    if (!drag.current) return;
    drag.current.b = toCourt(e.nativeEvent.locationX, e.nativeEvent.locationY);
    if (tool === 'b' || tool === 'm' || tool === 'z') {
      const s = clone(scheme);
      put(s, tool, drag.current.a, drag.current.b);
      setPreview(s);
    }
  };

  const onRelease = () => {
    const d = drag.current;
    drag.current = null;
    setPreview(null);
    if (!d) return;
    const point = tool === 'p' || tool === 'c' || tool === 'k';
    if (point || Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) > 6) {
      const s = clone(scheme);
      put(s, tool, d.a, d.b);
      setHist((h) => [...h, scheme]);
      setScheme(s);
      Haptics.selectionAsync().catch(() => {});
    }
  };

  const onTerminate = () => {
    drag.current = null;
    setPreview(null);
  };

  const onBox = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
    const w = Math.min(width, height / 2);
    setSize({ w, h: w * 2 });
  };

  const empty = !Object.keys(scheme).length;

  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingBottom: insets.bottom }}>
      <NavBar
        left={<GlassButton icon="close" onPress={onCancel} accessibilityLabel="Annulla" />}
        title="Schema"
        right={<GlassButton icon="checkmark" prominent onPress={() => onDone(scheme)} accessibilityLabel="Fine" />}
      />

      <View style={styles.box} onLayout={onBox}>
        {size.w > 0 && (
          <View
            style={{
              width: size.w,
              height: size.h,
              borderRadius: 24,
              overflow: 'hidden',
              marginTop: Math.max(0, (box.h - size.h) / 2),
            }}
          >
            <Court scheme={preview ?? scheme} variant="edit" />
            {/* transparent layer that receives touches: locationX/Y are relative to it */}
            <View
              style={StyleSheet.absoluteFill}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={onGrant}
              onResponderMove={onMove}
              onResponderRelease={onRelease}
              onResponderTerminate={onTerminate}
            />
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <NavButton
          icon="arrow-undo"
          disabled={!hist.length}
          onPress={() => {
            setScheme(hist[hist.length - 1]);
            setHist((h) => h.slice(0, -1));
          }}
          accessibilityLabel="Annulla l'ultimo segno"
        />
        <T size={13} color={p.secondary} style={{ flex: 1, textAlign: 'center' }}>
          {HINT[tool]}
        </T>
        <NavButton
          label="Svuota"
          disabled={empty}
          onPress={() => {
            setHist((h) => [...h, scheme]);
            setScheme({});
          }}
        />
      </View>

      <View style={[styles.tools, { backgroundColor: p.track }]}>
        {TOOLS.map(({ key, label }) => {
          const on = key === tool;
          const color = on ? p.tint : p.text;
          return (
            <Pressable
              key={key}
              onPress={() => setTool(key)}
              style={[styles.tool, on && [styles.toolOn, { backgroundColor: p.thumb }]]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <ToolIcon t={key} color={color} />
              <T size={12} weight={on ? 'semibold' : 'medium'} color={color}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', marginHorizontal: 16, marginTop: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  tools: { flexDirection: 'row', margin: 16, marginTop: 4, borderRadius: 26, padding: 4, gap: 2 },
  tool: { flex: 1, borderRadius: 22, paddingVertical: 7, alignItems: 'center', gap: 3 },
  toolOn: { elevation: 2, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
});

