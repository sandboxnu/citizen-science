# Supabase

## Local

Needs Docker Desktop running.

```bash
npm run supabase:start   # local Postgres, Auth, Storage and Edge Functions (npm run dev does this too)
npm run seed             # test users, feed reports and mock NWS alerts (safe to rerun)
npm run supabase:reset   # wipe, reapply migrations, reseed
npm run supabase:stop
```

Test users: `floodwatcher`, `backbaybob`, `harborhelper`, password `password123`.

Studio: http://127.0.0.1:54423. Local ports are 54421–54427 so this can run next to another local Supabase project.

The NWS poll doesn't run locally; the app shows the seeded mock alerts. To poll once by hand:

```bash
curl -X POST http://127.0.0.1:54421/functions/v1/poll-nws \
  -H "apikey: $(npx supabase status -o json | node -pe 'JSON.parse(require("fs").readFileSync(0)).SECRET_KEY')" \
  -H "Content-Type: application/json" -d '{"area":"US"}'
```

## Schema changes

Add a migration with `npx supabase migration new <name>` and run `npm run supabase:reset`. Never edit a migration
that's been pushed to a hosted project.

Then regenerate the app's database types and commit the result; CI fails if they're out of date:

```bash
npm run gen:types   # writes mobile/src/lib/database.types.ts from the local database
```

## Hosted project setup

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
npx supabase functions deploy poll-nws
```

Then turn on the 5-minute NWS poll from the project's SQL editor:

```sql
select vault.create_secret('https://<project-ref>.supabase.co/functions/v1/poll-nws', 'poll_nws_url');
select vault.create_secret('<secret key, sb_secret_...>', 'poll_nws_key');
```

It polls MA. To change the state: `npx supabase secrets set NWS_AREA=XX`.
