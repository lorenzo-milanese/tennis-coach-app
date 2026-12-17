# Guida: provare, pubblicare e installare l'app

Passi per Lorenzo, dal Mac. Il README descrive il progetto; qui c'è il percorso pratico.

## 1. Primo avvio sul Mac

Serve Node.js 22.13 o più recente (da [nodejs.org](https://nodejs.org), versione LTS).

```sh
git clone https://github.com/lorenzo-milanese/tennis-coach-app.git
cd tennis-coach-app
npm install
npx expo start
```

- **iPhone**: installa **Expo Go** dall'App Store e inquadra con la fotocamera il QR code che compare nel terminale. iPhone e Mac devono essere sulla stessa rete Wi‑Fi.
- **Android sul Mac (emulatore)**: vedi il punto 2, poi nel terminale di `npx expo start` premi `a`.

## 2. Emulatore Android sul Mac

1. Scarica e installa [Android Studio](https://developer.android.com/studio) (gratis).
2. Aprilo, segui la configurazione guidata con le impostazioni standard (scarica l'Android SDK).
3. Dalla schermata iniziale: **More Actions → Virtual Device Manager → Create Virtual Device**, scegli per esempio *Pixel 8*, poi l'immagine di sistema più recente consigliata, **Finish**.
4. Premi ▶︎ accanto al dispositivo per avviarlo.
5. Aggiungi queste righe al file `~/.zshrc` (poi chiudi e riapri il Terminale):

   ```sh
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
   ```

6. Con l'emulatore acceso, nella cartella del progetto: `npx expo start`, poi premi `a`. Expo Go si installa da solo nell'emulatore e apre l'app.

## 3. Account Expo e collegamento del progetto (una volta sola)

Tutto dal browser, senza Terminale.

1. Crea un account gratuito su [expo.dev/signup](https://expo.dev/signup). Non serve la carta di credito.
2. Su [expo.dev](https://expo.dev), in alto, **Create a project** (o **New project**): nome `tennis-coach-app`, poi **Create**.
3. Nella pagina del progetto copia il **Project ID** (una sigla lunga con trattini) e il tuo **nome utente** Expo, e mandali in chat: li inserisco io in `app.json`.

## 4. Token per GitHub (una volta sola)

Serve perché GitHub possa pubblicare gli aggiornamenti a nome tuo.

1. Vai su [expo.dev/settings/access-tokens](https://expo.dev/settings/access-tokens) e premi **Create token**.
2. Nome: `github`. Premi **Create** e **copia il token** (si vede una volta sola).
3. Apri il repository su GitHub: **Settings** (in alto, l'ingranaggio) → nel menu a sinistra **Secrets and variables** → **Actions**.
4. Premi **New repository secret**. In **Name** scrivi `EXPO_TOKEN`, in **Secret** incolla il token, poi **Add secret**.

## 5. Aggiornamenti automatici e APK

**Aggiornamenti**: da qui in poi, ogni commit su `main` pubblica da solo l'aggiornamento (scheda **Actions** del repository, workflow *Update the app*). L'app del maestro lo scarica quando viene aperta e lo mostra dall'apertura successiva; in **⋮ → Importa ed esporta dati → Controlla ora** si applica subito.

Gli aggiornamenti valgono per le modifiche all'app (schermate, testi, logica). Se si aggiunge una libreria con codice nativo o si cambia la `version` in `app.json`, serve un nuovo APK da reinstallare.

**APK**: scheda **Actions** → a sinistra *Build the APK* → **Run workflow** → **Run workflow**. La build gira sui server di Expo (piano gratuito: fino a 15 build Android al mese, in coda a bassa priorità, quindi può volerci anche mezz'ora). Quando è pronta la trovi su [expo.dev](https://expo.dev), nel progetto, pagina **Builds**: lì ci sono il link e il QR code per scaricare l'APK.

Poi, sempre da **Actions**, avvia *Publish the APK* → **Run workflow**: controlla che l'APK sia installabile e lo mette tra le Release di GitHub con un link fisso, che porta sempre all'ultima versione e scarica un file che finisce in `.apk`:

https://github.com/lorenzo-milanese/tennis-coach-app/releases/latest/download/esercizi-tennis.apk

È il link da mandare al maestro.

## 6. Installare l'app sul telefono del maestro

1. Mandagli il link dell'APK (WhatsApp, mail…) oppure fagli inquadrare il QR code.
2. Sul telefono Android apre il link e scarica il file `.apk`.
3. Toccando il file, Android chiede di consentire l'installazione da quella app (Chrome, WhatsApp…): **Impostazioni → Consenti da questa fonte**, poi **Installa**.
4. Se compare Google Play Protect, tocca **Altri dettagli → Installa comunque**: succede con tutte le app che non arrivano dal Play Store.

L'app si chiama **Esercizi Tennis**. La prima volta contiene gli esercizi di esempio.

## 7. Portare i dati dalla web app

Nella web app (sul telefono dove il maestro l'ha usata finora):

1. Lista **Esercizi**, scorri fino in fondo: **Esporta dati per la nuova app**. Su Android si apre la condivisione: salva il file in *File* / *Drive* o mandalo a sé stesso su WhatsApp. In alternativa **Copia i dati negli appunti** (se web app e app sono sullo stesso telefono).
2. Nell'app: **⋮ → Importa ed esporta dati → Scegli file** (oppure **Incolla**). Conferma: esercizi, sessioni e preferiti sostituiscono quelli di esempio.

La web app aggiornata con il pulsante di esportazione va ripubblicata una volta su Netlify.

## 8. Dove sono i dati e come non perderli

I dati stanno in un piccolo database sul telefono e si salvano da soli a ogni modifica: non c'è un pulsante Salva. Chi aveva già dati nella versione precedente li ritrova uguali, spostati in automatico alla prima apertura.

In **⋮ → Importa ed esporta dati** trovi **Annulla ultima importazione** quando è disponibile una copia. Puoi usarla una sola volta, anche dopo aver riaperto l’app. Prima di confermare ricorda che perderai anche le modifiche fatte dopo l’importazione.

Ogni importazione riuscita sostituisce la copia precedente. Se l’operazione fallisce, i dati e la copia restano invariati. L’app non crea più copie giornaliere. I vecchi file restano sul telefono e l’ultima copia precedente a un’importazione è ancora utilizzabile finché non importi o annulli di nuovo.

Per conservare i dati anche se cambi telefono o disinstalli l’app, salva un file fuori dal telefono da **Esporta dati → Condividi…**.

Con **Condividi…** ottieni un file JSON se non hai filmati locali oppure un file `.tennis` con i filmati inclusi. Per ripristinarlo seleziona **Scegli un file** sul telefono. I vecchi backup JSON e gli appunti contengono solo riferimenti ai video. Se mancano dei filmati, l’app ti avvisa prima della conferma.

Se compare **Recupero dati**, prova prima **Riprova a leggere i dati**. Finché l’archivio non è leggibile le modifiche sono bloccate. Se scegli di sostituirlo, l’app conserva una copia tecnica nella cartella interna `backups` per il recupero manuale. Se la copia non riesce, il ripristino si interrompe. Se compare l’avviso rosso di modifiche non salvate, toccalo per riprovare prima di chiudere l’app.

## Comandi utili

```sh
npx expo start        # avvia l'app in sviluppo
npm run typecheck     # controllo dei tipi
npm test              # test automatici in locale
npm run update:preview # pubblica un aggiornamento sull'app del maestro
```
