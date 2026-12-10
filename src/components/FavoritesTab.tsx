import { router } from 'expo-router';
import { FlatList, View } from 'react-native';

import { playersLabel } from '@/lib/constants';
import { useData } from '@/lib/store';
import { usePalette } from '@/lib/theme';
import { DrillRow } from './DrillRow';
import { LargeTitle, NavBar, T, useTabBarSpace } from './ui';

export function FavoritesTab() {
  const { data } = useData();
  const p = usePalette();
  const list = data.drills.filter((d) => data.favorites.includes(d.id));
  const bottom = useTabBarSpace();
  return (
    <View style={{ flex: 1 }}>
      <NavBar />
      <FlatList
        data={list}
        keyExtractor={(d) => d.id}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <LargeTitle>Preferiti</LargeTitle>
          </View>
        }
        renderItem={({ item: d, index }) => (
          <View
            style={{
              marginHorizontal: 16,
              overflow: 'hidden',
              borderTopLeftRadius: index === 0 ? 22 : 0,
              borderTopRightRadius: index === 0 ? 22 : 0,
              borderBottomLeftRadius: index === list.length - 1 ? 22 : 0,
              borderBottomRightRadius: index === list.length - 1 ? 22 : 0,
            }}
          >
            <DrillRow
              drill={d}
              first={index === 0}
              subtitle={`${d.stroke} · ${d.level}, ${playersLabel(d.players)}`}
              onPress={() => router.push(`/drill/${d.id}`)}
            />
          </View>
        )}
        ListEmptyComponent={
          <T color={p.secondary} style={{ padding: 48, textAlign: 'center' }}>
            Nessun preferito. Apri un esercizio e tocca la stella.
          </T>
        }
        contentContainerStyle={{ paddingBottom: bottom }}
      />
    </View>
  );
}
