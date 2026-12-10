import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AddToSessionDialog } from '@/components/AddToSessionDialog';
import { Court } from '@/components/Court';
import { BackButton, BottomBar, FilledButton, Group, GroupHeader, NavBar, NavButton, Row, T } from '@/components/ui';
import { playersLabel } from '@/lib/constants';
import { useData } from '@/lib/store';
import { COURT, usePalette } from '@/lib/theme';

function FileVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} style={styles.video} nativeControls contentFit="contain" />;
}

function Legend() {
  const p = usePalette();
  const icon = (child: React.ReactNode) => (
    <Svg width={18} height={12}>
      {child}
    </Svg>
  );
  const items: [string, React.ReactNode][] = [
    ['Allievo', icon(<Circle cx={9} cy={6} r={4.5} fill="#fff" stroke={p.dark ? '#fff' : COURT.ink} strokeWidth={1.3} />)],
    ['Maestro', icon(<Circle cx={9} cy={6} r={4.5} fill={p.dark ? '#8E8E93' : COURT.ink} />)],
    ['Palla', icon(<Path d="M1 6H17" stroke={p.dark ? COURT.ball : '#A39300'} strokeWidth={2} strokeDasharray="3.5 2.4" />)],
    ['Corsa', icon(<Path d="M1 6H15M12 3l3 3-3 3" fill="none" stroke={p.text} strokeWidth={1.5} />)],
    ['Cono', icon(<Circle cx={9} cy={6} r={3.5} fill={COURT.cone} />)],
  ];
  return (
    <View style={styles.legend}>
      {items.map(([label, i]) => (
        <View key={label} style={styles.legendItem}>
          {i}
          <T size={12} color={p.secondary}>
            {label}
          </T>
        </View>
      ))}
    </View>
  );
}

export default function DrillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { drill, isFav, toggleFav } = useData();
  const p = usePalette();
  const [ask, setAsk] = useState(false);
  const d = drill(id);

  if (!d)
    return (
      <View style={{ flex: 1 }}>
        <NavBar left={<BackButton onPress={() => router.back()} />} />
        <T color={p.secondary} style={{ padding: 32, textAlign: 'center' }}>
          Esercizio non trovato.
        </T>
      </View>
    );

  const fav = isFav(d.id);
  const variants = [
    d.easier && ['Più facile', d.easier],
    d.harder && ['Più difficile', d.harder],
  ].filter(Boolean) as [string, string][];

  return (
    <View style={{ flex: 1 }}>
      <NavBar
        left={<BackButton onPress={() => router.back()} />}
        right={
          <>
            <NavButton
              icon={fav ? 'star' : 'star-outline'}
              onPress={() => {
                toggleFav(d.id);
                Haptics.selectionAsync().catch(() => {});
              }}
              accessibilityLabel={fav ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}
            />
            <NavButton label="Modifica" onPress={() => router.push({ pathname: '/drill/edit', params: { id: d.id } })} />
          </>
        }
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={styles.head}>
          <T size={28} weight="bold" style={{ lineHeight: 34 }}>
            {d.name}
          </T>
          <T size={15} color={p.secondary}>
            {d.stroke} · {d.level}
          </T>
        </View>

        <View style={styles.court}>
          <Court scheme={d.scheme} variant="big" />
        </View>
        <Legend />

        <Group style={{ marginTop: 12 }}>
          <Row title="Giocatori" value={playersLabel(d.players)} />
          <Row title="Materiale" value={d.material.join(', ') || '—'} />
          <Row title="Obiettivo" value={d.goal || '—'} />
        </Group>

        <GroupHeader>Come si svolge</GroupHeader>
        <Group>
          <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
            <T style={{ lineHeight: 24 }} color={d.description ? p.text : p.secondary}>
              {d.description || 'Nessuna descrizione.'}
            </T>
          </View>
        </Group>

        {variants.length > 0 && (
          <>
            <GroupHeader>Varianti</GroupHeader>
            <Group>
              {variants.map(([k, v]) => (
                <View key={k} style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 2 }}>
                  <T size={13} weight="semibold" color={p.tint}>
                    {k}
                  </T>
                  <T style={{ lineHeight: 23 }}>{v}</T>
                </View>
              ))}
            </Group>
          </>
        )}

        {d.video && (
          <>
            <GroupHeader>Video</GroupHeader>
            {d.video.kind === 'file' ? (
              <View style={{ marginHorizontal: 16 }}>
                <FileVideo uri={d.video.uri} />
              </View>
            ) : (
              <Group>
                <Row
                  icon="play-circle-outline"
                  title="Apri il video"
                  tint
                  chevron
                  onPress={() => d.video?.kind === 'link' && Linking.openURL(d.video.url).catch(() => {})}
                />
              </Group>
            )}
          </>
        )}
      </ScrollView>

      <BottomBar>
        <FilledButton label="Aggiungi a una sessione" icon="add-circle-outline" onPress={() => setAsk(true)} />
      </BottomBar>

      <AddToSessionDialog drillId={d.id} visible={ask} onDismiss={() => setAsk(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 14, gap: 4 },
  court: { marginHorizontal: 16, aspectRatio: 2, borderRadius: 14, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 6, marginHorizontal: 20, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  video: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: '#000' },
});
