import * as admin from "firebase-admin";
import * as path from "path";
import * as fs from "fs";
import { assertEmulatorRunning } from "./emulator";
import { NWSFeatureSchema, NWSResponseSchema, type NWSFeature } from "../src/nwsAlerts";
import { cacheZoneGeometries } from "../src/nwsZones";
import { generateUsAlerts } from "./mock-us-alerts";

// Points to local emulator — do not change
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";

admin.initializeApp({ projectId: "citizen-science-platform-dev" });

const db = admin.firestore();

// Mock NWS flood alerts, in the shape pollNWSAlerts writes. NC often has no active flood alerts.
// data/mock-nws-alerts.json is an api.weather.gov/alerts/active response, so real alerts can be pasted in.

const DATE_FIELDS = ["sent", "effective", "onset", "expires", "ends"];

// Parsed like the poller parses the real API, so a bad pasted alert fails here instead of in the app.
const features = NWSResponseSchema.parse(
  JSON.parse(fs.readFileSync(path.join(__dirname, "data/mock-nws-alerts.json"), "utf-8"))
).features.map((feature) => NWSFeatureSchema.parse(feature));

// Shift every date in the file by the same amount so the newest alert was sent
// now and the rest keep their timing relative to it (sent earlier, starting
// later, already ended, ...).
const offset = Date.now() - Math.max(...features.map(({ properties }) => Date.parse(properties.sent)));

function shiftToNow(properties: NWSFeature["properties"]) {
  const shifted: Record<string, unknown> = { ...properties };
  for (const field of DATE_FIELDS) {
    const value = shifted[field];
    if (typeof value === "string") {
      shifted[field] = new Date(Date.parse(value) + offset).toISOString();
    }
  }
  return shifted;
}

async function seed() {
  await assertEmulatorRunning();

  // The generated US-wide alerts (including Boston's) are already timed relative to now.
  const generated = generateUsAlerts().map((feature) => NWSFeatureSchema.parse(feature));
  const alerts = [
    ...features.map(({ geometry, properties }) => ({ geometry, properties: shiftToNow(properties) })),
    ...generated,
  ];

  // Clear the old mock alerts first so alerts removed from the file don't linger.
  await db.recursiveDelete(db.collection("nws_alerts"));

  // A batch holds at most 500 writes.
  for (let i = 0; i < alerts.length; i += 500) {
    const batch = db.batch();
    for (const { geometry, properties } of alerts.slice(i, i + 500)) {
      batch.set(db.collection("nws_alerts").doc(String(properties.id)), {
        // Generated alerts without zones parse to affectedZoneUrls: undefined, which Firestore rejects.
        ...Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)),
        geometry: geometry ? JSON.stringify(geometry) : null,
        ingestedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }
  console.log(`Seeded ${alerts.length} mock NWS alerts into nws_alerts.`);

  await cacheZoneGeometries(
    db,
    [...features, ...generated]
      .filter(({ geometry }) => !geometry)
      .flatMap(({ properties }) => properties.affectedZoneUrls ?? [])
  );
  console.log("Cached zone outlines into nws_zones.");
}

seed().catch(console.error);
