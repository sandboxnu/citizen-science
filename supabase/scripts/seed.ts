// Seeds the local Supabase stack with test users, feed reports and mock NWS flood alerts, writing through the same
// paths the app and poller use: Auth sign-up, Storage uploads and submit_report() as each user, and
// sync_nws_alerts() for alerts. Rerunning replaces the reports and mock alerts.
//
// Only ever runs against the local stack (`npx supabase start`). Needs internet for the report photos
// (picsum.photos) and for the outlines of zones the mock Flood Watches cover (api.weather.gov).

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { generateUsAlerts, type MockFeature } from "../../firebase/functions/scripts/mock-us-alerts";

// ---------------------------------------------------------------------------------------------------------------------
// Local stack
// ---------------------------------------------------------------------------------------------------------------------

type Status = { API_URL: string; PUBLISHABLE_KEY: string; SECRET_KEY: string };

function localStack(): Status {
  let status: Status;
  try {
    status = JSON.parse(execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: "pipe" }));
  } catch {
    throw new Error("Local Supabase isn't running. Start it with `npx supabase start`.");
  }
  if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(status.API_URL)) {
    throw new Error(`Refusing to seed a non-local Supabase at ${status.API_URL}.`);
  }
  return status;
}

const { API_URL, PUBLISHABLE_KEY, SECRET_KEY } = localStack();

async function call<T>(path: string, init: RequestInit & { token?: string; key?: string } = {}): Promise<T> {
  const { token, key = SECRET_KEY, headers, ...rest } = init;
  const response = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token ?? key}`,
      ...(typeof rest.body === "string" && { "Content-Type": "application/json" }),
      ...headers,
    },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${init.method ?? "GET"} ${path} failed: ${response.status} ${text}`);
  return (text ? JSON.parse(text) : undefined) as T;
}

// ---------------------------------------------------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------------------------------------------------

const PASSWORD = "password123";
const USERS = [
  { username: "floodwatcher", first_name: "Riley", last_name: "Chen" },
  { username: "backbaybob", first_name: "Bob", last_name: "Alvarez" },
  { username: "harborhelper", first_name: "Sam", last_name: "Okafor" },
];

type SeedUser = { id: string; username: string; token: string };

