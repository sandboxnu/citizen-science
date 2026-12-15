-- Initial schema, ported from firebase/firestore.rules and storage.rules.
--
-- Access model: RLS is on for every table, and anon/authenticated get only the grants listed at the bottom.
-- Reports are written only through submit_report(), so a report, its concerns and photos land in one transaction.
-- NWS data is written only with the service role (the poller and seed scripts).

create extension if not exists postgis with schema extensions;

-- Helpers that the Data API must not expose.
create schema if not exists private;

-- ---------------------------------------------------------------------------------------------------------------------
-- Types. Values match the keys the app already uses (mobile/src/lib/reports.ts).
-- ---------------------------------------------------------------------------------------------------------------------

create type public.disaster_type as enum ('flooding', 'earthquake', 'forest_fire');

-- Where a location or time came from: the photo's metadata, the device at upload, or the user.
create type public.value_source as enum ('photo', 'current', 'edited');

-- 'during': one observation submitted while the disaster is happening. 'post': up to 20 concerns afterwards.
create type public.report_kind as enum ('during', 'post');

create type public.concern_type as enum (
  'high_waterline',
  'standing_water',
  'impassable_roadway',
  'building_water_damage',
  'infrastructure_damage',
  'crop_damage',
  'power_utility_damage',
  'submerged_vehicle',
  'other'
);

-- ---------------------------------------------------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------------------------------------------------

-- Email lives on auth.users. Created by private.handle_new_user() from the sign-up metadata.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 100),
  last_name text check (char_length(last_name) <= 100),
  username text not null check (char_length(username) between 1 and 50),
  created_at timestamptz not null default now()
);

-- Replaces the Firestore `usernames` collection: usernames are unique ignoring case.
create unique index profiles_username_key on public.profiles (lower(username));

alter table public.profiles enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Users update their own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Sign up with supabase.auth.signUp({ options: { data: { first_name, last_name, username } } }).
-- A missing or taken username fails the sign-up, so the app should check is_username_available() first.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, last_name, username)
  values (
    new.id,
    trim(new.raw_user_meta_data ->> 'first_name'),
    nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''),
    trim(new.raw_user_meta_data ->> 'username')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Lets a signed-out user sign in by username: returns the account's email, or null. One exact username at a time,
-- the same exposure as the Firestore `usernames` lookup.
create function public.email_for_username(name text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.username) = lower(trim(name));
$$;

create function public.is_username_available(name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.profiles p where lower(p.username) = lower(trim(name)));
$$;

-- Alerts a user has opened, keyed by NWS alert id. No foreign key: alerts can be deleted while read state stays.
create table public.read_alerts (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  alert_id text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, alert_id)
);

alter table public.read_alerts enable row level security;

create policy "Users read their own read state" on public.read_alerts
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Users mark alerts read for themselves" on public.read_alerts
  for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Copied from the profile at submit, as on Firestore: other users can't read profiles, and an old post keeps the
  -- name it was posted under.
  username text not null,
  kind public.report_kind not null,
  disaster_type public.disaster_type not null,
  -- Reverse-geocoded once on submit; the device geocoder is rate-limited.
  place_name text check (char_length(place_name) between 1 and 100),
  -- Where the report shows in the feed: its first concern's location.
  location extensions.geography (point, 4326) not null,
  created_at timestamptz not null default now()
);

create index reports_location_idx on public.reports using gist (location);
create index reports_created_at_idx on public.reports (created_at desc, id desc);

-- A during report has exactly one concern, with no type or damage rating.
create table public.concerns (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  position smallint not null check (position between 0 and 19),
  type public.concern_type,
  -- What the user typed for 'other' evidence, stored as typed.
  custom_label text check (char_length(custom_label) between 1 and 100),
  location extensions.geography (point, 4326) not null,
  location_source public.value_source not null,
  observed_at timestamptz not null,
  observed_at_source public.value_source not null,
  damage_rating smallint check (damage_rating between 1 and 5),
  description text check (char_length(description) <= 2000),
  unique (report_id, position),
  check (custom_label is null or type = 'other')
);

create table public.concern_photos (
  id uuid primary key default gen_random_uuid(),
  concern_id uuid not null references public.concerns (id) on delete cascade,
  position smallint not null check (position between 0 and 19),
  -- Path in the report-photos bucket: {user_id}/{file}.
  storage_path text not null,
  location extensions.geography (point, 4326) not null,
  unique (concern_id, position)
);

