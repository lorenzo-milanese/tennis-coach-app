import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DrillRow } from '@/components/DrillRow';
import { DrillSections, filterDrills } from '@/components/DrillSections';
import { StrokeChips } from '@/components/StrokeChips';
import { GlassButton, NavBar, SearchField, T } from '@/components/ui';
import { playersLabel } from '@/lib/constants';
import { useData, useToast } from '@/lib/store';
import { usePalette } from '@/lib/theme';

/** Adds drills to a session: search, stroke filter, ordered multiple selection. */
export default function PickDrills() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, session, addToSession } = useData();
  const toast = useToast();
  const p = usePalette();
  const [q, setQ] = useState('');
  const [stroke, setStroke] = useState('Tutti');
  const [picked, setPicked] = useState<string[]>([]);
  const s = session(id);
  const inSession = new Set(s?.items ?? []);
  const list = filterDrills(data.drills, stroke, q);

  const toggle = (did: string) => {
    setPicked((x) => (x.includes(did) ? x.filter((y) => y !== did) : [...x, did]));
    Haptics.selectionAsync().catch(() => {});
  };

  const confirm = () => {
    if (!s || !picked.length) return;
    addToSession(s.id, picked);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    toast(picked.length === 1 ? 'Esercizio aggiunto' : `${picked.length} esercizi aggiunti`);
    router.back();
  };

  return (
    <View style={{ flex: 1 }}>
      <NavBar
        left={<GlassButton icon="close" onPress={() => router.back()} accessibilityLabel="Annulla" />}
        title="Aggiungi esercizi"
        right={<GlassButton label={picked.length ? `Aggiungi (${picked.length})` : 'Aggiungi'} prominent disabled={!picked.length} onPress={confirm} />}
      />
      <DrillSections
        drills={list}
        extra={picked}
        header={
          <View style={{ paddingTop: 8 }}>
            {!!s && (
              <T size={13} color={p.secondary} style={{ marginHorizontal: 16, marginBottom: 8 }}>
                Tocca gli esercizi nell’ordine in cui vuoi farli: vanno in fondo a {s.name}.
              </T>
            )}
            <SearchField value={q} onChangeText={setQ} />
            <StrokeChips value={stroke} onChange={setStroke} />
          </View>
        }
        renderItem={(d, first) => {
          const k = picked.indexOf(d.id);
          const on = k >= 0;
          return (
            <DrillRow
              drill={d}
              first={first}
              subtitle={inSession.has(d.id) ? 'Già nella sessione' : `${d.level}, ${playersLabel(d.players)}`}
              onPress={() => toggle(d.id)}
              right={
                <View
                  style={[styles.check, { borderColor: on ? p.tint : p.tertiary }, on && { backgroundColor: p.tint }]}
                  accessibilityLabel={on ? `Scelto, numero ${k + 1}` : 'Non scelto'}
                >
                  {on && (
                    <T size={13} weight="bold" color={p.onTint} style={{ lineHeight: 16 }}>
                      {k + 1}
                    </T>
                  )}
                </View>
              }
            />
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
