import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExercisesTab } from '@/components/ExercisesTab';
import { FavoritesTab } from '@/components/FavoritesTab';
import { SessionsTab } from '@/components/SessionsTab';
import { Glass, GlassScreen, Icon, T, type IconName } from '@/components/ui';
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
    <GlassScreen
      overlay={
        <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 10) + 8 }]} pointerEvents="box-none">
          <Glass radius={32} style={{ height: 64 }} contentStyle={styles.bar}>
            <View style={{ flex: 1, flexDirection: 'row' }} accessibilityRole="tablist">
              {TABS.map((t, i) => {
                const on = i === index;
                const color = on ? p.tint : p.text;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => {
                      if (i !== index) Haptics.selectionAsync().catch(() => {});
                      setIndex(i);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    style={[styles.tab, on && { backgroundColor: p.dark ? 'rgba(255,138,92,0.16)' : 'rgba(180,68,28,0.11)' }]}
                  >
                    <Icon name={on ? t.iconOn : t.icon} size={24} color={color} />
                    <T size={10} weight={on ? 'semibold' : 'medium'} color={color} style={{ lineHeight: 13 }}>
                      {t.title}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          </Glass>
        </View>
      }
    >
      <View style={{ flex: 1, backgroundColor: p.bg }}>
        <Scene />
      </View>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 20, right: 20 },
  bar: { padding: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1, borderRadius: 28 },
});