alter table public.reports enable row level security;
alter table public.concerns enable row level security;
alter table public.concern_photos enable row level security;

-- Every signed-in user reads every report: they make up the community feed. Reports are immutable.
create policy "Signed-in users read reports" on public.reports for select to authenticated using (true);
create policy "Signed-in users read concerns" on public.concerns for select to authenticated using (true);
create policy "Signed-in users read report photos" on public.concern_photos for select to authenticated using (true);

create function private.to_point(value jsonb)
returns extensions.geography
language plpgsql
immutable
set search_path = ''
as $$
declare
  lat double precision := (value ->> 'latitude')::double precision;
  lng double precision := (value ->> 'longitude')::double precision;
begin
  if lat is null or lng is null or lat not between -90 and 90 or lng not between -180 and 180 then
    raise exception 'invalid location: %', value using errcode = '22023';
  end if;
  return extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography;
end;
$$;

-- Submits a report with its concerns and photos in one transaction. Photos must already be uploaded to the
-- report-photos bucket under the caller's folder. Returns the new report's id.
--
-- payload: {
--   kind: 'during' | 'post', disaster_type, place_name?,
--   concerns: [{ type?, custom_label?, latitude, longitude, location_source, observed_at, observed_at_source,
--                damage_rating?, description?, photos: [{ storage_path, latitude, longitude }] }]
-- }
create function public.submit_report(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  report_kind public.report_kind := (payload ->> 'kind')::public.report_kind;
  concerns jsonb := payload -> 'concerns';
  concern jsonb;
  concern_position int;
  photo jsonb;
  photo_position int;
  new_report_id uuid;
  new_concern_id uuid;
  author text;
begin
  if uid is null then
    raise exception 'must be signed in to submit a report' using errcode = '42501';
  end if;

  select p.username into author from public.profiles p where p.id = uid;
  if author is null then
    raise exception 'your account has no profile' using errcode = '42501';
  end if;

  if jsonb_typeof(concerns) is distinct from 'array' or jsonb_array_length(concerns) not between 1 and 20 then
    raise exception 'a report needs 1 to 20 concerns' using errcode = '22023';
  end if;
  if report_kind = 'during' and jsonb_array_length(concerns) <> 1 then
    raise exception 'a during-disaster report has exactly one observation' using errcode = '22023';
  end if;

  insert into public.reports (user_id, username, kind, disaster_type, place_name, location)
  values (
    uid,
    author,
    report_kind,
    (payload ->> 'disaster_type')::public.disaster_type,
    nullif(trim(payload ->> 'place_name'), ''),
    private.to_point(concerns -> 0)
  )
  returning id into new_report_id;

  for concern, concern_position in
    select value, ordinality - 1 from jsonb_array_elements(concerns) with ordinality
  loop
    if report_kind = 'post' and concern ->> 'type' is null then
      raise exception 'concern % has no type', concern_position using errcode = '22023';
    end if;
    if jsonb_typeof(concern -> 'photos') is distinct from 'array' or jsonb_array_length(concern -> 'photos') > 20 then
      raise exception 'concern % needs a photos list of at most 20', concern_position using errcode = '22023';
    end if;

    insert into public.concerns (
      report_id, position, type, custom_label, location, location_source,
      observed_at, observed_at_source, damage_rating, description
    )
    values (
      new_report_id,
      concern_position,
      (concern ->> 'type')::public.concern_type,
      nullif(trim(concern ->> 'custom_label'), ''),
      private.to_point(concern),
      (concern ->> 'location_source')::public.value_source,
      (concern ->> 'observed_at')::timestamptz,
      (concern ->> 'observed_at_source')::public.value_source,
      (concern ->> 'damage_rating')::smallint,
      nullif(trim(concern ->> 'description'), '')
    )
    returning id into new_concern_id;

    for photo, photo_position in
      select value, ordinality - 1 from jsonb_array_elements(concern -> 'photos') with ordinality
    loop
      if photo ->> 'storage_path' is null or split_part(photo ->> 'storage_path', '/', 1) <> uid::text then
        raise exception 'photos must be uploaded to your own folder' using errcode = '42501';
      end if;
      insert into public.concern_photos (concern_id, position, storage_path, location)
      values (new_concern_id, photo_position, photo ->> 'storage_path', private.to_point(photo));
    end loop;
  end loop;

  return new_report_id;
end;
$$;

-- One page of the community feed: reports within radius_m of (lat, lng), newest first, with their concerns and
-- photos nested. Pass the last row's created_at as `before` for the next page.
create function public.feed_reports(
  lat double precision,
  lng double precision,
  radius_m double precision,
  before timestamptz default null,
  page_size int default 20
)
returns table (
  id uuid,
  user_id uuid,
  username text,
  kind public.report_kind,
  disaster_type public.disaster_type,
  place_name text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz,
  concerns jsonb
)
language sql
stable
set search_path = ''
as $$
  select
    r.id,
    r.user_id,
    r.username,
    r.kind,
    r.disaster_type,
    r.place_name,
    extensions.st_y(r.location::extensions.geometry),
    extensions.st_x(r.location::extensions.geometry),
    r.created_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'type', c.type,
            'custom_label', c.custom_label,
            'latitude', extensions.st_y(c.location::extensions.geometry),
            'longitude', extensions.st_x(c.location::extensions.geometry),
            'location_source', c.location_source,
            'observed_at', c.observed_at,
            'observed_at_source', c.observed_at_source,
            'damage_rating', c.damage_rating,
            'description', c.description,
            'photos', coalesce(
              (
                select jsonb_agg(
                  jsonb_build_object(
                    'storage_path', ph.storage_path,
                    'latitude', extensions.st_y(ph.location::extensions.geometry),
                    'longitude', extensions.st_x(ph.location::extensions.geometry)
                  )
                  order by ph.position
                )
                from public.concern_photos ph
                where ph.concern_id = c.id
              ),
              '[]'::jsonb
            )
          )
          order by c.position
        )
        from public.concerns c
        where c.report_id = r.id
      ),
      '[]'::jsonb
    )
  from public.reports r
  where extensions.st_dwithin(
      r.location,
      extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography,
      radius_m
    )
    and (before is null or r.created_at < before)
  order by r.created_at desc, r.id desc
  limit least(greatest(page_size, 1), 50);
