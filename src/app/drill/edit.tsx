import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import {
  Appbar,
  Button,
  Chip,
  Dialog,
  HelperText,
  List,
  Menu,
  Portal,
  Text,
  TextInput,
  TouchableRipple,
  useTheme,
} from 'react-native-paper';

import { Court } from '@/components/Court';
import { CourtEditor } from '@/components/CourtEditor';
import { LEVELS, MATERIALS, newId, PLAYERS, STROKES } from '@/lib/constants';
import { keepVideo, removeFile } from '@/lib/files';
import { useData, useToast } from '@/lib/store';
import type { Drill, Level, Scheme, Video } from '@/lib/types';

function Picker({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  return (
    <Menu
      visible={open}
      onDismiss={() => setOpen(false)}
      anchor={
        <List.Item
          title={label}
          right={() => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text variant="bodyLarge" style={{ color: theme.colors.primary }}>
                {value}
              </Text>
              <List.Icon icon="menu-down" color={theme.colors.primary} />
            </View>
          )}
          onPress={() => setOpen(true)}
        />
      }
    >
      {options.map((o) => (
        <Menu.Item
          key={o}
          title={o}
          leadingIcon={o === value ? 'check' : undefined}
          onPress={() => {
            onChange(o);
            setOpen(false);
          }}
        />
      ))}
    </Menu>
  );
}

