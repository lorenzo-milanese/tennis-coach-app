import { useEffect, useState } from 'react';
import { Button, Dialog, Portal, TextInput } from 'react-native-paper';

/** Crea o rinomina una sessione: nome e nota libera (gruppo, campo, giorno…). */
export function SessionDialog({
  visible,
  title,
  initialName = '',
  initialNote = '',
  confirm,
  onDismiss,
  onSave,
}: {
  visible: boolean;
  title: string;
  initialName?: string;
  initialNote?: string;
  confirm: string;
  onDismiss: () => void;
  onSave: (name: string, note: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [note, setNote] = useState(initialNote);
  useEffect(() => {
    if (visible) {
      setName(initialName);
      setNote(initialNote);
    }
  }, [visible, initialName, initialNote]);

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content style={{ gap: 12 }}>
          <TextInput mode="outlined" label="Nome" placeholder="Es. Gruppo intermedi" value={name} onChangeText={setName} autoFocus />
          <TextInput mode="outlined" label="Nota (facoltativa)" placeholder="Es. Martedì, 4 allievi, campo 2" value={note} onChangeText={setNote} />
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onDismiss}>Annulla</Button>
          <Button disabled={!name.trim()} onPress={() => onSave(name.trim(), note.trim())}>
            {confirm}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}
