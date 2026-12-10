import * as Haptics from 'expo-haptics';
import { useState } from 'react';

import { useData, useToast } from '@/lib/store';
import { SessionDialog } from './SessionDialog';
import { ActionSheet } from './ui';

/** "Add to a session" from a drill's detail screen. */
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
      <ActionSheet
        visible={visible && !creating}
        title="Aggiungi a una sessione"
        onCancel={onDismiss}
        actions={[
          ...data.sessions.map((s) => ({
            label: s.name,
            note: s.items.includes(drillId) ? 'Già presente' : s.note || undefined,
            onPress: () => add(s.id, s.name),
          })),
          { label: 'Nuova sessione…', icon: 'add-circle-outline' as const, onPress: () => setCreating(true) },
        ]}
      />
      <SessionDialog
        visible={visible && creating}
        title="Nuova sessione"
        confirm="Crea"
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