export default function EditDrill() {
  const params = useLocalSearchParams<{ id?: string; stroke?: string }>();
  const { drill, saveDrill, deleteDrill } = useData();
  const toast = useToast();
  const theme = useTheme();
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
  const [linkDialog, setLinkDialog] = useState(false);
  const [link, setLink] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [busy, setBusy] = useState(false);

  const strokes = useMemo(() => (STROKES.includes(stroke) ? STROKES : [...STROKES, stroke]), [stroke]);
  const mats = useMemo(() => [...MATERIALS, ...material.filter((m) => !MATERIALS.includes(m))], [material]);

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

  return (
    <View style={{ flex: 1 }}>
      <Appbar.Header>
        <Appbar.Action icon="close" onPress={() => router.back()} accessibilityLabel="Annulla" />
        <Appbar.Content title={editing ? 'Modifica esercizio' : 'Nuovo esercizio'} />
        <Button mode="contained" onPress={save} style={{ marginRight: 12 }} disabled={busy}>
          {editing ? 'Salva' : 'Aggiungi'}
        </Button>
      </Appbar.Header>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          <View style={styles.pad}>
            <TextInput
              mode="outlined"
              label="Nome"
              placeholder="Es. Dritto in corsa"
              value={name}
              onChangeText={(t) => {
                setName(t);
                if (t.trim()) setNameError(false);
              }}
              error={nameError}
            />
            <HelperText type="error" visible={nameError}>
              Dai un nome all’esercizio.
            </HelperText>
          </View>

          <Picker label="Colpo" value={stroke} options={strokes} onChange={setStroke} />
          <Picker label="Giocatori" value={players} options={PLAYERS.includes(players) ? PLAYERS : [...PLAYERS, players]} onChange={setPlayers} />

          <List.Subheader>Livello</List.Subheader>
          <View style={[styles.chips, { marginTop: 0 }]}>
            {LEVELS.map((l) => (
              <Chip
                key={l}
                mode="outlined"
                selected={l === level}
                showSelectedCheck={false}
                onPress={() => setLevel(l)}
                style={l === level ? { backgroundColor: theme.colors.secondaryContainer, borderColor: theme.colors.secondaryContainer } : undefined}
              >
                {l}
              </Chip>
            ))}
          </View>

          <List.Subheader>Schema</List.Subheader>
          <TouchableRipple onPress={() => setDrawing(true)} style={styles.preview} borderless accessibilityLabel="Disegna lo schema">
            <View style={{ flex: 1 }}>
              <Court scheme={scheme} variant="big" />
              <View style={[styles.pill, { backgroundColor: theme.colors.inverseSurface }]}>
                <Text variant="labelLarge" style={{ color: theme.colors.inverseOnSurface }}>
                  {Object.keys(scheme).length ? 'Modifica schema' : 'Tocca per disegnare'}
                </Text>
              </View>
            </View>
          </TouchableRipple>

          <List.Subheader>Obiettivo e materiale</List.Subheader>
          <View style={styles.pad}>
            <TextInput mode="outlined" label="Obiettivo" placeholder="Es. precisione" value={goal} onChangeText={setGoal} />
          </View>
          <View style={styles.chips}>
            {mats.map((m) => {
              const on = material.includes(m);
              return (
                <Chip
                  key={m}
                  mode="outlined"
                  selected={on}
                  showSelectedCheck
                  style={on ? { backgroundColor: theme.colors.secondaryContainer, borderColor: theme.colors.secondaryContainer } : undefined}
                  onPress={() => setMaterial((x) => (on ? x.filter((y) => y !== m) : [...x, m]))}
                >
                  {m}
                </Chip>
              );
            })}
          </View>
          <View style={[styles.pad, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
            <TextInput
              mode="outlined"
              dense
              style={{ flex: 1 }}
              label="Altro materiale"
              value={extraMat}
              onChangeText={setExtraMat}
              onSubmitEditing={() => {
                const m = extraMat.trim();
                if (m) setMaterial((x) => (x.includes(m) ? x : [...x, m[0].toUpperCase() + m.slice(1)]));
                setExtraMat('');
              }}
            />
            <Button
              disabled={!extraMat.trim()}
              onPress={() => {
                const m = extraMat.trim();
                if (m) setMaterial((x) => (x.includes(m) ? x : [...x, m[0].toUpperCase() + m.slice(1)]));
                setExtraMat('');
              }}
            >
              Aggiungi
            </Button>
          </View>

          <List.Subheader>Come si svolge</List.Subheader>
          <View style={styles.pad}>
            <TextInput
              mode="outlined"
              multiline
              placeholder="Posizioni, colpi, ripetizioni, quando si cambia."
              value={description}
              onChangeText={setDescription}
              style={{ minHeight: 120 }}
            />
          </View>

          <List.Subheader>Varianti</List.Subheader>
          <View style={[styles.pad, { gap: 12 }]}>
            <TextInput mode="outlined" label="Più facile" placeholder="Es. palla più lenta" value={easier} onChangeText={setEasier} />
            <TextInput mode="outlined" label="Più difficile" placeholder="Es. bersaglio più piccolo" value={harder} onChangeText={setHarder} />
          </View>

          <List.Subheader>Video (facoltativo)</List.Subheader>
          {video ? (
            <List.Item
              title={video.kind === 'file' ? video.name || 'Video dalla galleria' : video.url}
              titleNumberOfLines={1}
              left={(p) => <List.Icon {...p} icon={video.kind === 'file' ? 'filmstrip' : 'link-variant'} />}
              right={(p) => <List.Icon {...p} icon="close" />}
              onPress={() => setVideo(null)}
              description="Tocca per togliere il video"
            />
          ) : (
            <View style={[styles.pad, { flexDirection: 'row', gap: 8 }]}>
              <Button mode="outlined" icon="filmstrip" onPress={pickVideo} loading={busy} disabled={busy}>
                Dalla galleria
              </Button>
              <Button
                mode="outlined"
                icon="link-variant"
                onPress={() => {
                  setLink('');
                  setLinkDialog(true);
                }}
              >
                Link
              </Button>
            </View>
          )}

          <Text variant="bodySmall" style={[styles.pad, { marginTop: 16, color: theme.colors.onSurfaceVariant }]}>
            Bastano nome e colpo: il resto si può completare dopo.
          </Text>

          {editing && (
            <Button
              mode="contained-tonal"
              icon="delete-outline"
              buttonColor={theme.colors.errorContainer}
              textColor={theme.colors.onErrorContainer}
              style={[styles.pad, { marginTop: 24 }]}
              onPress={() => setConfirmDelete(true)}
            >
              Elimina esercizio
            </Button>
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

      <Portal>
        <Dialog visible={linkDialog} onDismiss={() => setLinkDialog(false)}>
          <Dialog.Title>Link al video</Dialog.Title>
          <Dialog.Content>
            <TextInput
              mode="outlined"
              label="Indirizzo"
              placeholder="https://…"
              value={link}
              onChangeText={setLink}
              autoCapitalize="none"
              keyboardType="url"
              autoFocus
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLinkDialog(false)}>Annulla</Button>
            <Button
              disabled={!link.trim()}
              onPress={() => {
                const u = link.trim();
                setVideo({ kind: 'link', url: /^https?:\/\//i.test(u) ? u : `https://${u}` });
                setLinkDialog(false);
              }}
            >
              Aggiungi
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={confirmDelete} onDismiss={() => setConfirmDelete(false)}>
          <Dialog.Icon icon="delete-outline" />
          <Dialog.Title style={{ textAlign: 'center' }}>Eliminare l’esercizio?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">“{editing?.name}” verrà tolto anche dalle sessioni e dai preferiti.</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmDelete(false)}>Annulla</Button>
            <Button textColor={theme.colors.error} onPress={remove}>
              Elimina
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { marginHorizontal: 16 },
  preview: { marginHorizontal: 16, aspectRatio: 2, borderRadius: 16, overflow: 'hidden' },
  pill: { position: 'absolute', right: 10, bottom: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 16, marginTop: 12, marginBottom: 12 },
});
