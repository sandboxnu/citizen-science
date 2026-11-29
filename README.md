# Citizen Science Flood Reporting App

## Repo structure

- `firebase/` — Firestore/Storage security rules, Cloud Functions (`functions/`), seed script (`scripts/seed.ts`).
- `mobile/` — the Expo/React Native app.

## Environments

![Sightline environments: Local, Dev and Prod](docs/environments.svg)

## Get a test version running

### 1. One-time setup

1. Get added as a Firebase project member (`citizen-science-platform`) and as a member of the `sandboxneu` Expo organization — ask the tech lead.
2. Use Node 22. Expo and the Firebase CLI both refuse to run on older versions, and the repo's `.nvmrc` pins the version, so from the repo root:
   ```bash
   nvm install   # first time only
   nvm use       # every new terminal
   ```
   Install dependencies:
   ```bash
   npm install                          # repo root
   cd firebase/functions && npm install
   cd ../../mobile && npm install
   ```
3. Install the CLIs and log in:
   ```bash
   npm install -g firebase-tools eas-cli
   firebase login
   eas login
   ```
4. **iOS Simulator only:** install the full Xcode app from the App Store (Command Line Tools alone aren't enough), then:
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   ```
   Open Xcode.app once manually after that (`Cmd+Space` → "Xcode" → enter) — let it install additional components and accept the license. Verify with `xcode-select -p` (should print `/Applications/Xcode.app/Contents/Developer`).

   **Use an iOS 26.1 simulator.** On iOS 26.5+ Firestore silently fails to connect to the local emulator ([firebase-ios-sdk#16406](https://github.com/firebase/firebase-ios-sdk/issues/16406)) — no data loads and no error is shown. Until that's fixed, install the 26.1 runtime (~8 GB) and create a simulator on it:
   ```bash
   xcodebuild -downloadPlatform iOS -buildVersion 26.1 -architectureVariant arm64
   xcrun simctl create "iPhone 17 Pro (iOS 26.1)" "iPhone 17 Pro" com.apple.CoreSimulator.SimRuntime.iOS-26-1
   ```
   Boot it (Simulator app → File → Open Simulator) before step 5 and `npm run dev`, so the dev client installs and opens there.
5. Install the dev-client build on your simulator/device — **required once** before `npm run dev` will have anything to launch (redo this if you ever erase the simulator or set up on a new machine):
   ```bash
   cd mobile && eas build:run --platform ios
   ```
   **Also redo this whenever a native dependency is added** (e.g. `react-native-maps`) — your installed dev client won't include it, and screens using it will crash. Someone first publishes a new build with `eas build --profile development --platform ios`, then everyone re-runs the command above to install it.

   **Or build it on your Mac instead (iOS Simulator only).** EAS deletes simulator builds after a while, so `eas build:run` can show every build as expired. This one command covers the simulator part of step 4 and all of step 5, with no EAS build needed:
   ```bash
   npm run ios:setup               # repo root; first run downloads iOS 26.1 (~8 GB) and builds (~10 min)
   npm run ios:setup -- --rebuild  # after a native dependency is added
   ```
   It creates and boots an `iPhone 17 Pro (iOS 26.1)` simulator, builds the dev client, and installs it. Later runs reuse the build and just boot the simulator, so run it before `npm run dev` whenever the simulator isn't open.

### 2. Run it

From the repo root:
```bash
npm run dev
```
Starts the Firebase emulator (local, isolated Firestore/Auth/Storage/Functions) and the Expo dev server together, and automatically boots the simulator and launches the app you installed in step 5 — no manual step needed. It connects to the local emulator, not the real hosted project. `Ctrl+C` stops both.

Emulator UI (data + logs) while running: `http://127.0.0.1:4000`.

### 3. Seeding

`npm run dev` seeds the emulator automatically with mock NWS flood alerts around Northeastern (the map's default location) and across the US. The app only reads NWS alerts for now. To change what's on the map while it's running, from the repo root:

```bash
npm run seed:client-mock   # client's predicted flood boundaries -> hazard_zones
npm run seed:nws-mock      # NWS flood alerts -> nws_alerts
npm run seed:clear         # empty hazard_zones and nws_alerts
```

`seed:clear` doesn't touch users. For a full reset, restart `npm run dev`. More detail in [`firebase/README.md`](firebase/README.md#seed-data).

For the community feed, seed test users and reports while `npm run dev` is running:

```bash
npm run seed:reports   # 3 test users + 25 reports within 50 mi of Northeastern, 3 outside it
```

It prints the test usernames and password to sign in with. Reports are near Northeastern, so set the simulator's location there (**Features → Location → Custom Location**, `42.3399, -71.0889`) or run `xcrun simctl location booted set 42.3399,-71.0889`. Rerunning replaces all reports.

**Known emulator quirk (iOS Simulator):** after about a minute with no Firestore activity, the next request can hang for ~90 seconds before the SDK reconnects (the feed shows a spinner, then loads). Everything is fast again afterwards. It's the iOS SDK's connection to the local emulator, not app code; pull to refresh again or wait it out.

## Implementing Figma designs (optional, Claude Code only)

Reference: https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/#claude-code

If you're using Claude Code to implement a screen from Figma, connect it to your Figma account once so it can pull exact dimensions/colors/spacing instead of guessing from screenshots.

### One-time setup

1. Install the plugin: `claude plugin install figma@claude-plugins-official`
2. Restart Claude Code
3. Run `/mcp`, select `figma`, click **Authenticate** — a browser window opens for Figma login, click **Allow Access** there
4. Confirm it says "Connected to figma"

The browser is only used for that one-time login. After this, you're done setting up — no need to repeat it for future screens.

### Using it (every time you implement a screen)

This part does **not** happen in the browser — it happens entirely in your Claude Code chat:

1. In Figma (browser or desktop app), click the specific frame you want implemented to select it
2. Right-click → **Copy link to selection**
3. Switch back to **Claude Code** and paste that link into the chat, e.g. "implement this screen: `<link>`"

Claude reads the exact design data from that link (dimensions, colors, spacing, layer structure) rather than guessing from a screenshot.
