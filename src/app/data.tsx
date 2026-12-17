import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, ScrollView, View } from 'react-native';

import { Alert, BackButton, Group, GroupFooter, GroupHeader, LargeTitle, NavBar, Row } from '@/components/ui';

import { lastImportCopy } from '@/lib/backups';
import type { AppData } from '@/lib/types';
import { applyPlan, exportFile, inspectFile, localPlan, type ImportPlan } from '@/lib/archive';
import { makeBackup, parseImport } from '@/lib/importExport';
import { useData, useToast } from '@/lib/store';

export default function DataScreen() {
  const { data, replaceAll, recovery, retry } = useData();
  const toast = useToast();
  const [pending, setPending] = useState<(ImportPlan & { undo?: boolean }) | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [undoCopy, setUndoCopy] = useState<AppData | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);

  const run = async (action: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Operazione non riuscita.');
    } finally {
      locked.current = false;
      setBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    lastImportCopy().then(
      (copy) => { if (active) setUndoCopy(copy); },
      () => { if (active && !recovery) setError('Non riesco a leggere la copia precedente all’importazione.'); },
    );
    return () => { active = false; };
  }, [data, recovery]);

  const fromFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled || !res.assets[0]) return;
      const uri = res.assets[0].uri;
      await run(async () => {
        if (Platform.OS === 'web') {
          const text = await (await fetch(uri)).text();
          setPending(localPlan(parseImport(text)));
        } else setPending(await inspectFile(uri));
      });
    } catch {
      setError('Non sono riuscito ad aprire il file.');
    }
  };

  const fromClipboard = () => run(async () => {
    const text = await Clipboard.getStringAsync();
    if (!text.trim()) throw new Error('Gli appunti sono vuoti.');
    setPending(localPlan(parseImport(text)));
  });

  const share = () => run(async () => {
    if (!await Sharing.isAvailableAsync()) throw new Error('Condivisione non disponibile su questo dispositivo.');
    const { uri, mimeType } = await exportFile(data);
    await Sharing.shareAsync(uri, { mimeType, dialogTitle: 'Salva il backup' });
  });

  const copy = () => run(async () => {
    await Clipboard.setStringAsync(makeBackup(data));
    toast('Dati copiati senza i file video');
  });

  const confirm = () => {
    if (!pending) return;
    setPending(null);
    void run(async () => {
      await applyPlan(pending, (next) => replaceAll(next, pending.undo ? 'undo' : 'import'));
      setUndoCopy(null);
      toast(pending.undo ? 'Importazione annullata' : 'Dati importati');
      if (!recovery && router.canGoBack()) router.back();
    });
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
      <NavBar left={!recovery && <BackButton label="Esercizi" onPress={() => router.back()} />} />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <LargeTitle>{recovery ? 'Recupero dati' : 'Dati'}</LargeTitle>
        {recovery && (
          <>
            <GroupFooter>
              Non riesco a leggere l’archivio. Le modifiche sono bloccate per proteggere i dati.
              Riprova prima di sostituirli con un backup.
            </GroupFooter>
            <Group><Row title="Riprova a leggere i dati" tint onPress={retry} /></Group>
          </>
        )}

        <GroupHeader>Importa dati</GroupHeader>
        <Group inset={54}>
          <Row icon="clipboard-outline" title="Incolla dagli appunti" tint onPress={fromClipboard} />
          <Row icon="document-outline" title="Scegli un file" tint onPress={fromFile} />
        </Group>
        <GroupFooter>
          Scegli un backup o incolla i dati della vecchia web app. L’importazione sostituisce i dati attuali.
        </GroupFooter>

        {!recovery && (
          <>
            <GroupHeader>Esporta dati</GroupHeader>
            <Group inset={54}>
              <Row icon="copy-outline" title="Copia dati senza video" tint onPress={copy} />
              <Row icon="share-outline" title="Condividi…" tint onPress={share} />
            </Group>
            <GroupFooter>
              {`${data.drills.length} esercizi e ${data.sessions.length} sessioni. Condividi il backup per conservarlo fuori dal telefono. Se ci sono video locali, il file .tennis li include. Gli appunti contengono solo dati e riferimenti ai video.`}
            </GroupFooter>
          </>
        )}

        {undoCopy && (
          <Group style={{ marginTop: 24 }}>
            <Row
              icon="arrow-undo-outline"
              title="Annulla ultima importazione"
              tint
              onPress={() => setPending({ ...localPlan(undoCopy), undo: true })}
            />
          </Group>
        )}

        <GroupHeader>Aggiornamenti</GroupHeader>
        <Group>
          <Row title="Versione" value={version + (updated ? ` · ${updated}` : '')} />
          {Updates.isEnabled && <Row title={checking ? 'Controllo…' : 'Controlla ora'} tint onPress={checking ? undefined : checkUpdate} />}
        </Group>
        <GroupFooter>L’app scarica da sola le novità quando si apre e le usa dall’apertura successiva.</GroupFooter>
      </ScrollView>

      <Modal visible={busy} transparent animationType="none" onRequestClose={() => {}}>
        <View style={{ flex: 1, backgroundColor: '#0006', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="white" />
        </View>
      </Modal>
      {pending && (
        <Alert
          visible
          title={pending.undo ? 'Annullare l’ultima importazione?' : 'Importare i dati?'}
          message={[
            `${pending.data.drills.length} esercizi, ${pending.data.sessions.length} sessioni e ${pending.data.favorites.length} preferiti.`,
            pending.missing ? `Video mancanti: ${pending.missing}. Verranno importati gli esercizi senza questi video.` : '',
            recovery ? 'Sostituirai l’archivio illeggibile. Prima verrà salvata una copia tecnica per il recupero manuale.' :
            pending.undo ? 'Tornerai ai dati precedenti all’importazione. Perderai le modifiche successive. Non potrai ripetere l’annullamento.' :
              'L’app conserverà solo i dati attuali per annullare questa importazione. La copia precedente verrà sostituita.',
          ].filter(Boolean).join('\n\n')}
          onDismiss={() => setPending(null)}
          actions={[
            { label: pending.undo ? 'Indietro' : 'Annulla', onPress: () => setPending(null) },
            { label: pending.undo ? 'Ripristina' : 'Importa', bold: true, onPress: confirm },
          ]}
        />
      )}
      <Alert
        visible={!!error}
        title="Operazione non riuscita"
        message={error}
        onDismiss={() => setError('')}
        actions={[{ label: 'OK', bold: true, onPress: () => setError('') }]}
      />
    </View>
  );
}
