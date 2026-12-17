# Architecture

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

The schema, security rules and poller live in [`supabase/`](../supabase/README.md).

## Environments

![Sightline environments: Local, Dev and Prod](environments.svg)

- **Local:** your Mac. Supabase runs in Docker with seeded test data. This is what `npm run dev` uses.
- **Dev:** the hosted `sightline-dev` Supabase project, used by TestFlight builds. Polls real NWS alerts.
- **Prod:** a separate hosted project for the App Store build, created before launch.

## Repo structure

- `supabase/`: the Postgres schema and security rules (`migrations/`), the NWS poller Edge Function (`functions/`), and the seed script (`scripts/`). See [`supabase/README.md`](../supabase/README.md).
- `mobile/`: the Expo / React Native app. Inside `mobile/src/`:
  - `app/`: screens (Expo Router file-based routes).
  - `components/ui/`: the design system, matching the [Sightline Design System](https://www.figma.com/design/sn81GwWNaRzA12rlazcVZH/Sightline-Design-System?node-id=2185-2735) Figma library: `Button`, `TextField`, `SearchBar`, `FilterChip`, `Card`, `Dialog`, `BottomSheet` (the half-screen popup), `Toggle` and `EditButton`. They know nothing about floods or reports, and they style themselves with the `Palette` and `Type` tokens in `constants/theme.ts`. Use them instead of styling a `Pressable` or `TextInput` by hand.
  - `components/<feature>/`: components specific to one part of the app (`feed/`, `report/`, `profile/`, ...), such as the evidence and severity tags or the alert details sheet, built from `ui/` pieces where they fit. Screens in `app/` keep only the screen itself. Closely related components can share a file, like a set of tags or a card and its rows.
  - `hooks/`: React hooks, one per file (`use-feed.ts`, `use-auth.ts`, ...).
  - `api/`: anything that talks to Supabase, the network or device services (location, place search).
  - `context/`: React context providers.
  - `lib/`: plain TypeScript with no Supabase, Expo or React: types, enums, conversions and math, so it's easy to test and reuse.
  - `constants/`: theme colors, fonts, spacing and border widths. Lint warns on a raw number for padding, margin or gap; use a `Spacing` token (0 is fine).
