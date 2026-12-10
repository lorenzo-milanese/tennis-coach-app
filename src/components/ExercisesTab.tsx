import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Appbar, FAB, Menu, Searchbar } from 'react-native-paper';

import { playersLabel } from '@/lib/constants';
import { useData } from '@/lib/store';
import { DrillRow } from './DrillRow';
import { DrillSections, filterDrills } from './DrillSections';
import { StrokeChips } from './StrokeChips';

export function ExercisesTab() {
  const { data, isFav } = useData();
  const [q, setQ] = useState('');
  const [stroke, setStroke] = useState('Tutti');
  const [menu, setMenu] = useState(false);
  const list = filterDrills(data.drills, stroke, q);

  return (
    <View style={{ flex: 1 }}>
      <Appbar.Header>
        <Appbar.Content title="Esercizi" />
        <Menu
          visible={menu}
          onDismiss={() => setMenu(false)}
          anchor={<Appbar.Action icon="dots-vertical" onPress={() => setMenu(true)} accessibilityLabel="Altre opzioni" />}
        >
          <Menu.Item
            leadingIcon="swap-vertical"
            title="Importa ed esporta dati"
            onPress={() => {
              setMenu(false);
              router.push('/data');
            }}
          />
        </Menu>
      </Appbar.Header>
      <Searchbar placeholder="Cerca" value={q} onChangeText={setQ} style={{ marginHorizontal: 16, marginBottom: 4 }} />
      <View>
        <StrokeChips value={stroke} onChange={setStroke} />
      </View>
      <DrillSections
        drills={list}
        extra={data.favorites}
        renderItem={(d) => (
          <DrillRow
            drill={d}
            subtitle={`${d.level}, ${playersLabel(d.players)}`}
            fav={isFav(d.id)}
            onPress={() => router.push(`/drill/${d.id}`)}
          />
        )}
      />
      <FAB
        icon="plus"
        label="Nuovo esercizio"
        style={{ position: 'absolute', right: 16, bottom: 16 }}
        onPress={() => router.push({ pathname: '/drill/edit', params: stroke === 'Tutti' ? {} : { stroke } })}
      />
    </View>
  );
}
