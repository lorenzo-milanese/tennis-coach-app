import { useState } from 'react';
import { Button, Dialog, Portal, TextInput } from 'react-native-paper';

type Props = {
  visible: boolean;
  title: string;
  initialName?: string;
  initialNote?: string;
  confirm: string;
  onDismiss: () => void;
  onSave: (name: string, note: string) => void;
};

/** Creates or renames a session: a name and a free note (group, court, day…). */
export function SessionDialog(props: Props) {
  return (
    <Portal>
      <Dialog visible={props.visible} onDismiss={props.onDismiss}>
        {props.visible && <SessionForm {...props} />}
      </Dialog>
    </Portal>
  );
}

function SessionForm({ title, initialName = '', initialNote = '', confirm, onDismiss, onSave }: Props) {
  const [name, setName] = useState(initialName);
  const [note, setNote] = useState(initialNote);
  return (
    <>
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
    </>
  );
}
