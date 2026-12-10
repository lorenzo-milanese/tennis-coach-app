import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { Appbar, Avatar, Divider, FAB, List, Text, useTheme } from 'react-native-paper';

import { useData } from '@/lib/store';
import { SessionDialog } from './SessionDialog';

export function SessionsTab() {
  const { data, createSession } = useData();
  const theme = useTheme();
  const [creating, setCreating] = useState(false);

  return (
    <View style={{ flex: 1 }}>
      <Appbar.Header>
        <Appbar.Content title="Sessioni" />
      </Appbar.Header>
      <FlatList
        data={data.sessions}
        keyExtractor={(s) => s.id}
        renderItem={({ item: s }) => {
          const n = s.items.length;
          return (
            <List.Item
              title={s.name}
              description={[s.note, `${n} ${n === 1 ? 'esercizio' : 'esercizi'}`].filter(Boolean).join('\n')}
              descriptionNumberOfLines={2}
              left={() => (
                <Avatar.Text
                  size={44}
                  label={String(n)}
                  style={{ backgroundColor: theme.colors.primaryContainer, marginLeft: 16 }}
                  color={theme.colors.onPrimaryContainer}
                />
              )}
              right={(p) => <List.Icon {...p} icon="chevron-right" />}
              onPress={() => router.push(`/session/${s.id}`)}
            />
          );
        }}
        ItemSeparatorComponent={() => <Divider style={{ marginLeft: 76 }} />}
        ListEmptyComponent={
          <Text variant="bodyLarge" style={{ padding: 48, textAlign: 'center', color: theme.colors.onSurfaceVariant }}>
            Nessuna sessione. Creane una con il pulsante in basso.
          </Text>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />
      <FAB icon="plus" label="Nuova sessione" style={{ position: 'absolute', right: 16, bottom: 16 }} onPress={() => setCreating(true)} />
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
