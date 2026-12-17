# Tennis Coach

A drill library for a tennis coach, for Android (and iPhone through Expo Go), built with Expo / React Native.
The app UI is in Italian; the code and docs are in English.

## Features

- **Drills** with stroke, level, players, equipment, goal, description, easier and harder variants
  and an optional video (from the gallery or a link)
- **Court schemes** drawn with a finger on a clay court: students, coach, cones, ball paths,
  movements and target zones, with undo
- **Search and stroke filters**, drills grouped by stroke
- **Sessions** as ordered lists of drills (no times or durations): add several drills at once in
  the order they are tapped, reorder, rename, copy the list to the clipboard
- **Add to a session** straight from a drill's detail screen
- **Favorites**
- **Import from the old web app** and **backups** (JSON or portable `.tennis` files including videos) (⋮ → Importa ed esporta dati)
- **Undo last import** from the data screen. Each successful import replaces the previous undo.
  Undo restores the entire pre-import state once, including favorites and session order.
- **Over-the-air updates** with EAS Update, published from GitHub Actions on every push and applied on the next launch

All data is stored on the phone, so the app works offline on court, in a SQLite database
(`tennis-coach.db`, tables `drills`, `sessions`, `session_items`, `favorites`, `meta`; schema versioned
with `PRAGMA user_version`). Edits update changed rows and affected lists in a single transaction shortly after a change
and right away when the app goes to the background. Data saved by versions up to 1.2.0 in AsyncStorage
is moved over automatically on first launch. Storage goes through [`src/lib/storage.ts`](src/lib/storage.ts)
on mobile and `storage.web.ts` (AsyncStorage) on the web.

If a read fails, editing stays locked until a successful retry or explicit recovery.
Imports flush pending edits and validate the undo copy. SQLite commits the copy in
`meta.import_undo` together with the imported data. Web stores both in a single AsyncStorage
value. Undo consumes the copy in the same write as the restore. A failed operation leaves
both intact. Older backup files stay on disk. Only the latest pre-import copy is eligible
until the first new import or undo. Recovery preserves unreadable data separately for manual inspection.

On mobile, shared files with videos use a TC01 header and stream media in chunks.
Clipboard and undo copies refer to local clips, retained while referenced by the current
data, the undo copy or a legacy backup.

## Tech stack

- Expo SDK 58, React Native, TypeScript
- `expo-router` for navigation
- Apple "Liquid Glass" style UI (large titles, rounded grouped lists, floating glass tab bar and buttons,
  action sheets) built in `src/components/ui.tsx`, with a clay-red tint, light and dark; Inter font and Ionicons
- `expo-blur` for the frosted glass (on Android the content behind is wrapped in a `BlurTargetView`)
- `react-native-paper` only as the theme provider
- `react-native-svg` for the court
- `expo-sqlite` for local storage (AsyncStorage only for the web preview and the one-time migration)
- `expo-updates` for over-the-air updates
- Native modules installed ahead of time so future features ship as updates, without a new APK:
  `expo-calendar`, `expo-notifications`, `expo-print`, `expo-media-library`, `expo-image`,
  `expo-secure-store`, `expo-web-browser`, `expo-crypto`, `expo-device`,
  `react-native-gesture-handler`, `react-native-reanimated`, `react-native-webview`.
  Their permissions are declared in `app.json` and only asked when a feature needs them.
  Adding any other native module needs a new APK: bump `version` in `app.json` first.

## Project layout

| Path | Contents |
| --- | --- |
| `src/app/` | Screens (expo-router): tabs, drill detail and editor, session, drill picker, data |
| `src/components/` | Court drawing and editor, lists, dialogs, tabs, shared UI kit (`ui.tsx`) |
| `src/lib/` | Types, storage, import and export, theme, sample data |
| `docs/GUIDA.md` | Step-by-step guide (in Italian): emulator, Expo account, APK, installing on the phone |

## Development

```bash
npm install
npx expo start        # then scan the QR code with Expo Go, or press "a" for the Android emulator
npm run lint
npm run typecheck
npm test              # Node 22.13+ with node:sqlite, no emulator required
```

Release APK (built on Expo's servers, free plan):

```bash
npx eas-cli@latest build --platform android --profile preview
```

Publish an update to the installed app by hand:

```bash
npm run update:preview
```

GitHub Actions does the same without a computer:

- [`update.yml`](.github/workflows/update.yml) publishes an EAS Update on every push to `main`
- [`build-apk.yml`](.github/workflows/build-apk.yml) starts an APK build on Expo's servers (run it from the Actions tab)
- [`publish-apk.yml`](.github/workflows/publish-apk.yml) checks the latest Expo APK and publishes it as a GitHub Release ([download link](https://github.com/lorenzo-milanese/tennis-coach-app/releases/latest/download/esercizi-tennis.apk))

Both need the `EXPO_TOKEN` repository secret.

The first-time setup (Expo account, project link, `EXPO_TOKEN`) is described in
[docs/GUIDA.md](docs/GUIDA.md).
