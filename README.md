# Citizen Science Flood Reporting App

## Repo structure

- `supabase/`: the Postgres schema and security rules (`migrations/`), the NWS poller Edge Function (`functions/`), and the seed script (`scripts/`). See [`supabase/README.md`](supabase/README.md).
- `mobile/`: the Expo / React Native app. Inside `mobile/src/`:
  - `app/`: screens (Expo Router file-based routes).
  - `components/ui/`: the design system, matching the [Sightline Design System](https://www.figma.com/design/sn81GwWNaRzA12rlazcVZH/Sightline-Design-System?node-id=2185-2735) Figma library: `Button`, `TextField`, `SearchBar`, `FilterChip`, `Card`, `Dialog`, `BottomSheet` (the half-screen popup), `Toggle` and `EditButton`. They know nothing about floods or reports, and they style themselves with the `Palette` and `Type` tokens in `constants/theme.ts`. Use them instead of styling a `Pressable` or `TextInput` by hand.
  - `components/<feature>/`: components specific to one part of the app (`feed/`, `report/`, `profile/`, ...), such as the evidence and severity tags or the alert details sheet, built from `ui/` pieces where they fit. Screens in `app/` keep only the screen itself. Closely related components can share a file, like a set of tags or a card and its rows.
  - `hooks/`: React hooks, one per file (`use-feed.ts`, `use-auth.ts`, ...).
  - `api/`: anything that talks to Supabase, the network or device services (location, place search).
  - `context/`: React context providers.
  - `lib/`: plain TypeScript with no Supabase, Expo or React: types, enums, conversions and math, so it's easy to test and reuse.
  - `constants/`: theme colors, fonts, spacing and border widths. Lint warns on a raw number for padding, margin or gap; use a `Spacing` token (0 is fine).

## Environments

![Sightline environments: Local, Dev and Prod](docs/environments.svg)

## Run the app locally

### One-time setup

1. **Access.** Ask the tech lead to add you to the `sandboxneu` Expo organization. Local development doesn't need a Supabase account.
2. **Node 22.** Expo won't run on older versions. The repo's `.nvmrc` pins it, so from the repo root:
   ```bash
   nvm install   # first time only
   nvm use       # in every new terminal
   ```
3. **Xcode.** Install the full Xcode app from the App Store (Command Line Tools alone aren't enough), point the command-line tools at it, and open it once so it can install its components and you can accept the license:
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   ```
4. **Docker.** Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and keep it running; local Supabase runs in it.
5. **EAS CLI** (only for installing builds on a physical iPhone):
   ```bash
   npm install -g eas-cli
   ```
6. **Setup.** From the repo root:
   ```bash
   npm run setup
   ```
   This installs the packages, starts local Supabase with test data, and builds the app on your Mac (about 10 minutes the first time).

### Every time

```bash
npm run dev
```

This starts local Supabase, an iPhone simulator and Expo, then opens the app. `Ctrl+C` stops Expo; Supabase keeps running in Docker until `npm run supabase:stop`. The app uses local Supabase, not a hosted project; browse its data in Studio at http://127.0.0.1:54423.

Good to know:
- **After a native dependency is added** (for example `react-native-maps`), rebuild the app:
  ```bash
  npm run rebuild:ios
  ```
- **No Simulator window?** On Xcode 27+ it's called **Device Hub**. The simulator may already be running in the background.
- **Physical iPhone:** run `eas login`, then `cd mobile && eas build:list --platform ios --build-profile development`, and install the latest build from its page on your phone. If every build has expired, make one with `eas build --profile development --platform ios`.

### Test data

`npm run setup` loads the test data: NWS flood alerts, and test users with community feed reports around Northeastern. The test logins are `floodwatcher`, `backbaybob` and `harborhelper`, all with password `password123`. To see the feed, move the simulator near Northeastern:

```bash
xcrun simctl location booted set 42.3399,-71.0889
```

Local Supabase keeps its data between runs. The mock alerts are dated when they're seeded, so they expire after a day or so. To reload them:

```bash
npm run seed             # test users, feed reports and mock alerts; safe to rerun
npm run supabase:reset   # wipe everything, reapply the schema, then seed
```

After `supabase:reset`, sign out and back in: the app's saved login belonged to the old database. The feed refreshes when you pull down, and alerts update on their own.

### Storybook

The design system's components (`mobile/src/components/ui/`) each have stories in `mobile/src/components/ui/stories/`, and Storybook runs inside the app, so they render with the real native components. While `npm run dev` is running, open the dev menu (tap the floating gear, or press `Cmd+D`) and choose **Toggle Storybook**. Choose it again to go back to the app; you land on the first screen again but stay signed in. In Storybook, tap the menu at the bottom to pick a story.

To open straight into Storybook, run `npm run storybook` instead. It starts only Expo and the simulator, without Supabase, which Storybook doesn't need. Release builds leave Storybook out.

## Implementing Figma designs (optional, Claude Code only)

Connect Claude Code to Figma once, and it can read exact dimensions, colors and spacing from a design instead of guessing from a screenshot. ([Figma's setup docs](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/#claude-code))

**Setup (once):**
1. `claude plugin install figma@claude-plugins-official`, then restart Claude Code.
2. Run `/mcp`, select `figma`, and click **Authenticate**. Log in to Figma in the browser window that opens and click **Allow Access**.
3. Check that it says "Connected to figma".

**Each screen:** in Figma, select the frame, right-click → **Copy link to selection**, and paste the link into Claude Code with a request like "implement this screen: `<link>`".
