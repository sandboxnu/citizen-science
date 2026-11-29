import * as admin from "firebase-admin";
import { assertEmulatorRunning } from "./emulator";
import { encodeGeohash } from "../../../mobile/src/lib/geo";

// Points to local emulators — do not change
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";

admin.initializeApp({ projectId: "citizen-science-platform-dev" });

const db = admin.firestore();
const { GeoPoint, Timestamp } = admin.firestore;

// Community-feed test data: a few test users and their reports around Boston, with some beyond the feed's
// 50-mile radius. Each user is created in the Auth emulator with a profile, so you can sign in as any of them.
// Rerunning replaces every report.
//
// Coverage:
// - 25 reports within 50 miles of Northeastern (the feed's fallback center): 3 pages at 10 per page.
// - 3 reports outside the radius (Portsmouth NH, just over 50 mi; Hartford; New York) that must not show up.
// - Both report kinds, multi-concern and multi-photo carousels, every severity, a custom ("Other") evidence
//   type, long captions for "Read more", and ages from minutes to weeks for the "• 1h" timestamps.
//
// Photos are placeholder images from picsum.photos, so the feed needs internet access to show them.

const PASSWORD = "password123";
const USERS = [
  { username: "floodwatcher", firstName: "Riley", lastName: "Chen" },
  { username: "backbaybob", firstName: "Bob", lastName: "Alvarez" },
  { username: "harborhelper", firstName: "Sam", lastName: "Okafor" },
];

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

const CONCERNS: { type: string; customLabel?: string }[] = [
  { type: "standing_water" },
  { type: "high_waterline" },
  { type: "impassable_roadway" },
  { type: "building_water_damage" },
  { type: "infrastructure_damage" },
  { type: "power_utility_damage" },
  { type: "submerged_vehicle" },
  { type: "crop_damage" },
  { type: "other", customLabel: "sinkhole" }, // typed lowercase; the app capitalizes it for display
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
const photo = (seed: string) => `https://picsum.photos/seed/${seed}/800/800`;
const jitter = (place: Place, i: number) => ({
  latitude: place.latitude + ((i % 5) - 2) * 0.004,
  longitude: place.longitude + ((i % 3) - 1) * 0.004,
});

async function ensureUser(user: (typeof USERS)[number]): Promise<string> {
  const email = `${user.username}@example.test`;
  const existing = await admin.auth().getUserByEmail(email).catch(() => null);
  const { uid } = existing ?? (await admin.auth().createUser({ email, password: PASSWORD }));
  await db.doc(`users/${uid}`).set({ ...user, email, createdAt: Timestamp.now() });
  await db.doc(`usernames/${user.username.toLowerCase()}`).set({ uid, email });
  return uid;
}

function report(i: number, place: Place, user: { uid: string; username: string }, ageMinutes: number) {
  const at = jitter(place, i);
  const createdAt = Timestamp.fromMillis(Date.now() - ageMinutes * MINUTE);
  // placeName stands in for the neighborhood or city the app reverse-geocodes on submit.
  const base = { userId: user.uid, username: user.username, placeName: place.name, disasterType: "flooding", createdAt };
  const caption = CAPTIONS[i % CAPTIONS.length];

  // Every third report is a during-disaster report: one location, a list of photos.
  if (i % 3 === 2) {
    const photoCount = 1 + (i % 3);
    return {
      ...base,
      location: new GeoPoint(at.latitude, at.longitude),
      geohash4: encodeGeohash(at),
      locationSource: "current",
      observedAt: createdAt,
      observedAtSource: "current",
      photos: Array.from({ length: photoCount }, (_, p) => ({
        url: photo(`r${i}-${p}`),
        location: new GeoPoint(at.latitude, at.longitude),
      })),
      ...(caption && { description: caption }),
    };
  }

  // Post-disaster reports: 1-2 concerns, each with 1-2 photos. The feed shows one slide per photo.
  const concernCount = 1 + (i % 2);
  const concerns = Array.from({ length: concernCount }, (_, c) => {
    const text = CAPTIONS[(i + c) % CAPTIONS.length];
    return {
      ...CONCERNS[(i + c) % CONCERNS.length],
      location: new GeoPoint(at.latitude, at.longitude),
      locationSource: "photo",
      observedAt: createdAt,
      observedAtSource: "photo",
      damageRating: 1 + ((i + c) % 5),
      ...(text && { description: text }),
      photoUrls: Array.from({ length: 1 + ((i + c) % 2) }, (_, p) => ({
        url: photo(`r${i}-${c}-${p}`),
        location: new GeoPoint(at.latitude, at.longitude),
      })),
    };
  });
  return { ...base, geohash4: encodeGeohash(at), concerns };
}

async function seed() {
  await assertEmulatorRunning();

  const users: { uid: string; username: string }[] = [];
  for (const user of USERS) users.push({ uid: await ensureUser(user), username: user.username });

  await db.recursiveDelete(db.collection("reports"));

  const batch = db.batch();
  // Ages grow with i, so i = 0 is the newest post: minutes, then hours, then days and weeks.
  const ages = (i: number) => Math.round(3 * 1.45 ** i);
  for (let i = 0; i < 25; i++) {
    batch.set(db.collection("reports").doc(), report(i, NEAR[i % NEAR.length], users[i % users.length], ages(i)));
  }
  FAR.forEach((place, j) => {
    batch.set(db.collection("reports").doc(), report(100 + j, place, users[j % users.length], 5 + j));
  });
  await batch.commit();

  console.log(`Seeded 25 reports within 50 miles of Northeastern and ${FAR.length} outside it.`);
  console.log(`Test users (password "${PASSWORD}"): ${USERS.map((u) => u.username).join(", ")}`);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
