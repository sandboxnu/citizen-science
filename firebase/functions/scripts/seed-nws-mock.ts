import * as admin from "firebase-admin";
import * as path from "path";
import * as fs from "fs";
import { assertEmulatorRunning } from "./emulator";
import { generateUsAlerts } from "./mock-us-alerts";
import { cacheZoneGeometries } from "../src/nwsZones";

// Points to local emulator — do not change
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

admin.initializeApp({ projectId: "citizen-science-platform-dev" });

const db = admin.firestore();

// Seeds mock NWS flood alerts near the Map tab's default location into
// nws_alerts, in the same shape pollNWSAlerts writes. NC often has no active
// flood alerts, so this is what the map and alert popup are built against.
// data/mock-nws-alerts.json is an api.weather.gov/alerts/active response, so
// real alerts can be pasted in. It covers the variety the poller sees: Flood
// Warning / Flash Flood Warning / Flood Watch, Alert / Update / Cancel
// messages, Extreme (Flash Flood Emergency) to Minor severity, watches with
// and without a shape, and alerts missing `ends` or `instruction`.

type NWSFeature = {
  geometry: unknown | null;
  properties: Record<string, unknown> & { id: string; sent: string };
};

const DATE_FIELDS = ["sent", "effective", "onset", "expires", "ends"];

const { features }: { features: NWSFeature[] } = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data/mock-nws-alerts.json"), "utf-8")
);

// Shift every date in the file by the same amount so the newest alert was sent
// now and the rest keep their timing relative to it (sent earlier, starting
// later, already ended, ...).
const offset = Date.now() - Math.max(...features.map(({ properties }) => Date.parse(properties.sent)));

function shiftToNow(properties: NWSFeature["properties"]) {
  const shifted: Record<string, unknown> = { ...properties };
  for (const field of DATE_FIELDS) {
    const value = properties[field];
    if (typeof value === "string") {
      shifted[field] = new Date(Date.parse(value) + offset).toISOString();
    }
  }
  return shifted;
}

async function seed() {
  await assertEmulatorRunning();

  // The generated US-wide alerts are already timed relative to now.
  const alerts = [
    ...features.map(({ geometry, properties }) => ({ geometry, properties: shiftToNow(properties) })),
    ...generateUsAlerts(),
  ];

  // Clear the old mock alerts first so shapes removed from the generator don't linger.
  await db.recursiveDelete(db.collection("nws_alerts"));

  // A batch holds at most 500 writes.
  for (let i = 0; i < alerts.length; i += 500) {
    const batch = db.batch();
    for (const { geometry, properties } of alerts.slice(i, i + 500)) {
      batch.set(db.collection("nws_alerts").doc(String(properties.id)), {
        ...properties,
        geometry: geometry ? JSON.stringify(geometry) : null,
        ingestedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }
  console.log(`Seeded ${alerts.length} mock NWS alerts into nws_alerts.`);

  await cacheZoneGeometries(
    db,
    alerts
      .filter(({ geometry }) => !geometry)
      .flatMap(({ properties }) => (properties.affectedZones as string[] | undefined) ?? [])
  );
  console.log("Cached zone outlines into nws_zones.");
}

seed().catch(console.error);
