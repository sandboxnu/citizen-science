# Sightline: Citizen Science Flood Reporting

An iOS app where people see active flood alerts from the National Weather Service on a map, and report flood damage they see (photos, location, severity) to a shared community feed.

## How it works

```mermaid
flowchart LR
    NWS["NWS API<br/>api.weather.gov"]

    subgraph Supabase
        cron["pg_cron<br/>every 5 min"] --> poller["poll-nws<br/>Edge Function"]
        db[("Postgres + PostGIS<br/>alerts, reports, profiles")]
        auth["Auth"]
        storage["Storage<br/>report photos (private)"]
    end

    app["iOS app<br/>Expo / React Native"]

    poller -- "fetch active flood alerts" --> NWS
    poller -- "save changes" --> db
    app -- "sign in" --> auth
    app -- "read alerts and feed, submit reports" --> db
    app -- "upload and view photos" --> storage
    db -. "Realtime: alerts changed" .-> app
```

- **One shared poller.** Every 5 minutes a scheduled job calls the `poll-nws` Edge Function, which fetches US flood alerts from NWS and saves only what changed. Phones never call NWS.
- **The app talks only to Supabase.** It reads alerts and the 50-mile community feed, and submits reports through one database function (`submit_report`) that checks the whole report in a single transaction.
- **Row Level Security** on every table is the access control. Report photos are private and shown through short-lived signed URLs.
- **Realtime** tells the app when alerts change, so the map updates without a refresh.

The schema, security rules and poller live in [`supabase/`](supabase/README.md).

## Environments

![Sightline environments: Local, Dev and Prod](docs/environments.svg)

- **Local:** your Mac. Supabase runs in Docker with seeded test data. This is what `npm run dev` uses.
- **Dev:** the hosted `sightline-dev` Supabase project, used by TestFlight builds. Polls real NWS alerts.
- **Prod:** a separate hosted project for the App Store build, created before launch.

## Run it locally (macOS)

### What you need

- **macOS** with the full **Xcode** app from the App Store (Command Line Tools alone aren't enough). Open it once to install its components and accept the license, then:
  ```bash
  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
  ```
- **Node 22.** The repo's `.nvmrc` pins it:
  ```bash
  nvm install   # first time only
  nvm use       # in every new terminal
  ```
- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)**, running. Local Supabase runs in it.

You don't need a Supabase account to run locally.

### First time

From the repo root:

```bash
npm run setup
```

This installs the packages, starts local Supabase and loads test data, then builds the app for the iOS Simulator. It takes about 10 minutes the first time.

### Every day

```bash
npm run dev
```

This starts local Supabase, boots an iPhone simulator, starts Expo and opens the app. Sign in as `backbaybob` with password `password123`.

- `Ctrl+C` stops Expo. Supabase keeps running in Docker; stop it with `npm run supabase:stop`.
- Browse and edit the local database in Studio: http://127.0.0.1:54423
- **After pulling a new native dependency** (the PR will say so), rebuild the app: `npm run rebuild:ios`
- **No Simulator window?** On Xcode 27+ it's called **Device Hub**, and the simulator may already be running there.
- **On your own iPhone:** run `eas login`, then `cd mobile && eas build:list --platform ios --build-profile development` and install the latest build from its page. If every build has expired, make one with `eas build --profile development --platform ios`.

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