async function ensureUser(user: (typeof USERS)[number]): Promise<SeedUser> {
  const email = `${user.username}@example.test`;
  const { users } = await call<{ users: { id: string; email: string }[] }>("/auth/v1/admin/users?per_page=1000");
  if (!users.some((u) => u.email === email)) {
    await call("/auth/v1/admin/users", {
      method: "POST",
      body: JSON.stringify({ email, password: PASSWORD, email_confirm: true, user_metadata: user }),
    });
  }
  const session = await call<{ access_token: string; user: { id: string } }>("/auth/v1/token?grant_type=password", {
    method: "POST",
    key: PUBLISHABLE_KEY,
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  return { id: session.user.id, username: user.username, token: session.access_token };
}

// ---------------------------------------------------------------------------------------------------------------------
// Reports: 25 within 50 miles of Northeastern, 3 just outside (Portsmouth NH at 53 mi must never show in the feed)
// ---------------------------------------------------------------------------------------------------------------------

type Place = { name: string; latitude: number; longitude: number };

const NEAR: Place[] = [
  { name: "Fenway", latitude: 42.3467, longitude: -71.0972 },
  { name: "Back Bay", latitude: 42.3503, longitude: -71.081 },
  { name: "Cambridge", latitude: 42.3736, longitude: -71.1097 },
  { name: "Somerville", latitude: 42.3876, longitude: -71.0995 },
  { name: "East Boston", latitude: 42.3702, longitude: -71.0389 },
  { name: "Dorchester", latitude: 42.3016, longitude: -71.0676 },
  { name: "Quincy", latitude: 42.2529, longitude: -71.0023 },
  { name: "Revere", latitude: 42.4084, longitude: -71.012 },
  { name: "Newton", latitude: 42.337, longitude: -71.2092 },
  { name: "Salem", latitude: 42.5195, longitude: -70.8967 },
  { name: "Lowell", latitude: 42.6334, longitude: -71.3162 },
  { name: "Plymouth", latitude: 41.9584, longitude: -70.6673 },
  { name: "Worcester", latitude: 42.2626, longitude: -71.8023 },
  { name: "Providence", latitude: 41.824, longitude: -71.4128 },
];

const FAR: Place[] = [
  { name: "Portsmouth NH", latitude: 43.0718, longitude: -70.7626 },
  { name: "Hartford", latitude: 41.7658, longitude: -72.6734 },
  { name: "New York", latitude: 40.7128, longitude: -74.006 },
];

const CONCERNS: { type: string; custom_label?: string }[] = [
  { type: "standing_water" },
  { type: "high_waterline" },
  { type: "impassable_roadway" },
  { type: "building_water_damage" },
  { type: "infrastructure_damage" },
  { type: "power_utility_damage" },
  { type: "submerged_vehicle" },
  { type: "crop_damage" },
  { type: "other", custom_label: "sinkhole" }, // typed lowercase; the app capitalizes it for display
];

const CAPTIONS = [
  "Water up to the bumpers on the corner, cars are turning around.",
  "Basement of our building took on about two feet of water overnight. Pumps are running but the storm drains " +
    "on the street are completely backed up, so it keeps coming in. Neighbors on both sides have the same problem " +
    "and the landlord says the city has been called twice already.",
  "Road closed by police, detour through the side streets.",
  "High water mark on the fence is roughly waist height.",
  "Power out on the whole block since the storm, transformer on the pole looks damaged.",
  undefined,
];

const MINUTE = 60_000;
const PHOTO_COUNT = 8;

const jitter = (place: Place, i: number) => ({
  latitude: place.latitude + ((i % 5) - 2) * 0.004,
  longitude: place.longitude + ((i % 3) - 1) * 0.004,
});

async function downloadPhotos(): Promise<Buffer[]> {
  return Promise.all(
    Array.from({ length: PHOTO_COUNT }, async (_, i) => {
      const response = await fetch(`https://picsum.photos/seed/sightline-${i}/800/800`);
      if (!response.ok) throw new Error(`Photo download failed: ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    })
  );
}

async function clearReports(users: SeedUser[]) {
  await call("/rest/v1/reports?id=not.is.null", { method: "DELETE" });
  for (const user of users) {
    const files = await call<{ name: string }[]>("/storage/v1/object/list/report-photos", {
      method: "POST",
      body: JSON.stringify({ prefix: user.id, limit: 1000 }),
    });
    if (files.length === 0) continue;
    await call("/storage/v1/object/report-photos", {
      method: "DELETE",
      body: JSON.stringify({ prefixes: files.map((f) => `${user.id}/${f.name}`) }),
    });
  }
}

async function uploadPhoto(user: SeedUser, name: string, bytes: Buffer): Promise<string> {
  const path = `${user.id}/${name}.jpg`;
  await call(`/storage/v1/object/report-photos/${path}`, {
    method: "POST",
    token: user.token,
    key: PUBLISHABLE_KEY,
    headers: { "Content-Type": "image/jpeg" },
    body: new Uint8Array(bytes),
  });
  return path;
}

async function submitReport(i: number, place: Place, user: SeedUser, ageMinutes: number, photos: Buffer[]) {
  const at = jitter(place, i);
  const observedAt = new Date(Date.now() - ageMinutes * MINUTE).toISOString();
  const photo = async (name: string, n: number) => ({
    storage_path: await uploadPhoto(user, name, photos[n % photos.length]),
    ...at,
  });

  // Every third report is a during-disaster report: one observation, no type or damage rating.
  const during = i % 3 === 2;
  const concernCount = during ? 1 : 1 + (i % 2);
  const concerns = await Promise.all(
    Array.from({ length: concernCount }, async (_, c) => {
      const description = CAPTIONS[(i + c) % CAPTIONS.length];
      const photoCount = during ? 1 + (i % 3) : 1 + ((i + c) % 2);
      return {
        ...(!during && { ...CONCERNS[(i + c) % CONCERNS.length], damage_rating: 1 + ((i + c) % 5) }),
        ...at,
        location_source: during ? "current" : "photo",
        observed_at: observedAt,
        observed_at_source: during ? "current" : "photo",
        ...(description && { description }),
        photos: await Promise.all(Array.from({ length: photoCount }, (_, p) => photo(`seed-r${i}-${c}-${p}`, i + c + p))),
      };
    })
  );

  const id = await call<string>("/rest/v1/rpc/submit_report", {
    method: "POST",
    token: user.token,
    key: PUBLISHABLE_KEY,
    body: JSON.stringify({
      payload: { kind: during ? "during" : "post", disaster_type: "flooding", place_name: place.name, concerns },
    }),
  });
  // submit_report stamps the server's clock; backdate so the feed has a spread of ages.
  await call(`/rest/v1/reports?id=eq.${id}`, { method: "PATCH", body: JSON.stringify({ created_at: observedAt }) });
}

// ---------------------------------------------------------------------------------------------------------------------
// Mock NWS alerts
// ---------------------------------------------------------------------------------------------------------------------

// Mock alerts are saved under this area, so the real poller (MA) never marks them inactive.
const MOCK_AREA = "MOCK";
const NWS_HEADERS = { "User-Agent": "(citizen-science-platform, https://github.com/sandboxnu/citizen-science)" };
const DATE_FIELDS = ["sent", "effective", "onset", "expires", "ends"];

// data/mock-nws-alerts.json is an api.weather.gov/alerts/active response, so real alerts can be pasted in. Every date
// shifts by the same amount so the newest was sent now and the rest keep their timing relative to it.
function fileAlerts(): MockFeature[] {
  const file = join(__dirname, "../../firebase/functions/scripts/data/mock-nws-alerts.json");
  const features: MockFeature[] = JSON.parse(readFileSync(file, "utf8")).features;
  const offset = Date.now() - Math.max(...features.map(({ properties }) => Date.parse(properties.sent)));
  return features.map(({ geometry, properties }) => {
    const shifted: Record<string, unknown> = { ...properties };
    for (const field of DATE_FIELDS) {
      const value = shifted[field];
      if (typeof value === "string") shifted[field] = new Date(Date.parse(value) + offset).toISOString();
    }
    return { geometry, properties: shifted as MockFeature["properties"] };
  });
}

const zoneId = (url: string) => url.split("/zones/")[1]?.replace(/\/+$/, "");

// Same as the poller: download the zones the alerts cover that nws_zones doesn't have yet.
async function cacheZones(features: MockFeature[]): Promise<number> {
  const wanted = new Map<string, string>();
  for (const { properties } of features) {
    for (const url of (properties.affectedZones as string[] | undefined) ?? []) {
      const id = zoneId(url);
      if (id) wanted.set(id, url);
    }
  }
  if (wanted.size === 0) return 0;

  const ids = [...wanted.keys()].map((id) => `"${id}"`).join(",");
  const cached = await call<{ id: string }[]>(`/rest/v1/nws_zones?select=id&id=in.(${ids})`);
  const missing = [...wanted].filter(([id]) => !cached.some((z) => z.id === id));

  const zones = [];
  for (const [id, url] of missing) {
    try {
      const response = await fetch(url, { headers: NWS_HEADERS });
      if (!response.ok) throw new Error(`${response.status}`);
      const zone = await response.json();
      zones.push({ id, name: zone.properties?.name ?? null, geometry: zone.geometry });
    } catch (err) {
      console.warn(`  Couldn't download zone ${id} (${err}); alerts covering it won't draw it.`);
    }
  }
  if (zones.length > 0) {
    await call("/rest/v1/nws_zones?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(zones),
    });
  }
  return zones.length;
}

// ---------------------------------------------------------------------------------------------------------------------

async function seed() {
  const users: SeedUser[] = [];
  for (const user of USERS) users.push(await ensureUser(user));

  await clearReports(users);
  const photos = await downloadPhotos();
  const ages = (i: number) => Math.round(3 * 1.45 ** i);
  for (let i = 0; i < 25; i++) {
    await submitReport(i, NEAR[i % NEAR.length], users[i % users.length], ages(i), photos);
  }
  for (const [j, place] of FAR.entries()) {
    await submitReport(100 + j, place, users[j % users.length], 5 + j, photos);
  }
  console.log(`Seeded 25 reports within 50 miles of Northeastern and ${FAR.length} outside it.`);
  console.log(`Test users (password "${PASSWORD}"): ${USERS.map((u) => u.username).join(", ")}`);

  const alerts = [...fileAlerts(), ...generateUsAlerts()];
  const zonesDownloaded = await cacheZones(alerts);
  const sync = await call<Record<string, number>>("/rest/v1/rpc/sync_nws_alerts", {
    method: "POST",
    body: JSON.stringify({ features: alerts, poll_area: MOCK_AREA }),
  });
  console.log(
    `Seeded ${sync.fetched} mock NWS alerts (${zonesDownloaded} zone outlines downloaded, ` +
      `${sync.zone_links_missing} zone links missing).`
  );
}

seed().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
