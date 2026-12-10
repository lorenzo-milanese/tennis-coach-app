import { router } from 'expo-router';
import { FlatList, View } from 'react-native';
import { Appbar, Divider, Text, useTheme } from 'react-native-paper';

import { playersLabel } from '@/lib/constants';
import { useData } from '@/lib/store';
import { DrillRow } from './DrillRow';

export function FavoritesTab() {
  const { data } = useData();
  const theme = useTheme();
  const list = data.drills.filter((d) => data.favorites.includes(d.id));
  return (
    <View style={{ flex: 1 }}>
      <Appbar.Header>
        <Appbar.Content title="Preferiti" />
      </Appbar.Header>
      <FlatList
        data={list}
        keyExtractor={(d) => d.id}
        renderItem={({ item: d }) => (
          <DrillRow drill={d} subtitle={`${d.stroke} · ${d.level}, ${playersLabel(d.players)}`} onPress={() => router.push(`/drill/${d.id}`)} />
        )}
        ItemSeparatorComponent={() => <Divider style={{ marginLeft: 104 }} />}
        ListEmptyComponent={
          <Text variant="bodyLarge" style={{ padding: 48, textAlign: 'center', color: theme.colors.onSurfaceVariant }}>
            Nessun preferito. Apri un esercizio e tocca la stella.
          </Text>
        }
      />
    </View>
  );
}
