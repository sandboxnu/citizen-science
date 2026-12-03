import {onSchedule} from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import {
  NWSAlertDatesSchema,
  NWSFeature,
  NWSFeatureSchema,
  NWSResponseSchema,
} from "./nwsAlerts";
import {USER_AGENT, cacheZoneGeometries} from "./nwsZones";

const NWS_ALERTS_URL =
  "https://api.weather.gov/alerts/active?area=NC&event=" +
  "Flood+Warning,Flood+Watch,Flash+Flood+Warning,Flash+Flood+Watch";

const BATCH_LIMIT = 500;

const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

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
    const dates = NWSAlertDatesSchema.safeParse(doc.data());
    if (!dates.success) return false;
    const end = Date.parse(dates.data.ends ?? dates.data.expires ?? "");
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

  const {features} = NWSResponseSchema.parse(await response.json());

  const alerts: NWSFeature[] = [];
  for (const feature of features) {
    const parsed = NWSFeatureSchema.safeParse(feature);
    if (parsed.success) {
      alerts.push(parsed.data);
    } else {
      logger.warn("Skipping malformed NWS alert", {
        feature,
        issues: parsed.error.issues,
      });
    }
  }

  await cacheZoneGeometries(
    db,
    alerts
      .filter(({geometry}) => !geometry)
      .flatMap(({properties}) => properties.affectedZoneUrls ?? [])
  );

  for (let i = 0; i < alerts.length; i += BATCH_LIMIT) {
    const batch = db.batch();

    for (const {geometry, properties} of alerts.slice(i, i + BATCH_LIMIT)) {
      batch.set(db.collection("nws_alerts").doc(properties.id), {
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
