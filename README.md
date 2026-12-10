# Esercizi Tennis

App Android (e iPhone tramite Expo Go) per l'archivio esercizi del maestro: esercizi con schema disegnato sul campo in terra rossa, sessioni come elenchi ordinati di esercizi, preferiti, import dei dati dalla web app.

Fatta con Expo (React Native) e solo servizi gratuiti: piano Free di Expo e GitHub Actions.

## Cosa c'è

- **Esercizi**: ricerca, filtro per colpo, nuovo esercizio, modifica ed eliminazione. Ogni esercizio ha nome, colpo, livello, giocatori, materiale, obiettivo, descrizione, varianti più facile/più difficile, video facoltativo (dalla galleria o link) e schema sul campo (allievo, maestro, coni, palla, corsa, zone).
- **Sessioni**: elenchi ordinati di esercizi, senza orari né durate. Con "Aggiungi esercizi" si cercano e si scelgono più esercizi insieme, nell'ordine in cui si toccano. Si riordinano con le frecce, si rinominano, si copia l'elenco negli appunti.
- **Preferiti**: la stella nel dettaglio dell'esercizio.
- **Dati** (menu ⋮ nella schermata Esercizi): importa dalla web app o da un backup, salva un backup, controlla gli aggiornamenti.

I dati restano sul telefono. Il salvataggio passa tutto da `src/lib/storage.ts`: per collegare più avanti un database online basta sostituire quel file.

## 1. Primo avvio sul Mac

Serve Node.js 22 o più recente (da [nodejs.org](https://nodejs.org), versione LTS).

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

1. Crea un account gratuito su [expo.dev/signup](https://expo.dev/signup). Non serve la carta di credito.
2. Nel Terminale, nella cartella del progetto:

   ```sh
   npx eas-cli@latest login
   npx eas-cli@latest init
   npx eas-cli@latest update:configure
   ```

   `init` crea il progetto su expo.dev; `update:configure` aggiunge in `app.json` l'indirizzo degli aggiornamenti. Rispondi sì alle domande.
3. Salva le modifiche su GitHub:

   ```sh
   git add app.json eas.json
   git commit -m "Collega il progetto a Expo"
   git push
   ```

## 4. Aggiornamento automatico a ogni commit

1. Su [expo.dev/settings/access-tokens](https://expo.dev/settings/access-tokens) crea un token (nome: `github`) e copialo.
2. Su GitHub, nel repository: **Settings → Secrets and variables → Actions → New repository secret**. Nome `EXPO_TOKEN`, valore il token copiato.

Da qui in poi, ogni commit su `main` pubblica l'aggiornamento (workflow *Aggiorna l'app* nella scheda **Actions**). L'app del maestro lo scarica da sola quando viene aperta e lo mostra dall'apertura successiva; in **⋮ → Importa ed esporta dati → Controlla ora** si applica subito.

Gli aggiornamenti automatici valgono per le modifiche all'app (schermate, testi, logica). Se si aggiunge una libreria con codice nativo o si cambia la `version` in `app.json`, serve una nuova build (punto 5) da reinstallare.

## 5. Creare l'APK per il maestro

```sh
npx eas-cli@latest build --platform android --profile preview
```

La build gira sui server di Expo (piano gratuito: fino a 15 build Android al mese, in coda a bassa priorità, quindi può volerci un po'). Alla domanda sul keystore rispondi sì: Expo lo genera e lo conserva. Alla fine il terminale mostra un link e un QR code per scaricare l'APK; lo trovi anche su expo.dev, nella pagina *Builds* del progetto.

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

## Comandi utili

```sh
npx expo start        # avvia l'app in sviluppo
npm run typecheck     # controllo dei tipi
npm run update:preview # pubblica a mano un aggiornamento
```
