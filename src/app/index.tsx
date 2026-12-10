import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExercisesTab } from '@/components/ExercisesTab';
import { FavoritesTab } from '@/components/FavoritesTab';
import { SessionsTab } from '@/components/SessionsTab';
import { Icon, T, type IconName } from '@/components/ui';
import { usePalette } from '@/lib/theme';

const TABS: { key: string; title: string; icon: IconName; iconOn: IconName }[] = [
  { key: 'list', title: 'Esercizi', icon: 'list-outline', iconOn: 'list' },
  { key: 'ses', title: 'Sessioni', icon: 'clipboard-outline', iconOn: 'clipboard' },
  { key: 'fav', title: 'Preferiti', icon: 'star-outline', iconOn: 'star' },
];

export default function Home() {
  const [index, setIndex] = useState(0);
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const Scene = [ExercisesTab, SessionsTab, FavoritesTab][index];

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ flex: 1 }}>
        <Scene />
      </View>
      <View
        style={[styles.bar, { backgroundColor: p.bar, borderTopColor: p.barBorder, paddingBottom: Math.max(insets.bottom, 8) }]}
        accessibilityRole="tablist"
      >
        {TABS.map((t, i) => {
          const on = i === index;
          const color = on ? p.tint : p.secondary;
          return (
            <Pressable
              key={t.key}
              onPress={() => {
                if (i !== index) Haptics.selectionAsync().catch(() => {});
                setIndex(i);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={styles.tab}
            >
              <Icon name={on ? t.iconOn : t.icon} size={25} color={color} />
              <T size={10} weight="medium" color={color} style={{ lineHeight: 13 }}>
                {t.title}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 2, minHeight: 48, justifyContent: 'center' },
});
