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
- **Import from the old web app** and JSON **backups** (⋮ → Importa ed esporta dati)
- **Over-the-air updates** with EAS Update, applied on the next launch

All data is stored on the phone, so the app works offline on court. Storage goes through
[`src/lib/storage.ts`](src/lib/storage.ts) only, so an online database can replace it later.

## Tech stack

- Expo SDK 58, React Native, TypeScript
- `expo-router` for navigation
- `react-native-paper` (Material 3) for the UI, with a clay-red theme, light and dark
- `react-native-svg` for the court
- `@react-native-async-storage/async-storage` for local storage
- `expo-updates` for over-the-air updates

## Project layout

| Path | Contents |
| --- | --- |
| `src/app/` | Screens (expo-router): tabs, drill detail and editor, session, drill picker, data |
| `src/components/` | Court drawing and editor, lists, dialogs, tabs |
| `src/lib/` | Types, storage, import and export, theme, sample data |
| `docs/GUIDA.md` | Step-by-step guide (in Italian): emulator, Expo account, APK, installing on the phone |

## Development

```bash
npm install
npx expo start        # then scan the QR code with Expo Go, or press "a" for the Android emulator
npm run lint
npm run typecheck
```

Release APK (built on Expo's servers, free plan):

```bash
npx eas-cli@latest build --platform android --profile preview
```

Publish an update to the installed app:

```bash
npm run update:preview
```

The first-time setup (Expo account, `eas init`, `eas update:configure`) is described in
[docs/GUIDA.md](docs/GUIDA.md).
