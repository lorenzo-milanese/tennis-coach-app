import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { DrillRow } from '@/components/DrillRow';
import { SessionDialog } from '@/components/SessionDialog';
import { ActionSheet, Alert, BackButton, BottomBar, FilledButton, LargeTitle, NavBar, NavButton, T } from '@/components/ui';
import { useData, useToast } from '@/lib/store';
import { usePalette } from '@/lib/theme';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, drill, removeFromSession, moveInSession, updateSession, deleteSession } = useData();
  const toast = useToast();
  const p = usePalette();
  const [edit, setEdit] = useState(false);
  const [menu, setMenu] = useState(false);
  const [rename, setRename] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const s = session(id);

  if (!s)
    return (
      <View style={{ flex: 1 }}>
        <NavBar left={<BackButton label="Sessioni" onPress={() => router.back()} />} />
      </View>
    );

  const rows = s.items.map((did, index) => ({ did, index, d: drill(did) })).filter((r) => r.d);
  const n = rows.length;
  const pick = () => router.push({ pathname: '/session/pick', params: { id: s.id } });

  const copy = async () => {
    setMenu(false);
    const text = [s.name, s.note, '', ...rows.map((r, i) => `${i + 1}. ${r.d!.name} (${r.d!.stroke})`)]
      .filter((x, i) => i !== 1 || x)
      .join('\n');
    await Clipboard.setStringAsync(text);
    toast('Elenco copiato');
  };

  return (
    <View style={{ flex: 1 }}>
      <NavBar
        left={<BackButton label="Sessioni" onPress={() => router.back()} />}
        right={
          <>
            {n > 0 && <NavButton label={edit ? 'Fine' : 'Modifica'} bold={edit} onPress={() => setEdit((e) => !e)} />}
            {!edit && <NavButton icon="ellipsis-horizontal-circle-outline" onPress={() => setMenu(true)} accessibilityLabel="Altre opzioni" />}
          </>
        }
      />

      <FlatList
        data={rows}
        keyExtractor={(r) => `${r.index}-${r.did}`}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <LargeTitle sub={[s.note, `${n} ${n === 1 ? 'esercizio' : 'esercizi'}`].filter(Boolean).join(' · ')}>{s.name}</LargeTitle>
            {edit && (
              <T size={13} color={p.secondary} style={{ marginHorizontal: 16 }}>
                Usa le frecce per cambiare l’ordine.
              </T>
            )}
          </View>
        }
        renderItem={({ item: r, index: pos }) => (
          <View
            style={{
              marginHorizontal: 16,
              overflow: 'hidden',
              borderTopLeftRadius: pos === 0 ? 12 : 0,
              borderTopRightRadius: pos === 0 ? 12 : 0,
              borderBottomLeftRadius: pos === n - 1 ? 12 : 0,
              borderBottomRightRadius: pos === n - 1 ? 12 : 0,
            }}
          >
            <DrillRow
              drill={r.d!}
              first={pos === 0}
              subtitle={r.d!.stroke}
              onPress={edit ? undefined : () => router.push(`/drill/${r.did}`)}
              left={
                edit ? (
                  <Pressable
                    onPress={() => {
                      removeFromSession(s.id, r.index);
                      Haptics.selectionAsync().catch(() => {});
                    }}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Rimuovi ${r.d!.name}`}
                  >
                    <Ionicons name="remove-circle" size={24} color={p.destructive} />
                  </Pressable>
                ) : (
                  <T weight="semibold" color={p.tint} style={styles.num}>
                    {pos + 1}
                  </T>
                )
              }
              right={
                edit ? (
                  <View style={{ flexDirection: 'row' }}>
                    <NavButton icon="chevron-up" disabled={pos === 0} onPress={() => moveInSession(s.id, r.index, -1)} accessibilityLabel="Sposta su" />
                    <NavButton icon="chevron-down" disabled={pos === n - 1} onPress={() => moveInSession(s.id, r.index, 1)} accessibilityLabel="Sposta giù" />
                  </View>
                ) : undefined
              }
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={{ padding: 32, alignItems: 'center', gap: 16 }}>
            <T color={p.secondary} style={{ textAlign: 'center' }}>
              Nessun esercizio in questa sessione.
            </T>
            <FilledButton label="Aggiungi il primo esercizio" icon="add" onPress={pick} style={{ paddingHorizontal: 20 }} />
          </View>
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />

      {!edit && n > 0 && (
        <BottomBar style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: 2 }}>
          <NavButton icon="copy-outline" label="Copia elenco" onPress={copy} />
          <NavButton icon="add-circle-outline" label="Aggiungi esercizi" bold onPress={pick} />
        </BottomBar>
      )}

      <ActionSheet
        visible={menu}
        onCancel={() => setMenu(false)}
        actions={[
          {
            label: 'Rinomina',
            icon: 'pencil',
            onPress: () => {
              setMenu(false);
              setRename(true);
            },
          },
          ...(n ? [{ label: 'Copia elenco', icon: 'copy-outline' as const, onPress: copy }] : []),
          {
            label: 'Elimina sessione',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => {
              setMenu(false);
              setConfirm(true);
            },
          },
        ]}
      />

      <SessionDialog
        visible={rename}
        title="Rinomina sessione"
        initialName={s.name}
        initialNote={s.note}
        confirm="Salva"
        onDismiss={() => setRename(false)}
        onSave={(name, note) => {
          updateSession(s.id, { name, note });
          setRename(false);
        }}
      />
      <Alert
        visible={confirm}
        title="Eliminare la sessione?"
        message="Gli esercizi restano nell’archivio."
        onDismiss={() => setConfirm(false)}
        actions={[
          { label: 'Annulla', onPress: () => setConfirm(false) },
          {
            label: 'Elimina',
            destructive: true,
            bold: true,
            onPress: () => {
              setConfirm(false);
              router.back();
              deleteSession(s.id);
              toast('Sessione eliminata');
            },
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  num: { width: 22, textAlign: 'center' },
});
