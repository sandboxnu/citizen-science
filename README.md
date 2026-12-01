# Citizen Science Flood Reporting App

## Repo structure

- `firebase/`: Firestore and Storage security rules, Cloud Functions (`functions/`), and seed scripts (`functions/scripts/`).
- `mobile/`: the Expo / React Native app.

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
   This installs the packages (repo root, `mobile/` and `firebase/functions/`), picks an iOS simulator you already have, and builds the app's dev client on your Mac. The build takes about 10 minutes the first time. If you have no usable simulator, it asks whether to download one (~8 GB); see [Which iOS version](#which-ios-version) below.

### Every time

```bash
npm run dev
```

This starts everything and stops it all on `Ctrl+C`:
- **Firebase emulators**: a local, isolated Firestore, Auth, Storage and Functions, seeded with mock flood alerts. The app talks to these, not the real project. Browse the data and logs at http://127.0.0.1:4000.
- **iOS Simulator**: boots an iPhone simulator on the newest iOS version you have that works (see [Which iOS version](#which-ios-version)).
- **Expo**: starts the dev server and opens the app on the simulator.

It starts in seconds and never builds anything; if the dev client is missing, it tells you to run `npm run setup`. It only asks to download a simulator (iOS 26.1, ~8 GB) if you don't have one that works. If you say no but have an older or newer one to fall back on, it remembers that until your installed simulators change; with nothing to fall back on, it asks every time.

To start the emulators and Expo without touching the simulator, for example to open the app yourself in a dev client:

```bash
npm run dev:no-sim
```

Good to know:
- <a id="which-ios-version"></a>**Which iOS version:** iOS 18 to 26.4, or 27 and later. iOS 26.5 to 26.x is skipped: on those, Firestore silently fails to connect to the local emulator ([firebase-ios-sdk#16406](https://github.com/firebase/firebase-ios-sdk/issues/16406)), so nothing loads. If none of yours work, you're offered iOS 26.1. `npm run setup` always asks again, even if you said no before.
- **After a native dependency is added** (for example `react-native-maps`), rebuild the dev client, or screens that use it will crash:
  ```bash
  npm run setup -- --rebuild
  ```
- **No Simulator window?** Xcode 27 doesn't include the Simulator app, so the simulator runs in the background. The app still runs; you just need something else to see the screen, such as Claude Code's simulator panel.
- **Slow first request after idling:** after about a minute without Firestore activity, the next request can hang for ~90 seconds while the iOS SDK reconnects to the emulator. It's fast again afterwards. This is the emulator connection, not app code.
- **Physical iPhone:** install a dev client from EAS instead. Run `eas login`, then `cd mobile && eas build:list --platform ios --build-profile development`, open the latest build's page on your phone (or scan its QR code) and tap Install. Then open it and pick the running server. If every build has expired, publish a new one with `eas build --profile development --platform ios`.

### Test data

The map's flood alerts are seeded automatically. To change them while `npm run dev` is running:

```bash
npm run seed:client-mock   # client's predicted flood boundaries -> hazard_zones
npm run seed:nws-mock      # NWS flood alerts -> nws_alerts
npm run seed:clear         # empty hazard_zones and nws_alerts (users are kept)
```

For the community feed, add test users and reports around Northeastern, then move the simulator there:

```bash
npm run seed:reports                                 # prints the test logins
xcrun simctl location booted set 42.3399,-71.0889
```

Rerunning `seed:reports` replaces all reports. For a full reset, restart `npm run dev`. More detail in [`firebase/README.md`](firebase/README.md#seed-data).

## Implementing Figma designs (optional, Claude Code only)

Connect Claude Code to Figma once, and it can read exact dimensions, colors and spacing from a design instead of guessing from a screenshot. ([Figma's setup docs](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/#claude-code))

**Setup (once):**
1. `claude plugin install figma@claude-plugins-official`, then restart Claude Code.
2. Run `/mcp`, select `figma`, and click **Authenticate**. Log in to Figma in the browser window that opens and click **Allow Access**.
3. Check that it says "Connected to figma".

**Each screen:** in Figma, select the frame, right-click → **Copy link to selection**, and paste the link into Claude Code with a request like "implement this screen: `<link>`".
