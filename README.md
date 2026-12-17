# Sightline: Citizen Science Flood Reporting

An iOS app where people see active flood alerts from the National Weather Service on a map, and report flood damage they see (photos, location, severity) to a shared community feed.

For how the app, Supabase and the NWS poller fit together, the environments and the folder layout, see [Architecture](docs/architecture.md).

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
