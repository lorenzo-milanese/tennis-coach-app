import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Appbar, Button, Searchbar, Text, useTheme } from 'react-native-paper';

import { DrillRow } from '@/components/DrillRow';
import { DrillSections, filterDrills } from '@/components/DrillSections';
import { StrokeChips } from '@/components/StrokeChips';
import { playersLabel } from '@/lib/constants';
import { useData, useToast } from '@/lib/store';

/** Aggiunge esercizi a una sessione: ricerca, filtro per colpo, selezione multipla in ordine. */
export default function PickDrills() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, session, addToSession } = useData();
  const toast = useToast();
  const theme = useTheme();
  const [q, setQ] = useState('');
  const [stroke, setStroke] = useState('Tutti');
  const [picked, setPicked] = useState<string[]>([]);
  const s = session(id);
  const inSession = new Set(s?.items ?? []);
  const list = filterDrills(data.drills, stroke, q);

  const toggle = (did: string) => {
    setPicked((p) => (p.includes(did) ? p.filter((x) => x !== did) : [...p, did]));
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
      <Appbar.Header>
        <Appbar.Action icon="close" onPress={() => router.back()} accessibilityLabel="Annulla" />
        <Appbar.Content title={s ? `Aggiungi a ${s.name}` : 'Aggiungi esercizi'} />
        <Button mode="contained" disabled={!picked.length} onPress={confirm} style={{ marginRight: 12 }}>
          {picked.length ? `Aggiungi (${picked.length})` : 'Aggiungi'}
        </Button>
      </Appbar.Header>
      <Searchbar placeholder="Cerca" value={q} onChangeText={setQ} style={{ marginHorizontal: 16, marginBottom: 4 }} />
      <View>
        <StrokeChips value={stroke} onChange={setStroke} />
      </View>
      <DrillSections
        drills={list}
        extra={picked}
        bottomPad={32}
        renderItem={(d) => {
          const k = picked.indexOf(d.id);
          const on = k >= 0;
          return (
            <DrillRow
              drill={d}
              subtitle={inSession.has(d.id) ? 'Già nella sessione' : `${d.level}, ${playersLabel(d.players)}`}
              onPress={() => toggle(d.id)}
              right={
                <View
                  style={[
                    styles.check,
                    { borderColor: on ? theme.colors.primary : theme.colors.outline },
                    on && { backgroundColor: theme.colors.primary },
                  ]}
                  accessibilityLabel={on ? `Scelto, numero ${k + 1}` : 'Non scelto'}
                >
                  {on && (
                    <Text variant="labelMedium" style={{ color: theme.colors.onPrimary, fontWeight: '700' }}>
                      {k + 1}
                    </Text>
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
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
