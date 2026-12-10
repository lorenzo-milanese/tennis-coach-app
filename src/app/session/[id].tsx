import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DrillRow } from '@/components/DrillRow';
import { SessionDialog } from '@/components/SessionDialog';
import {
  ActionSheet,
  Alert,
  BackButton,
  FilledButton,
  FloatingNavBar,
  GlassButton,
  GlassScreen,
  LargeTitle,
  NavBar,
  NavButton,
  T,
  useNavBarHeight,
} from '@/components/ui';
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
  const insets = useSafeAreaInsets();
  const top = useNavBarHeight();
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
    <GlassScreen
      overlay={
        <>
          <FloatingNavBar
            left={<BackButton label="Sessioni" onPress={() => router.back()} />}
            right={
              <>
                {n > 0 && <GlassButton label={edit ? 'Fine' : 'Modifica'} prominent={edit} onPress={() => setEdit((e) => !e)} />}
                {!edit && <GlassButton icon="ellipsis-horizontal" onPress={() => setMenu(true)} accessibilityLabel="Altre opzioni" />}
              </>
            }
          />
          {!edit && n > 0 && (
            <View style={[styles.bottom, { bottom: Math.max(insets.bottom, 10) + 8 }]} pointerEvents="box-none">
              <View style={{ flex: 1 }}>
                <GlassButton icon="copy-outline" label="Copia elenco" size={54} onPress={copy} />
              </View>
              <View style={{ flex: 1 }}>
                <GlassButton icon="add" label="Aggiungi" prominent size={54} onPress={pick} />
              </View>
            </View>
          )}
        </>
      }
    >
      <FlatList
        style={{ backgroundColor: p.bg }}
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
              borderTopLeftRadius: pos === 0 ? 22 : 0,
              borderTopRightRadius: pos === 0 ? 22 : 0,
              borderBottomLeftRadius: pos === n - 1 ? 22 : 0,
              borderBottomRightRadius: pos === n - 1 ? 22 : 0,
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
                  <View style={[styles.num, { backgroundColor: p.tintSoft }]}>
                    <T size={14} weight="bold" color={p.tint} style={{ lineHeight: 18 }}>
                      {pos + 1}
                    </T>
                  </View>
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
        contentContainerStyle={{ paddingTop: top, paddingBottom: insets.bottom + 110 }}
      />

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
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  num: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 10 },
});
