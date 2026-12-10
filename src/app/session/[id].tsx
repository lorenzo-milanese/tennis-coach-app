import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { Appbar, Button, Dialog, Divider, FAB, IconButton, Menu, Portal, Text, useTheme } from 'react-native-paper';

import { DrillRow } from '@/components/DrillRow';
import { SessionDialog } from '@/components/SessionDialog';
import { useData, useToast } from '@/lib/store';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, drill, removeFromSession, moveInSession, updateSession, deleteSession } = useData();
  const toast = useToast();
  const theme = useTheme();
  const [edit, setEdit] = useState(false);
  const [menu, setMenu] = useState(false);
  const [rename, setRename] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const s = session(id);

  if (!s)
    return (
      <View style={{ flex: 1 }}>
        <Appbar.Header>
          <Appbar.BackAction onPress={() => router.back()} />
          <Appbar.Content title="Sessione" />
        </Appbar.Header>
      </View>
    );

  const rows = s.items.map((did, index) => ({ did, index, d: drill(did) })).filter((r) => r.d);
  const n = rows.length;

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
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title={s.name} />
        {n > 0 && (
          <Appbar.Action
            icon={edit ? 'check' : 'swap-vertical'}
            onPress={() => setEdit((e) => !e)}
            accessibilityLabel={edit ? 'Fine' : 'Riordina'}
          />
        )}
        <Menu visible={menu} onDismiss={() => setMenu(false)} anchor={<Appbar.Action icon="dots-vertical" onPress={() => setMenu(true)} />}>
          <Menu.Item
            leadingIcon="pencil-outline"
            title="Rinomina"
            onPress={() => {
              setMenu(false);
              setRename(true);
            }}
          />
          <Menu.Item leadingIcon="content-copy" title="Copia elenco" onPress={copy} disabled={!n} />
          <Menu.Item
            leadingIcon="delete-outline"
            title="Elimina sessione"
            onPress={() => {
              setMenu(false);
              setConfirm(true);
            }}
          />
        </Menu>
      </Appbar.Header>

      <FlatList
        data={rows}
        keyExtractor={(r) => `${r.index}-${r.did}`}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
            {!!s.note && (
              <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
                {s.note}
              </Text>
            )}
            <Text variant="labelLarge" style={{ color: theme.colors.primary, marginTop: 4 }}>
              {n} {n === 1 ? 'esercizio' : 'esercizi'}
              {edit ? ' · usa le frecce per cambiare l’ordine' : ''}
            </Text>
          </View>
        }
        renderItem={({ item: r, index: pos }) =>
          edit ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 4 }}>
              <IconButton
                icon="minus-circle"
                iconColor={theme.colors.error}
                onPress={() => {
                  removeFromSession(s.id, r.index);
                  Haptics.selectionAsync().catch(() => {});
                }}
                accessibilityLabel={`Rimuovi ${r.d!.name}`}
              />
              <Text variant="bodyLarge" style={{ flex: 1 }} numberOfLines={2}>
                {pos + 1}. {r.d!.name}
              </Text>
              <IconButton icon="arrow-up" disabled={pos === 0} onPress={() => moveInSession(s.id, r.index, -1)} accessibilityLabel="Sposta su" />
              <IconButton icon="arrow-down" disabled={pos === n - 1} onPress={() => moveInSession(s.id, r.index, 1)} accessibilityLabel="Sposta giù" />
            </View>
          ) : (
            <DrillRow drill={r.d!} subtitle={`${pos + 1} · ${r.d!.stroke}`} onPress={() => router.push(`/drill/${r.did}`)} />
          )
        }
        ItemSeparatorComponent={() => <Divider style={{ marginLeft: edit ? 56 : 104 }} />}
        ListEmptyComponent={
          <View style={{ padding: 32, alignItems: 'center', gap: 16 }}>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
              Nessun esercizio in questa sessione.
            </Text>
            <Button mode="contained-tonal" icon="plus" onPress={() => router.push({ pathname: '/session/pick', params: { id: s.id } })}>
              Aggiungi il primo esercizio
            </Button>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      {!edit && n > 0 && (
        <FAB
          icon="plus"
          label="Aggiungi esercizi"
          style={{ position: 'absolute', right: 16, bottom: 16 }}
          onPress={() => router.push({ pathname: '/session/pick', params: { id: s.id } })}
        />
      )}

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
      <Portal>
        <Dialog visible={confirm} onDismiss={() => setConfirm(false)}>
          <Dialog.Title>Eliminare la sessione?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">Gli esercizi restano nell’archivio.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirm(false)}>Annulla</Button>
            <Button
              textColor={theme.colors.error}
              onPress={() => {
                setConfirm(false);
                router.back();
                deleteSession(s.id);
                toast('Sessione eliminata');
              }}
            >
              Elimina
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
