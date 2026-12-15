import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { AddToSessionDialog } from '@/components/AddToSessionDialog';
import { Court } from '@/components/Court';
import {
  BackButton,
  FilledButton,
  FloatingNavBar,
  GlassButton,
  GlassScreen,
  Group,
  GroupHeader,
  NavBar,
  Row,
  Segmented,
  T,
  useNavBarHeight,
} from '@/components/ui';
import { localVideo } from '@/lib/files';
import { useData } from '@/lib/store';
import { COURT, usePalette } from '@/lib/theme';

function FileVideo({ uri }: { uri: string }) {
  const source = localVideo(uri);
  const player = useVideoPlayer(source?.uri ?? null);
  if (!source) return <T>Video non disponibile. Ricollegalo modificando l’esercizio.</T>;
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
  const insets = useSafeAreaInsets();
  const [ask, setAsk] = useState(false);
  const [variantKey, setVariantKey] = useState('Più facile');
  const top = useNavBarHeight();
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

  const variant = variants.find(([k]) => k === variantKey) ?? variants[0];

  return (
    <GlassScreen
      overlay={
        <>
          <FloatingNavBar
            left={<BackButton onPress={() => router.back()} />}
            right={
              <>
                <GlassButton
                  icon={fav ? 'star' : 'star-outline'}
                  iconColor={fav ? p.tint : undefined}
                  onPress={() => {
                    toggleFav(d.id);
                    Haptics.selectionAsync().catch(() => {});
                  }}
                  accessibilityLabel={fav ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}
                />
                <GlassButton label="Modifica" onPress={() => router.push({ pathname: '/drill/edit', params: { id: d.id } })} />
              </>
            }
          />
          <View style={[styles.cta, { bottom: Math.max(insets.bottom, 10) + 8 }]} pointerEvents="box-none">
            <FilledButton label="Aggiungi a una sessione" icon="add-circle-outline" onPress={() => setAsk(true)} />
          </View>
        </>
      }
    >
      <ScrollView style={{ backgroundColor: p.bg }} contentContainerStyle={{ paddingTop: top + 6, paddingBottom: insets.bottom + 110 }}>
        <View style={[styles.court, { backgroundColor: p.dark ? COURT.dark.outer : COURT.light.outer }]}>
          <Court scheme={d.scheme} variant="big" />
        </View>

        <Legend />

        <T size={28} weight="bold" style={styles.title}>
          {d.name}
        </T>

        <View style={[styles.facts, { backgroundColor: p.card }]}>
          {(
            [
              ['Livello', d.level],
              ['Giocatori', d.players || '—'],
              ['Obiettivo', d.goal || '—'],
            ] as const
          ).map(([k, v], i) => (
            <View
              key={k}
              style={[
                styles.fact,
                // Level and players take only the room they need; the goal gets the rest and wraps between words.
                i < 2 ? { flexShrink: 0 } : { flex: 1 },
                i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: p.separator },
              ]}
            >
              <T size={13} color={p.secondary}>
                {k}
              </T>
              <T size={16} weight="semibold">
                {v}
              </T>
            </View>
          ))}
        </View>

        <T size={14} color={p.secondary} style={styles.material}>
          Materiale: {d.material.join(', ') || 'nessuno'}
        </T>

        <View style={[styles.card, { backgroundColor: p.card }]}>
          <T style={{ lineHeight: 24 }} color={d.description ? p.text : p.secondary}>
            {d.description || 'Nessuna descrizione.'}
          </T>
        </View>

        {variant && (
          <View style={{ marginHorizontal: 16, marginTop: 14 }}>
            {variants.length > 1 ? (
              <Segmented options={variants.map(([k]) => k)} value={variant[0]} onChange={setVariantKey} />
            ) : (
              <T size={14} weight="semibold" color={p.tint} style={{ marginHorizontal: 6 }}>
                {variant[0]}
              </T>
            )}
            <T style={{ lineHeight: 23, marginHorizontal: 6, marginTop: 10 }} color={p.text}>
              {variant[1].charAt(0).toUpperCase() + variant[1].slice(1)}
            </T>
          </View>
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

      <AddToSessionDialog drillId={d.id} visible={ask} onDismiss={() => setAsk(false)} />
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  court: { marginHorizontal: 16, aspectRatio: 2, borderRadius: 22, overflow: 'hidden' },
  title: { lineHeight: 34, marginHorizontal: 20, marginTop: 18, marginBottom: 14 },
  facts: { flexDirection: 'row', marginHorizontal: 16, borderRadius: 20, paddingVertical: 12 },
  fact: { paddingHorizontal: 14, gap: 2 },
  material: { marginHorizontal: 22, marginTop: 12 },
  card: { marginHorizontal: 16, marginTop: 12, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14 },
  cta: { position: 'absolute', left: 16, right: 16 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, rowGap: 6, marginHorizontal: 20, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  video: { width: '100%', aspectRatio: 16 / 9, borderRadius: 22, backgroundColor: '#000' },
});
