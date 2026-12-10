import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { useData } from '@/lib/store';
import { usePalette } from '@/lib/theme';
import { SessionDialog } from './SessionDialog';
import { LargeTitle, NavBar, NavButton, T } from './ui';

export function SessionsTab() {
  const { data, createSession } = useData();
  const p = usePalette();
  const [creating, setCreating] = useState(false);
  const last = data.sessions.length - 1;

  return (
    <View style={{ flex: 1 }}>
      <NavBar right={<NavButton icon="add" onPress={() => setCreating(true)} accessibilityLabel="Nuova sessione" />} />
      <FlatList
        data={data.sessions}
        keyExtractor={(s) => s.id}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <LargeTitle>Sessioni</LargeTitle>
          </View>
        }
        renderItem={({ item: s, index }) => {
          const n = s.items.length;
          return (
            <View
              style={{
                marginHorizontal: 16,
                overflow: 'hidden',
                borderTopLeftRadius: index === 0 ? 12 : 0,
                borderTopRightRadius: index === 0 ? 12 : 0,
                borderBottomLeftRadius: index === last ? 12 : 0,
                borderBottomRightRadius: index === last ? 12 : 0,
              }}
            >
              <Pressable
                onPress={() => router.push(`/session/${s.id}`)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.pressed : p.card }]}
              >
                <View style={[styles.badge, { backgroundColor: p.tintSoft }]}>
                  <T size={17} weight="bold" color={p.tint}>
                    {n}
                  </T>
                </View>
                <View style={[styles.body, index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.separator }]}>
                  <View style={{ flex: 1, gap: 1 }}>
                    <T weight="medium" numberOfLines={1}>
                      {s.name}
                    </T>
                    <T size={14} color={p.secondary} numberOfLines={2}>
                      {[s.note, `${n} ${n === 1 ? 'esercizio' : 'esercizi'}`].filter(Boolean).join(' · ')}
                    </T>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={p.tertiary} />
                </View>
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          <T color={p.secondary} style={{ padding: 48, textAlign: 'center' }}>
            Nessuna sessione. Creane una con il + in alto.
          </T>
        }
        contentContainerStyle={{ paddingBottom: 32 }}
      />
      <SessionDialog
        visible={creating}
        title="Nuova sessione"
        confirm="Crea"
        onDismiss={() => setCreating(false)}
        onSave={(name, note) => {
          const id = createSession(name, note);
          setCreating(false);
          router.push(`/session/${id}`);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14 },
  badge: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64, paddingVertical: 10, paddingRight: 12 },
});
