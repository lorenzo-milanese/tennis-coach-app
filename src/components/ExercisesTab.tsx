import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { playersLabel } from '@/lib/constants';
import { useData } from '@/lib/store';
import { DrillRow } from './DrillRow';
import { DrillSections, filterDrills } from './DrillSections';
import { StrokeChips } from './StrokeChips';
import { ActionSheet, GlassButton, LargeTitle, NavBar, SearchField, useTabBarSpace } from './ui';

export function ExercisesTab() {
  const { data, isFav } = useData();
  const [q, setQ] = useState('');
  const [stroke, setStroke] = useState('Tutti');
  const [menu, setMenu] = useState(false);
  const list = filterDrills(data.drills, stroke, q);
  const bottom = useTabBarSpace();

  return (
    <View style={{ flex: 1 }}>
      <NavBar
        right={
          <>
            <GlassButton icon="ellipsis-horizontal" onPress={() => setMenu(true)} accessibilityLabel="Altre opzioni" />
            <GlassButton
              icon="add"
              prominent
              onPress={() => router.push({ pathname: '/drill/edit', params: stroke === 'Tutti' ? {} : { stroke } })}
              accessibilityLabel="Nuovo esercizio"
            />
          </>
        }
      />
      <DrillSections
        drills={list}
        extra={data.favorites}
        bottomPad={bottom}
        header={
          <View>
            <LargeTitle>Esercizi</LargeTitle>
            <SearchField value={q} onChangeText={setQ} />
            <StrokeChips value={stroke} onChange={setStroke} />
          </View>
        }
        renderItem={(d, first) => (
          <DrillRow
            drill={d}
            first={first}
            subtitle={`${d.level}, ${playersLabel(d.players)}`}
            fav={isFav(d.id)}
            onPress={() => router.push(`/drill/${d.id}`)}
          />
        )}
      />
      <ActionSheet
        visible={menu}
        onCancel={() => setMenu(false)}
        actions={[
          {
            label: 'Importa ed esporta dati',
            icon: 'swap-vertical',
            onPress: () => {
              setMenu(false);
              router.push('/data');
            },
          },
        ]}
      />
    </View>
  );
}
