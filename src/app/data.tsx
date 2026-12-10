import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import * as Updates from 'expo-updates';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Appbar, Button, Card, Dialog, List, Portal, Text, useTheme } from 'react-native-paper';

import { readText, writeTemp } from '@/lib/files';
import { makeBackup, parseImport } from '@/lib/importExport';
import { useData, useToast } from '@/lib/store';
import type { AppData } from '@/lib/types';

export default function DataScreen() {
  const { data, replaceAll } = useData();
  const toast = useToast();
  const theme = useTheme();
  const [pending, setPending] = useState<AppData | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const load = (text: string) => {
    try {
      setPending(parseImport(text));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'File di dati non riconosciuto.');
    }
  };

  const fromFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (res.canceled || !res.assets[0]) return;
    try {
      load(await readText(res.assets[0].uri));
    } catch {
      setError('Non sono riuscito a leggere il file.');
    }
  };

  const fromClipboard = async () => {
    const text = await Clipboard.getStringAsync();
    if (!text.trim()) {
      setError('Gli appunti sono vuoti. Copia prima i dati dalla web app.');
      return;
    }
    load(text);
  };

  const share = async () => {
    const day = new Date().toISOString().slice(0, 10);
    const uri = await writeTemp(`esercizi-tennis-${day}.json`, makeBackup(data));
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Salva il backup' });
    else toast('Condivisione non disponibile su questo dispositivo');
  };

  const copy = async () => {
    await Clipboard.setStringAsync(makeBackup(data));
    toast('Backup copiato negli appunti');
  };

  const checkUpdate = async () => {
    setChecking(true);
    try {
      const r = await Updates.checkForUpdateAsync();
      if (r.isAvailable) {
        await Updates.fetchUpdateAsync();
        await Updates.reloadAsync();
      } else toast('L’app è già aggiornata');
    } catch {
      toast('Controllo non riuscito: serve la connessione');
    } finally {
      setChecking(false);
    }
  };

  const version = Constants.expoConfig?.version ?? '';
  const updated = Updates.createdAt ? Updates.createdAt.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  return (
    <View style={{ flex: 1 }}>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => router.back()} />
        <Appbar.Content title="Dati" />
      </Appbar.Header>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }}>
        <Card mode="contained">
          <Card.Title title="Importa" subtitle="Dalla web app o da un backup" />
          <Card.Content>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Nella web app tocca “Esporta dati per la nuova app” in fondo alla lista degli esercizi, poi qui scegli il file oppure incolla
              il testo copiato. I dati importati sostituiscono quelli presenti in questa app.
            </Text>
          </Card.Content>
          <Card.Actions style={{ flexWrap: 'wrap' }}>
            <Button icon="content-paste" onPress={fromClipboard}>
              Incolla
            </Button>
            <Button mode="contained" icon="file-upload-outline" onPress={fromFile}>
              Scegli file
            </Button>
          </Card.Actions>
        </Card>

        <Card mode="contained">
          <Card.Title title="Backup" subtitle={`${data.drills.length} esercizi · ${data.sessions.length} sessioni`} />
          <Card.Content>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              I dati sono salvati solo su questo telefono. Ogni tanto salva un backup (per esempio mandandolo a te stesso su WhatsApp o in
              Drive): se cambi telefono lo reimporti da qui.
            </Text>
          </Card.Content>
          <Card.Actions style={{ flexWrap: 'wrap' }}>
            <Button icon="content-copy" onPress={copy}>
              Copia
            </Button>
            <Button mode="contained" icon="share-variant" onPress={share}>
              Condividi
            </Button>
          </Card.Actions>
        </Card>

        <Card mode="contained">
          <Card.Title title="Aggiornamenti" />
          <List.Item title="Versione" description={version + (updated ? ` · aggiornata il ${updated}` : '')} />
          <Card.Content>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              L’app scarica da sola le novità quando si apre e le usa dall’apertura successiva.
            </Text>
          </Card.Content>
          {Updates.isEnabled && (
            <Card.Actions>
              <Button icon="update" onPress={checkUpdate} loading={checking} disabled={checking}>
                Controlla ora
              </Button>
            </Card.Actions>
          )}
        </Card>
      </ScrollView>

      <Portal>
        <Dialog visible={!!pending} onDismiss={() => setPending(null)}>
          <Dialog.Icon icon="database-import-outline" />
          <Dialog.Title style={{ textAlign: 'center' }}>Importare i dati?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Trovati {pending?.drills.length} esercizi, {pending?.sessions.length} sessioni e {pending?.favorites.length} preferiti. Sostituiranno
              i {data.drills.length} esercizi e le {data.sessions.length} sessioni presenti ora.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setPending(null)}>Annulla</Button>
            <Button
              onPress={() => {
                if (pending) replaceAll(pending);
                setPending(null);
                toast('Dati importati');
                router.back();
              }}
            >
              Importa
            </Button>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={!!error} onDismiss={() => setError('')}>
          <Dialog.Title>Importazione non riuscita</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">{error}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setError('')}>OK</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
