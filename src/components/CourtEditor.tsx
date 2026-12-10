import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Appbar, Button, IconButton, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { COURT } from '@/lib/theme';
import type { Point, Scheme } from '@/lib/types';
import { Court } from './Court';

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

// Campo verticale: viewBox -10 -20 140 280 (rapporto 1:2)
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
  const theme = useTheme();
  const [scheme, setScheme] = useState<Scheme>({});
  const [preview, setPreview] = useState<Scheme | null>(null);
  const [hist, setHist] = useState<Scheme[]>([]);
  const [tool, setTool] = useState<Tool>('p');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (visible) {
      setScheme(clone(initial));
      setHist([]);
      setPreview(null);
    }
  }, [visible, initial]);

  // valori correnti letti dal PanResponder (creato una volta sola)
  const live = useRef({ tool, scheme, size });
  live.current = { tool, scheme, size };
  const drag = useRef<{ a: Point; b: Point } | null>(null);

  const toCourt = (x: number, y: number): Point => {
    const { w, h } = live.current.size;
    const cx = VB.x + (x / (w || 1)) * VB.w;
    const cy = VB.y + (y / (h || 1)) * VB.h;
    const r = (n: number) => Math.round(n * 10) / 10;
    return [r(Math.max(-10, Math.min(130, cx))), r(Math.max(-20, Math.min(260, cy)))];
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e) => {
          const a = toCourt(e.nativeEvent.locationX, e.nativeEvent.locationY);
          drag.current = { a, b: a };
        },
        onPanResponderMove: (e) => {
          if (!drag.current) return;
          drag.current.b = toCourt(e.nativeEvent.locationX, e.nativeEvent.locationY);
          const t = live.current.tool;
          if (t === 'b' || t === 'm' || t === 'z') {
            const s = clone(live.current.scheme);
            put(s, t, drag.current.a, drag.current.b);
            setPreview(s);
          }
        },
        onPanResponderRelease: () => {
          const d = drag.current;
          drag.current = null;
          setPreview(null);
          if (!d) return;
          const t = live.current.tool;
          const point = t === 'p' || t === 'c' || t === 'k';
          if (point || Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]) > 6) {
            const prev = live.current.scheme;
            const s = clone(prev);
            put(s, t, d.a, d.b);
            setHist((h) => [...h, prev]);
            setScheme(s);
            Haptics.selectionAsync().catch(() => {});
          }
        },
        onPanResponderTerminate: () => {
          drag.current = null;
          setPreview(null);
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const onBox = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ w: width, h: height });
    const w = Math.min(width, height / 2);
    setSize({ w, h: w * 2 });
  };

  const empty = !Object.keys(scheme).length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <Appbar.Header statusBarHeight={0}>
          <Appbar.Action icon="close" onPress={onCancel} accessibilityLabel="Annulla" />
          <Appbar.Content title="Schema" />
          <Button mode="text" onPress={() => onDone(scheme)} style={{ marginRight: 8 }}>
            Fine
          </Button>
        </Appbar.Header>

        <View style={styles.box} onLayout={onBox}>
          {size.w > 0 && (
            <View
              style={{
                width: size.w,
                height: size.h,
                borderRadius: 16,
                overflow: 'hidden',
                marginTop: Math.max(0, (box.h - size.h) / 2),
              }}
            >
              <Court scheme={preview ?? scheme} variant="edit" />
              {/* superficie trasparente che riceve i tocchi: locationX/Y sono relativi a lei */}
              <View style={StyleSheet.absoluteFill} {...pan.panHandlers} />
            </View>
          )}
        </View>

        <View style={styles.actions}>
          <IconButton
            icon="undo"
            disabled={!hist.length}
            onPress={() => {
              setScheme(hist[hist.length - 1]);
              setHist((h) => h.slice(0, -1));
            }}
            accessibilityLabel="Annulla l'ultimo segno"
          />
          <Text variant="bodySmall" style={{ flex: 1, textAlign: 'center', color: theme.colors.onSurfaceVariant }}>
            {HINT[tool]}
          </Text>
          <Button
            disabled={empty}
            onPress={() => {
              setHist((h) => [...h, scheme]);
              setScheme({});
            }}
          >
            Svuota
          </Button>
        </View>

        <View style={[styles.tools, { backgroundColor: theme.colors.surfaceVariant }]}>
          {TOOLS.map(({ key, label }) => {
            const on = key === tool;
            const color = on ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant;
            return (
              <TouchableRipple
                key={key}
                onPress={() => setTool(key)}
                borderless
                style={[styles.tool, on && { backgroundColor: theme.colors.secondaryContainer }]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <View style={{ alignItems: 'center', gap: 4 }}>
                  <ToolIcon t={key} color={color} />
                  <Text variant="labelMedium" style={{ color }}>
                    {label}
                  </Text>
                </View>
              </TouchableRipple>
            );
          })}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', marginHorizontal: 16, marginTop: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  tools: { flexDirection: 'row', margin: 16, marginTop: 4, borderRadius: 16, padding: 4, gap: 4 },
  tool: { flex: 1, borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
});

