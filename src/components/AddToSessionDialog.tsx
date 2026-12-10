import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { Button, Dialog, List, Portal } from 'react-native-paper';

import { useData, useToast } from '@/lib/store';
import { SessionDialog } from './SessionDialog';

/** "Aggiungi a una sessione" dal dettaglio di un esercizio. */
export function AddToSessionDialog({ drillId, visible, onDismiss }: { drillId: string; visible: boolean; onDismiss: () => void }) {
  const { data, addToSession, createSession } = useData();
  const toast = useToast();
  const [creating, setCreating] = useState(false);

  const add = (sid: string, name: string) => {
    addToSession(sid, [drillId]);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    toast(`Aggiunto a ${name}`);
    onDismiss();
  };

  return (
    <>
      <Portal>
        <Dialog visible={visible && !creating} onDismiss={onDismiss}>
          <Dialog.Title>Aggiungi a una sessione</Dialog.Title>
          <Dialog.ScrollArea style={{ paddingHorizontal: 0, maxHeight: 360 }}>
            <ScrollView>
              {data.sessions.map((s) => {
                const n = s.items.filter((x) => x === drillId).length;
                return (
                  <List.Item
                    key={s.id}
                    title={s.name}
                    description={[s.note, n ? 'già presente' : ''].filter(Boolean).join(' · ') || undefined}
                    left={(p) => <List.Icon {...p} icon="clipboard-list-outline" />}
                    onPress={() => add(s.id, s.name)}
                    style={{ paddingHorizontal: 12 }}
                  />
                );
              })}
              <List.Item
                title="Nuova sessione…"
                left={(p) => <List.Icon {...p} icon="plus" />}
                onPress={() => setCreating(true)}
                style={{ paddingHorizontal: 12 }}
              />
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={onDismiss}>Annulla</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      <SessionDialog
        visible={visible && creating}
        title="Nuova sessione"
        confirm="Crea e aggiungi"
        onDismiss={() => setCreating(false)}
        onSave={(name, note) => {
          const sid = createSession(name, note);
          setCreating(false);
          add(sid, name);
        }}
      />
    </>
  );
}
