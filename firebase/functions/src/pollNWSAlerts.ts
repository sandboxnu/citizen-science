import {onSchedule} from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import {USER_AGENT, cacheZoneGeometries} from "./nwsZones";

const NWS_ALERTS_URL =
  "https://api.weather.gov/alerts/active?area=NC&event=" +
  "Flood+Warning,Flood+Watch,Flash+Flood+Warning,Flash+Flood+Watch";

const BATCH_LIMIT = 500;

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

interface NWSFeature {
  geometry: unknown | null;
  properties: Record<string, unknown> & {
    id?: string;
    affectedZones?: string[];
  };
}

// // TODO: move to packages/types when mobile app is set up
// interface HazardZone {
//   id: string;
//   raw: Record<string, unknown>;
//   ingestedAt: admin.firestore.Timestamp;
// }

const db = admin.firestore();

/**
 * Deletes alerts whose event ended (or, with no end, whose message expired)
 * more than RETENTION_MS ago. They stay in nws_alerts after they drop out of
 * /alerts/active so the app can show recently ended disasters.
 */
async function pruneOldAlerts() {
  const cutoff = Date.now() - RETENTION_MS;
  const snapshot = await db
    .collection("nws_alerts")
    .where("expires", "<", new Date(cutoff).toISOString())
    .get();

  const stale = snapshot.docs.filter((doc) => {
    const {ends, expires} = doc.data();
    const end = Date.parse(ends ?? expires);
    return Number.isFinite(end) && end < cutoff;
  });

  for (let i = 0; i < stale.length; i += BATCH_LIMIT) {
    const batch = db.batch();
    stale.slice(i, i + BATCH_LIMIT).forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }
  if (stale.length > 0) {
    logger.info(`pollNWSAlerts pruned ${stale.length} old NWS alerts`);
  }
}

// Polls NWS API for active NC flood alerts every 5 minutes and upserts
// them into nws_alerts.
export const pollNWSAlerts = onSchedule("every 5 minutes", async () => {
  logger.info("pollNWSAlerts triggered");
  const response = await fetch(NWS_ALERTS_URL, {
    headers: {
      "User-Agent": USER_AGENT,
      "Accept": "application/geo+json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `NWS request failed: ${response.status} ${response.statusText}`
    );
  }

  const features: NWSFeature[] = (await response.json())?.features ?? [];

  const alerts = features.filter((feature) => {
    if (feature?.properties?.id) return true;
    logger.warn("Skipping NWS alert with no properties.id", {feature});
    return false;
  });

  await cacheZoneGeometries(
    db,
    alerts
      .filter(({geometry}) => !geometry)
      .flatMap(({properties}) => properties.affectedZones ?? [])
  );

  for (let i = 0; i < alerts.length; i += BATCH_LIMIT) {
    const batch = db.batch();

    for (const {geometry, properties} of alerts.slice(i, i + BATCH_LIMIT)) {
      batch.set(db.collection("nws_alerts").doc(properties.id as string), {
        ...properties,
        geometry: geometry ? JSON.stringify(geometry) : null,
        ingestedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();
  }

  logger.info(`pollNWSAlerts upserted ${alerts.length} NWS alerts`);

  await pruneOldAlerts();
});
