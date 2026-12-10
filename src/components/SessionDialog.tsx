import { useState } from 'react';

import { Alert, AlertField } from './ui';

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
  // remount the form every time it opens, so it starts from the initial values
  return props.visible ? <SessionForm {...props} /> : null;
}

function SessionForm({ title, initialName = '', initialNote = '', confirm, onDismiss, onSave }: Props) {
  const [name, setName] = useState(initialName);
  const [note, setNote] = useState(initialNote);
  return (
    <Alert
      visible
      title={title}
      message="Dai un nome alla sessione e, se vuoi, una nota."
      onDismiss={onDismiss}
      actions={[
        { label: 'Annulla', onPress: onDismiss },
        { label: confirm, bold: true, disabled: !name.trim(), onPress: () => onSave(name.trim(), note.trim()) },
      ]}
    >
      <AlertField placeholder="Nome, es. Gruppo intermedi" value={name} onChangeText={setName} autoFocus />
      <AlertField placeholder="Nota, es. Martedì, campo 2" value={note} onChangeText={setNote} />
    </Alert>
  );
}
