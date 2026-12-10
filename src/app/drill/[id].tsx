import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Button, Card, Chip, Divider, Text, useTheme } from 'react-native-paper';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { AddToSessionDialog } from '@/components/AddToSessionDialog';
import { Court } from '@/components/Court';
import { playersLabel } from '@/lib/constants';
import { useData } from '@/lib/store';
import { COURT } from '@/lib/theme';

function FileVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} style={styles.video} nativeControls contentFit="contain" />;
}

function Legend() {
  const theme = useTheme();
  const clay = theme.dark ? COURT.dark.clay : COURT.light.clay;
  const box = (child: React.ReactNode) => (
    <Svg width={22} height={14}>
      <Rect width={22} height={14} rx={3} fill={clay} />
      {child}
    </Svg>
  );
  const items: [string, React.ReactNode][] = [
    ['Allievo', box(<Circle cx={11} cy={7} r={4} fill="#fff" stroke={COURT.ink} strokeWidth={1.2} />)],
    ['Maestro', box(<Circle cx={11} cy={7} r={4} fill={COURT.ink} stroke="#fff" strokeWidth={1.2} />)],
    ['Palla', box(<Path d="M3 7H19" stroke={COURT.ball} strokeWidth={2} strokeDasharray="3.5 2.4" />)],
    ['Spostamento', box(<Path d="M3 7H17M14 4l3 3-3 3" fill="none" stroke={COURT.ink} strokeWidth={1.6} />)],
    ['Cono', box(<Circle cx={11} cy={7} r={3} fill={COURT.cone} stroke="#fff" />)],
  ];
  return (
    <View style={styles.legend}>
      {items.map(([label, icon]) => (
        <View key={label} style={styles.legendItem}>
          {icon}
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function DrillDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { drill, isFav, toggleFav } = useData();
  const theme = useTheme();
  const [ask, setAsk] = useState(false);
  const d = drill(id);

  if (!d)
    return (
      <View style={{ flex: 1 }}>
        <Appbar.Header>
          <Appbar.BackAction onPress={() => router.back()} />
          <Appbar.Content title="Esercizio" />
        </Appbar.Header>
        <Text style={{ padding: 32, textAlign: 'center' }}>Esercizio non trovato.</Text>
      </View>
    );

  const fav = isFav(d.id);
  const rows: [string, string][] = [
    ['Colpo', d.stroke],
    ['Livello', d.level],
    ['Giocatori', playersLabel(d.players)],
    ['Materiale', d.material.join(', ')],
    ['Obiettivo', d.goal],
  ];
  const variants = [
    d.easier && ['Più facile', d.easier],
    d.harder && ['Più difficile', d.harder],
  ].filter(Boolean) as [string, string][];

  return (
    <View style={{ flex: 1 }}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="" />
        <Appbar.Action
          icon={fav ? 'star' : 'star-outline'}
          color={fav ? theme.colors.tertiary : undefined}
          onPress={() => {
            toggleFav(d.id);
            Haptics.selectionAsync().catch(() => {});
          }}
          accessibilityLabel={fav ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}
        />
        <Appbar.Action icon="pencil-outline" onPress={() => router.push({ pathname: '/drill/edit', params: { id: d.id } })} accessibilityLabel="Modifica" />
      </Appbar.Header>

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={styles.head}>
          <Text variant="headlineMedium">{d.name}</Text>
          <View style={styles.tags}>
            <Chip compact>{d.stroke}</Chip>
            <Chip compact>{d.level}</Chip>
          </View>
        </View>

        <View style={styles.court}>
          <Court scheme={d.scheme} variant="big" />
        </View>
        <Legend />

        <Card mode="contained" style={styles.card}>
          {rows.map(([k, v], i) => (
            <View key={k}>
              {i > 0 && <Divider />}
              <View style={styles.kv}>
                <Text variant="bodyLarge">{k}</Text>
                <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, flexShrink: 1, textAlign: 'right' }}>
                  {v || '—'}
                </Text>
              </View>
            </View>
          ))}
        </Card>

        <Text variant="titleSmall" style={styles.section}>
          Come si svolge
        </Text>
        <Card mode="contained" style={styles.card}>
          <Card.Content style={{ paddingVertical: 12 }}>
            <Text variant="bodyLarge">{d.description || 'Nessuna descrizione.'}</Text>
          </Card.Content>
        </Card>

        {variants.length > 0 && (
          <>
            <Text variant="titleSmall" style={styles.section}>
              Varianti
            </Text>
            <Card mode="contained" style={styles.card}>
              {variants.map(([k, v], i) => (
                <View key={k}>
                  {i > 0 && <Divider />}
                  <View style={{ padding: 16 }}>
                    <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
                      {k}
                    </Text>
                    <Text variant="bodyLarge">{v}</Text>
                  </View>
                </View>
              ))}
            </Card>
          </>
        )}

        {d.video && (
          <>
            <Text variant="titleSmall" style={styles.section}>
              Video
            </Text>
            {d.video.kind === 'file' ? (
              <View style={styles.card}>
                <FileVideo uri={d.video.uri} />
              </View>
            ) : (
              <Button
                mode="outlined"
                icon="play-circle-outline"
                style={styles.card}
                onPress={() => d.video?.kind === 'link' && Linking.openURL(d.video.url).catch(() => {})}
              >
                Apri il video
              </Button>
            )}
          </>
        )}

        <Button mode="contained" icon="playlist-plus" style={[styles.card, { marginTop: 24 }]} contentStyle={{ height: 48 }} onPress={() => setAsk(true)}>
          Aggiungi a una sessione
        </Button>
      </ScrollView>

      <AddToSessionDialog drillId={d.id} visible={ask} onDismiss={() => setAsk(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  tags: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  court: { marginHorizontal: 16, aspectRatio: 2, borderRadius: 16, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 6, marginHorizontal: 20, marginTop: 10, marginBottom: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  card: { marginHorizontal: 16, marginTop: 8 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  section: { marginHorizontal: 32, marginTop: 20 },
  video: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: '#000' },
});
