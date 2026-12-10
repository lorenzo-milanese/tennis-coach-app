import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { Court } from '@/components/Court';
import { CourtEditor } from '@/components/CourtEditor';
import {
  ActionSheet,
  Alert,
  AlertField,
  Field,
  GlassButton,
  Group,
  GroupFooter,
  GroupHeader,
  NavBar,
  NavButton,
  Row,
  Segmented,
  T,
} from '@/components/ui';
import { LEVELS, MATERIALS, newId, PLAYERS, STROKES } from '@/lib/constants';
import { keepVideo, removeFile } from '@/lib/files';
import { useData, useToast } from '@/lib/store';
import { usePalette } from '@/lib/theme';
import type { Drill, Level, Scheme, Video } from '@/lib/types';

type Choice = { title: string; value: string; options: string[]; set: (v: string) => void };

export default function EditDrill() {
  const params = useLocalSearchParams<{ id?: string; stroke?: string }>();
  const { drill, saveDrill, deleteDrill } = useData();
  const toast = useToast();
  const p = usePalette();
  const editing = params.id ? drill(params.id) : undefined;

  const [name, setName] = useState(editing?.name ?? '');
  const [stroke, setStroke] = useState(editing?.stroke ?? (params.stroke && STROKES.includes(params.stroke) ? params.stroke : 'Dritto'));
  const [level, setLevel] = useState<Level>(editing?.level ?? 'Intermedio');
  const [players, setPlayers] = useState(editing?.players ?? '1–4');
  const [goal, setGoal] = useState(editing?.goal ?? '');
  const [material, setMaterial] = useState<string[]>(editing?.material ?? []);
  const [extraMat, setExtraMat] = useState('');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [easier, setEasier] = useState(editing?.easier ?? '');
  const [harder, setHarder] = useState(editing?.harder ?? '');
  const [video, setVideo] = useState<Video | null>(editing?.video ?? null);
  const [scheme, setScheme] = useState<Scheme>(editing?.scheme ?? {});
  const [drawing, setDrawing] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [linkDialog, setLinkDialog] = useState(false);
  const [link, setLink] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [busy, setBusy] = useState(false);

  const strokes = useMemo(() => (STROKES.includes(stroke) ? STROKES : [...STROKES, stroke]), [stroke]);
  const mats = useMemo(() => [...MATERIALS, ...material.filter((m) => !MATERIALS.includes(m))], [material]);

  const addExtra = () => {
    const m = extraMat.trim();
    if (m) setMaterial((x) => (x.includes(m) ? x : [...x, m[0].toUpperCase() + m.slice(1)]));
    setExtraMat('');
  };

  const pickVideo = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsEditing: false, quality: 1 });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    setBusy(true);
    try {
      const fileName = a.fileName || 'video.mp4';
      const uri = await keepVideo(a.uri, fileName);
      setVideo({ kind: 'file', uri, name: fileName });
    } catch {
      toast('Non sono riuscito a copiare il video');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const n = name.trim();
    if (!n) {
      setNameError(true);
      return;
    }
    const g = goal.trim();
    const d: Drill = {
      id: editing?.id ?? newId(),
      name: n,
      stroke,
      level,
      players,
      material: mats.filter((m) => material.includes(m)),
      goal: g ? g[0].toUpperCase() + g.slice(1) : '',
      description: description.trim(),
      easier: easier.trim(),
      harder: harder.trim(),
      video,
      scheme: Object.keys(scheme).length ? scheme : { p: [[60, 208]] },
    };
    // if the video was removed or replaced, delete the old copy
    if (editing?.video?.kind === 'file' && (video?.kind !== 'file' || video.uri !== editing.video.uri)) removeFile(editing.video.uri);
    saveDrill(d);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    toast(editing ? 'Modifiche salvate' : 'Esercizio aggiunto');
    if (editing) router.back();
    else router.replace(`/drill/${d.id}`);
  };

  const remove = () => {
    if (!editing) return;
    if (editing.video?.kind === 'file') removeFile(editing.video.uri);
    deleteDrill(editing.id);
    setConfirmDelete(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    toast('Esercizio eliminato');
    router.dismissTo('/');
  };

  const hasScheme = Object.keys(scheme).length > 0;

  return (
    <View style={{ flex: 1 }}>
      <NavBar
        left={<GlassButton icon="close" onPress={() => router.back()} accessibilityLabel="Annulla" />}
        title={editing ? 'Modifica' : 'Nuovo esercizio'}
        right={<GlassButton icon="checkmark" prominent onPress={save} disabled={busy} accessibilityLabel={editing ? 'Salva' : 'Aggiungi'} />}
      />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingTop: 12, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          <Group>
            <Field
              placeholder="Nome dell’esercizio"
              value={name}
              onChangeText={(t) => {
                setName(t);
                if (t.trim()) setNameError(false);
              }}
              accessibilityLabel="Nome"
            />
          </Group>
          {nameError && (
            <View style={{ marginHorizontal: 32, marginTop: 7 }}>
              <T size={13} color={p.destructive}>
                Dai un nome all’esercizio.
              </T>
            </View>
          )}

          <Group style={{ marginTop: 24 }}>
            <Row title="Colpo" value={stroke} chevron onPress={() => setChoice({ title: 'Colpo', value: stroke, options: strokes, set: setStroke })} />
            <Row
              title="Giocatori"
              value={players}
              chevron
              onPress={() =>
                setChoice({ title: 'Giocatori', value: players, options: PLAYERS.includes(players) ? PLAYERS : [...PLAYERS, players], set: setPlayers })
              }
            />
            <View style={{ paddingHorizontal: 16, paddingTop: 11, paddingBottom: 12, gap: 9 }}>
              <T>Livello</T>
              <Segmented options={LEVELS} value={level} onChange={setLevel} />
            </View>
          </Group>

          <GroupHeader>Schema sul campo</GroupHeader>
          <Group>
            <Pressable onPress={() => setDrawing(true)} accessibilityRole="button" accessibilityLabel="Disegna lo schema" style={{ aspectRatio: 2 }}>
              <Court scheme={scheme} variant="big" />
            </Pressable>
            <Row icon="brush-outline" title={hasScheme ? 'Modifica schema' : 'Disegna lo schema'} tint onPress={() => setDrawing(true)} />
          </Group>

          <GroupHeader>Obiettivo</GroupHeader>
          <Group>
            <Field placeholder="Es. precisione" value={goal} onChangeText={setGoal} accessibilityLabel="Obiettivo" />
          </Group>

          <GroupHeader>Materiale</GroupHeader>
          <Group>
            {mats.map((m) => {
              const on = material.includes(m);
              return (
                <Row key={m} title={m} check={on} onPress={() => setMaterial((x) => (on ? x.filter((y) => y !== m) : [...x, m]))} />
              );
            })}
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Field placeholder="Altro materiale" value={extraMat} onChangeText={setExtraMat} onSubmitEditing={addExtra} returnKeyType="done" />
              </View>
              <NavButton label="Aggiungi" disabled={!extraMat.trim()} onPress={addExtra} />
            </View>
          </Group>

          <GroupHeader>Come si svolge</GroupHeader>
          <Group>
            <Field
              multiline
              placeholder="Posizioni, colpi, ripetizioni, quando si cambia."
              value={description}
              onChangeText={setDescription}
              accessibilityLabel="Come si svolge"
            />
          </Group>

          <GroupHeader>Varianti</GroupHeader>
          <Group>
            <Field label="Più facile" placeholder="Es. palla più lenta" value={easier} onChangeText={setEasier} />
            <Field label="Più difficile" placeholder="Es. bersaglio più piccolo" value={harder} onChangeText={setHarder} />
          </Group>

          <GroupHeader>Video (facoltativo)</GroupHeader>
          <Group>
            {video ? (
              <Row
                icon={video.kind === 'file' ? 'film-outline' : 'link-outline'}
                title={video.kind === 'file' ? video.name || 'Video dalla galleria' : video.url}
              />
            ) : (
              <Row icon="film-outline" title={busy ? 'Copio il video…' : 'Scegli dalla galleria'} tint onPress={busy ? undefined : pickVideo} />
            )}
            {video ? (
              <Row icon="close-circle-outline" title="Togli il video" destructive onPress={() => setVideo(null)} />
            ) : (
              <Row
                icon="link-outline"
                title="Aggiungi un link"
                tint
                onPress={() => {
                  setLink('');
                  setLinkDialog(true);
                }}
              />
            )}
          </Group>
          <GroupFooter>Bastano nome e colpo: il resto si può completare dopo.</GroupFooter>

          {editing && (
            <Group style={{ marginTop: 32 }}>
              <Row title="Elimina esercizio" destructive center onPress={() => setConfirmDelete(true)} />
            </Group>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <CourtEditor
        visible={drawing}
        initial={scheme}
        onCancel={() => setDrawing(false)}
        onDone={(s) => {
          setScheme(s);
          setDrawing(false);
        }}
      />

      <ActionSheet
        visible={!!choice}
        title={choice?.title}
        onCancel={() => setChoice(null)}
        actions={(choice?.options ?? []).map((o) => ({
          label: o,
          checked: o === choice?.value,
          onPress: () => {
            choice?.set(o);
            setChoice(null);
          },
        }))}
      />

      <Alert
        visible={linkDialog}
        title="Link al video"
        message="Incolla l’indirizzo del video (YouTube, Drive…)."
        onDismiss={() => setLinkDialog(false)}
        actions={[
          { label: 'Annulla', onPress: () => setLinkDialog(false) },
          {
            label: 'Aggiungi',
            bold: true,
            disabled: !link.trim(),
            onPress: () => {
              const u = link.trim();
              setVideo({ kind: 'link', url: /^https?:\/\//i.test(u) ? u : `https://${u}` });
              setLinkDialog(false);
            },
          },
        ]}
      >
        <AlertField placeholder="https://…" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" autoFocus />
      </Alert>

      <Alert
        visible={confirmDelete}
        title="Eliminare l’esercizio?"
        message={`“${editing?.name}” verrà tolto anche dalle sessioni e dai preferiti.`}
        onDismiss={() => setConfirmDelete(false)}
        actions={[
          { label: 'Annulla', onPress: () => setConfirmDelete(false) },
          { label: 'Elimina', destructive: true, bold: true, onPress: remove },
        ]}
      />
    </View>
  );
}
