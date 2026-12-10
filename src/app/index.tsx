import { useState } from 'react';
import { BottomNavigation } from 'react-native-paper';

import { ExercisesTab } from '@/components/ExercisesTab';
import { FavoritesTab } from '@/components/FavoritesTab';
import { SessionsTab } from '@/components/SessionsTab';

const routes = [
  { key: 'list', title: 'Esercizi', focusedIcon: 'format-list-bulleted', unfocusedIcon: 'format-list-bulleted' },
  { key: 'ses', title: 'Sessioni', focusedIcon: 'clipboard-list', unfocusedIcon: 'clipboard-list-outline' },
  { key: 'fav', title: 'Preferiti', focusedIcon: 'star', unfocusedIcon: 'star-outline' },
];

const renderScene = BottomNavigation.SceneMap({
  list: ExercisesTab,
  ses: SessionsTab,
  fav: FavoritesTab,
});

export default function Home() {
  const [index, setIndex] = useState(0);
  return (
    <BottomNavigation
      navigationState={{ index, routes }}
      onIndexChange={setIndex}
      renderScene={renderScene}
      sceneAnimationEnabled
      sceneAnimationType="shifting"
    />
  );
}
