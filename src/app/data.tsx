import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import * as Updates from 'expo-updates';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Alert, BackButton, Group, GroupFooter, GroupHeader, LargeTitle, NavBar, Row } from '@/components/ui';

import { listBackups, type BackupInfo } from '@/lib/backups';
import { readText, writeTemp } from '@/lib/files';
import { makeBackup, parseImport } from '@/lib/importExport';
import { useData, useToast } from '@/lib/store';
import type { AppData } from '@/lib/types';

export default function DataScreen() {
  const { data, replaceAll } = useData();
  const toast = useToast();
  const [pending, setPending] = useState<AppData | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [copies, setCopies] = useState<BackupInfo[]>([]);
  const [restoring, setRestoring] = useState<BackupInfo | null>(null);

  useEffect(() => {
    listBackups().then(setCopies, () => setCopies([]));
  }, []);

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
      <NavBar left={<BackButton label="Esercizi" onPress={() => router.back()} />} />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <LargeTitle>Dati</LargeTitle>

        <GroupHeader>Importa</GroupHeader>
        <Group inset={54}>
          <Row icon="clipboard-outline" title="Incolla dagli appunti" tint onPress={fromClipboard} />
          <Row icon="document-outline" title="Scegli un file" tint onPress={fromFile} />
        </Group>
        <GroupFooter>
          Dalla web app o da un backup. Nella web app tocca “Esporta dati per la nuova app” in fondo alla lista degli esercizi, poi qui scegli il
          file oppure incolla il testo copiato. I dati importati sostituiscono quelli presenti in questa app.
        </GroupFooter>

        <GroupHeader>Backup</GroupHeader>
        <Group inset={54}>
          <Row icon="copy-outline" title="Copia negli appunti" tint onPress={copy} />
          <Row icon="share-outline" title="Condividi…" tint onPress={share} />
        </Group>
        <GroupFooter>
          {`${data.drills.length} esercizi e ${data.sessions.length} sessioni, salvati solo su questo telefono. Ogni tanto salva un backup fuori dal telefono (per esempio mandandolo a te stesso su WhatsApp o in Drive): se cambi o perdi il telefono lo reimporti da qui.`}
        </GroupFooter>

        {copies.length > 0 && (
          <>
            <GroupHeader>Copie automatiche</GroupHeader>
            <Group inset={54}>
              {copies.map((c) => (
                <Row
                  key={c.uri}
                  icon={c.kind === 'daily' ? 'time-outline' : 'arrow-undo-outline'}
                  title={copyTitle(c)}
                  value={`${c.data.drills.length} es. · ${c.data.sessions.length} sess.`}
                  onPress={() => setRestoring(c)}
                />
              ))}
            </Group>
            <GroupFooter>
              Ogni giorno, alla prima apertura, l’app salva da sola una copia dei dati su questo telefono, e ne salva una anche prima di ogni
              importazione o ripristino. Tiene le ultime 14. Tocca una copia per tornare a quei dati.
            </GroupFooter>
          </>
        )}

        <GroupHeader>Aggiornamenti</GroupHeader>
        <Group>
          <Row title="Versione" value={version + (updated ? ` · ${updated}` : '')} />
          {Updates.isEnabled && <Row title={checking ? 'Controllo…' : 'Controlla ora'} tint onPress={checking ? undefined : checkUpdate} />}
        </Group>
        <GroupFooter>L’app scarica da sola le novità quando si apre e le usa dall’apertura successiva.</GroupFooter>
      </ScrollView>

      <Alert
        visible={!!pending}
        title="Importare i dati?"
        message={`Trovati ${pending?.drills.length} esercizi, ${pending?.sessions.length} sessioni e ${pending?.favorites.length} preferiti. Sostituiranno i ${data.drills.length} esercizi e le ${data.sessions.length} sessioni presenti ora.`}
        onDismiss={() => setPending(null)}
        actions={[
          { label: 'Annulla', onPress: () => setPending(null) },
          {
            label: 'Importa',
            bold: true,
            onPress: () => {
              if (pending) replaceAll(pending);
              setPending(null);
              toast('Dati importati');
              router.back();
            },
          },
        ]}
      />
      <Alert
        visible={!!restoring}
        title="Ripristinare questa copia?"
        message={`${restoring ? copyTitle(restoring) : ''}: ${restoring?.data.drills.length} esercizi e ${restoring?.data.sessions.length} sessioni. Sostituiranno i dati presenti ora, di cui l’app salva prima una copia.`}
        onDismiss={() => setRestoring(null)}
        actions={[
          { label: 'Annulla', onPress: () => setRestoring(null) },
          {
            label: 'Ripristina',
            bold: true,
            onPress: () => {
              if (restoring) replaceAll(restoring.data);
              setRestoring(null);
              toast('Copia ripristinata');
              router.back();
            },
          },
        ]}
      />
      <Alert
        visible={!!error}
        title="Importazione non riuscita"
        message={error}
        onDismiss={() => setError('')}
        actions={[{ label: 'OK', bold: true, onPress: () => setError('') }]}
      />
    </View>
  );
}

function copyTitle(c: BackupInfo) {
  const date = c.date.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  if (c.kind === 'daily') return date.charAt(0).toUpperCase() + date.slice(1);
  const time = c.date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  return `Prima dell’importazione, ${date} ${time}`;
}