$$;

-- ---------------------------------------------------------------------------------------------------------------------
-- Map data, written only with the service role. The app reads nws_alerts; nws_zones and nws_alert_zones are the
-- poller's.
--
-- Each poll fetches /alerts/active (one request), downloads outlines for zones not yet in nws_zones, then calls
-- sync_nws_alerts(), which saves the alerts, links them to their zones and marks alerts that left the feed inactive.
-- ---------------------------------------------------------------------------------------------------------------------

-- NWS flood alerts. The columns the app filters or shows; the full NWS properties are kept in `properties`.
create table public.nws_alerts (
  id text primary key,
  event text not null,
  message_type text not null,
  severity text not null,
  sent timestamptz not null,
  effective timestamptz,
  onset timestamptz,
  ends timestamptz,
  expires timestamptz,
  area_desc text,
  description text,
  instruction text,
  -- The boundary to draw: NWS's polygon, or for alerts issued by zone (most Flood Watches) their zones merged.
  geometry extensions.geometry (geometry, 4326),
  -- The event this message belongs to, from its VTEC code (office.phenomenon.significance.number.year, e.g.
  -- KBOX.FL.W.0012.2026). An alert's updates share it. Null for alerts without VTEC.
  event_key text,
  -- Earlier messages this one updates or cancels.
  "references" jsonb not null default '[]',
  properties jsonb not null default '{}',
  -- The state the poller fetched this alert for. Null for seeded mock alerts, so the poller never deactivates them.
  area text,
  -- False once the alert leaves the NWS feed; kept as history.
  active boolean not null default true,
  ingested_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index nws_alerts_active_idx on public.nws_alerts (area) where active;
create index nws_alerts_event_key_idx on public.nws_alerts (event_key);

-- Outlines of NWS zones, keyed by their API path ("forecast/MAZ015", "county/MAC025"). Zones rarely change, so each
-- is downloaded once. Simplified to ~100 m on save: coastal zones are up to 600 KB at full detail.
create table public.nws_zones (
  id text primary key,
  name text,
  geometry extensions.geometry (geometry, 4326) not null,
  updated_at timestamptz not null default now()
);

-- Which zones each alert covers (NWS `affectedZones`). An alert's zones never change: updates are new alerts.
create table public.nws_alert_zones (
  alert_id text not null references public.nws_alerts (id) on delete cascade,
  zone_id text not null references public.nws_zones (id),
  primary key (alert_id, zone_id)
);

create index nws_alert_zones_zone_id_idx on public.nws_alert_zones (zone_id);

-- NWS sends Polygon, MultiPolygon or GeometryCollection (coastal zones with islands). Store every boundary as a
-- MultiPolygon so the app parses one shape. The trigger's argument is a simplification tolerance in degrees.
create function private.to_multipolygon()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  tolerance double precision := coalesce(tg_argv[0]::double precision, 0);
begin
  if new.geometry is not null then
    new.geometry := extensions.st_collectionextract(new.geometry, 3);
    if tolerance > 0 then
      new.geometry := extensions.st_collectionextract(
        extensions.st_makevalid(extensions.st_simplifypreservetopology(new.geometry, tolerance)), 3);
    end if;
    new.geometry := extensions.st_multi(new.geometry);
    if extensions.st_isempty(new.geometry) then
      new.geometry := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger nws_alerts_to_multipolygon before insert or update of geometry on public.nws_alerts
  for each row execute function private.to_multipolygon();
-- 0.001 degrees is about 100 m.
create trigger nws_zones_to_multipolygon before insert or update of geometry on public.nws_zones
  for each row execute function private.to_multipolygon('0.001');

-- "/O.EXT.KBOX.FL.W.0012.000000T0000Z-261218T0500Z/" sent in 2026 -> "KBOX.FL.W.0012.2026". Event numbers restart
-- each year, so the year keeps keys unique.
create function private.vtec_event_key(properties jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when vtec ~ '^/[OTEX]\.[A-Z]{3}\.[A-Z]{4}\.[A-Z]{2}\.[A-Z]\.[0-9]{4}\.' then
      concat_ws('.', split_part(vtec, '.', 3), split_part(vtec, '.', 4), split_part(vtec, '.', 5),
        split_part(vtec, '.', 6), extract(year from (properties ->> 'sent')::timestamptz)::int)
  end
  from (select properties -> 'parameters' -> 'VTEC' ->> 0 as vtec) v;
$$;

-- "https://api.weather.gov/zones/forecast/MAZ015" -> "forecast/MAZ015"
create function private.nws_zone_id(url text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(trim(trailing '/' from substring(url from '/zones/([^?#]+)')), '');
$$;

-- Saves one poll of /alerts/active for `poll_area` (a state code, or e.g. 'US' for a nationwide poll). `features` is
-- the response's features array. Zones the alerts reference must be saved to nws_zones first; links to zones that
-- are still missing are skipped and counted. Unchanged alerts aren't rewritten, so an idle poll writes nothing.
create function public.sync_nws_alerts(features jsonb, poll_area text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  saved int;
  linked int;
  missing int;
  deactivated int;
begin
  create temporary table incoming on commit drop as
  select
    f -> 'properties' as p,
    case when jsonb_typeof(f -> 'geometry') = 'object'
      then extensions.st_setsrid(extensions.st_geomfromgeojson(f -> 'geometry'), 4326)
    end as geometry
  from jsonb_array_elements(features) f
  where f -> 'properties' ->> 'id' is not null;

  insert into public.nws_alerts as a (
    id, event, message_type, severity, sent, effective, onset, ends, expires, area_desc, description, instruction,
    geometry, event_key, "references", properties, area, active, updated_at
  )
  select
    p ->> 'id', p ->> 'event', p ->> 'messageType', p ->> 'severity', (p ->> 'sent')::timestamptz,
    (p ->> 'effective')::timestamptz, (p ->> 'onset')::timestamptz, (p ->> 'ends')::timestamptz,
    (p ->> 'expires')::timestamptz, p ->> 'areaDesc', p ->> 'description', p ->> 'instruction',
    geometry, private.vtec_event_key(p), coalesce(p -> 'references', '[]'), p, poll_area, true, now()
  from incoming
  on conflict (id) do update set
    event = excluded.event, message_type = excluded.message_type, severity = excluded.severity,
    sent = excluded.sent, effective = excluded.effective, onset = excluded.onset, ends = excluded.ends,
    expires = excluded.expires, area_desc = excluded.area_desc, description = excluded.description,
    instruction = excluded.instruction, geometry = excluded.geometry, event_key = excluded.event_key,
    "references" = excluded."references", properties = excluded.properties, area = excluded.area,
    active = true, updated_at = now()
  where a.sent is distinct from excluded.sent or not a.active or a.area is distinct from excluded.area;
  get diagnostics saved = row_count;

  insert into public.nws_alert_zones (alert_id, zone_id)
  select distinct i.p ->> 'id', z.id
  from incoming i
  cross join lateral jsonb_array_elements_text(coalesce(i.p -> 'affectedZones', '[]')) url
  join public.nws_zones z on z.id = private.nws_zone_id(url)
  on conflict do nothing;
  get diagnostics linked = row_count;

  select count(*) into missing
  from incoming i
  cross join lateral jsonb_array_elements_text(coalesce(i.p -> 'affectedZones', '[]')) url
  where not exists (select 1 from public.nws_zones z where z.id = private.nws_zone_id(url));

  -- Alerts issued by zone get their zones' outlines merged, so every alert has a boundary to draw.
  update public.nws_alerts a
  set geometry = zones.geometry
  from (
    select l.alert_id, extensions.st_union(z.geometry) as geometry
    from public.nws_alert_zones l
    join public.nws_zones z on z.id = l.zone_id
    join incoming i on i.p ->> 'id' = l.alert_id
    where i.geometry is null
    group by l.alert_id
  ) zones
  where a.id = zones.alert_id and a.geometry is null;

  update public.nws_alerts
  set active = false, updated_at = now()
  where area = poll_area and active and id not in (select p ->> 'id' from incoming);
  get diagnostics deactivated = row_count;

  return jsonb_build_object(
    'fetched', (select count(*) from incoming),
    'saved', saved,
    'zone_links_added', linked,
    'zone_links_missing', missing,
    'deactivated', deactivated
  );
end;
$$;

alter table public.nws_alerts
  add constraint nws_alerts_geometry_multipolygon
  check (geometry is null or extensions.st_geometrytype(geometry) = 'ST_MultiPolygon');
alter table public.nws_zones
  add constraint nws_zones_geometry_multipolygon
  check (extensions.st_geometrytype(geometry) = 'ST_MultiPolygon');

-- Map queries ("alerts over this point or viewport").
create index nws_alerts_geometry_idx on public.nws_alerts using gist (geometry);
create index nws_zones_geometry_idx on public.nws_zones using gist (geometry);

alter table public.nws_alerts enable row level security;
alter table public.nws_zones enable row level security;
alter table public.nws_alert_zones enable row level security;

-- nws_zones and nws_alert_zones have no policies: only the service role (which bypasses RLS) uses them.
create policy "Anyone reads NWS alerts" on public.nws_alerts for select to anon, authenticated using (true);

-- Live updates for the map's alerts and the alerts page's read state. Realtime applies the same RLS policies.
alter publication supabase_realtime add table public.nws_alerts, public.read_alerts;

-- ---------------------------------------------------------------------------------------------------------------------
-- Storage: report photos at report-photos/{user_id}/{file}
-- ---------------------------------------------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', false, 20971520, array['image/*']);

-- No update policy, so an uploaded photo can't be overwritten and stays the one its report points to.
create policy "Users upload report photos to their own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'report-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Any signed-in user can view report photos, since they appear in the community feed.
create policy "Signed-in users view report photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'report-photos');

-- Lets a failed submission clean up the photos it already uploaded.
create policy "Users delete their own report photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'report-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------------------------------------------------
-- Grants. The hosted project doesn't grant new tables to the Data API automatically, and the local stack does, so
-- start from nothing in both and grant exactly what the app uses. RLS still decides which rows.
-- ---------------------------------------------------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant select on public.nws_alerts to anon, authenticated;

grant select on public.profiles to authenticated;
grant update (first_name, last_name, username) on public.profiles to authenticated;

grant select on public.read_alerts to authenticated;
grant insert (alert_id) on public.read_alerts to authenticated;

grant select on public.reports, public.concerns, public.concern_photos to authenticated;

grant execute on function public.email_for_username(text) to anon, authenticated;
grant execute on function public.is_username_available(text) to anon, authenticated;
grant execute on function public.submit_report(jsonb) to authenticated;
grant execute on function public.feed_reports(double precision, double precision, double precision, timestamptz, int)
  to authenticated;

-- The poller and seed scripts use the service role, which bypasses RLS but still needs table grants.
grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
-- sync_nws_alerts() runs as the caller and uses the VTEC and zone-id helpers.
grant usage on schema private to service_role;
grant execute on function private.vtec_event_key(jsonb), private.nws_zone_id(text) to service_role;
