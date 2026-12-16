# Citizen Science Flood Reporting App

## Repo structure

- `firebase/`: Firestore and Storage security rules, Cloud Functions (`functions/`), and seed scripts (`functions/scripts/`).
- `mobile/`: the Expo / React Native app. Inside `mobile/src/`:
  - `app/`: screens (Expo Router file-based routes).
  - `components/ui/`: the design system, matching the [Sightline Design System](https://www.figma.com/design/sn81GwWNaRzA12rlazcVZH/Sightline-Design-System?node-id=2185-2735) Figma library: `Button`, `TextField`, `SearchBar`, `FilterChip`, `Card`, `Dialog`, `BottomSheet` (the half-screen popup), `Toggle` and `EditButton`. They know nothing about floods or reports, and they style themselves with the `Palette` and `Type` tokens in `constants/theme.ts`. Use them instead of styling a `Pressable` or `TextInput` by hand.
  - `components/<feature>/`: components specific to one part of the app (`feed/`, `report/`, `profile/`, ...), such as the evidence and severity tags or the alert details sheet, built from `ui/` pieces where they fit. Screens in `app/` keep only the screen itself. Closely related components can share a file, like a set of tags or a card and its rows.
  - `hooks/`: React hooks, one per file (`use-feed.ts`, `use-auth.ts`, ...).
  - `api/`: anything that talks to Firebase, the network or device services (location, place search).
  - `context/`: React context providers.
  - `lib/`: plain TypeScript with no Firebase, Expo or React: types, enums, conversions and math, so it's easy to test and reuse.
  - `constants/`: theme colors, fonts, spacing and border widths. Lint warns on a raw number for padding, margin or gap; use a `Spacing` token (0 is fine).

## Environments

![Sightline environments: Local, Dev and Prod](docs/environments.svg)

## Run the app locally

### One-time setup

1. **Access.** Ask the tech lead to add you to the `citizen-science-platform` Firebase project and the `sandboxneu` Expo organization.
2. **Node 22.** Expo and the Firebase CLI won't run on older versions. The repo's `.nvmrc` pins it, so from the repo root:
   ```bash
   nvm install   # first time only
   nvm use       # in every new terminal
   ```
3. **Xcode.** Install the full Xcode app from the App Store (Command Line Tools alone aren't enough), point the command-line tools at it, and open it once so it can install its components and you can accept the license:
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   ```
4. **CLIs:**
   ```bash
   npm install -g firebase-tools eas-cli
   firebase login
   ```
5. **Setup.** From the repo root:
   ```bash
   npm run setup
   ```
   This installs the packages and builds the app on your Mac (about 10 minutes the first time).

### Every time

```bash
npm run dev
```

This starts the Firebase emulators, an iPhone simulator and Expo, then opens the app. `Ctrl+C` stops it all. The app uses the local emulators, not the real Firebase project; browse their data at http://127.0.0.1:4000.

Good to know:
- **After a native dependency is added** (for example `react-native-maps`), rebuild the app:
  ```bash
  npm run rebuild:ios
  ```
- **iOS version:** use iOS 18 to 26.4, or 27+. On 26.5 to 26.x the app can't reach the Firestore emulator ([firebase-ios-sdk#16406](https://github.com/firebase/firebase-ios-sdk/issues/16406)). If you have none that work, setup offers to download iOS 26.1.
- **No Simulator window?** On Xcode 27+ it's called **Device Hub**. The simulator may already be running in the background.
- **Slow request after idling:** after about a minute idle, the next Firestore request can hang for ~90 seconds. It's the emulator connection, not app code.
- **Physical iPhone:** run `eas login`, then `cd mobile && eas build:list --platform ios --build-profile development`, and install the latest build from its page on your phone. If every build has expired, make one with `eas build --profile development --platform ios`.

### Test data

`npm run dev` seeds all the test data when the emulators start: the client's flood boundaries, NWS flood alerts, and test users with community feed reports around Northeastern. The test logins are `floodwatcher`, `backbaybob` and `harborhelper`, all with password `password123`. To see the feed, move the simulator near Northeastern:

```bash
xcrun simctl location booted set 42.3399,-71.0889
```

The emulators keep no data between runs, so each `npm run dev` starts from the same seed. To reseed while it's running:

```bash
npm run seed               # everything below
npm run seed:client-mock   # client's predicted flood boundaries -> hazard_zones
npm run seed:nws-mock      # NWS flood alerts -> nws_alerts
npm run seed:reports       # test users and feed reports (replaces all reports)
npm run seed:clear         # empty hazard_zones and nws_alerts (users are kept)
```

The app picks up new data without a restart: pull down on the feed, and reload the app (Cmd+R) for new flood boundaries. Alerts update on their own. More detail in [`firebase/README.md`](firebase/README.md#seed-data).

### Storybook

The design system's components (`mobile/src/components/ui/`) each have stories in `mobile/src/components/ui/stories/`, and Storybook runs inside the app, so they render with the real native components. While `npm run dev` is running, open the dev menu (tap the floating gear, or press `Cmd+D`) and choose **Toggle Storybook**. Choose it again to go back to the app; you land on the first screen again but stay signed in. In Storybook, tap the menu at the bottom to pick a story.

To open straight into Storybook, run `npm run storybook` instead. It starts only Expo and the simulator, without the Firebase emulators, which Storybook doesn't need. Release builds leave Storybook out.

## Implementing Figma designs (optional, Claude Code only)

Connect Claude Code to Figma once, and it can read exact dimensions, colors and spacing from a design instead of guessing from a screenshot. ([Figma's setup docs](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/#claude-code))

**Setup (once):**
1. `claude plugin install figma@claude-plugins-official`, then restart Claude Code.
2. Run `/mcp`, select `figma`, and click **Authenticate**. Log in to Figma in the browser window that opens and click **Allow Access**.
3. Check that it says "Connected to figma".

**Each screen:** in Figma, select the frame, right-click → **Copy link to selection**, and paste the link into Claude Code with a request like "implement this screen: `<link>`".
