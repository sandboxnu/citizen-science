import * as logger from "firebase-functions/logger";
import type {Firestore} from "firebase-admin/firestore";
import {NWSZoneResponseSchema} from "./nwsAlerts";

export const USER_AGENT =
  "(citizen-science-platform, " +
  "https://github.com/sandboxnu/citizen-science)";

const ZONE_FETCH_CONCURRENCY = 5;

/**
 * "https://api.weather.gov/zones/forecast/NCZ033" -> "forecast_NCZ033". Fire
 * zones reuse forecast-style ids (NCZ...), so the zone type stays in the id.
 * mobile/src/lib/nws-alerts.ts derives the same id.
 * @param {string} zoneUrl An NWS zone URL from an alert's affectedZoneUrls.
 * @return {string} The nws_zones doc id.
 */
export function zoneDocId(zoneUrl: string): string {
  const path = new URL(zoneUrl).pathname.replace(/^\/zones\//, "");
  return path.replace(/\//g, "_");
}

/**
 * Many NWS alerts (most Flood Watches) have no geometry, only a list of
 * affected forecast/county zones. Fetches the outline of every zone in
 * `zoneUrls` that isn't cached yet and stores it in nws_zones/{zoneDocId}, as
 * a GeoJSON string like nws_alerts' `geometry`. Failed lookups are logged and
 * retried on the next call.
 * @param {Firestore} db Firestore to cache the zones in.
 * @param {Iterable<string>} zoneUrls NWS zone URLs.
 */
export async function cacheZoneGeometries(
  db: Firestore,
  zoneUrls: Iterable<string>
): Promise<void> {
  const unique = [...new Set(zoneUrls)];
  if (unique.length === 0) return;

  const refs = unique.map(
    (url) => db.collection("nws_zones").doc(zoneDocId(url))
  );
  const snapshots = await db.getAll(...refs);
  const missing = unique.filter((_, i) => !snapshots[i].exists);

  for (let i = 0; i < missing.length; i += ZONE_FETCH_CONCURRENCY) {
    await Promise.all(
      missing.slice(i, i + ZONE_FETCH_CONCURRENCY).map(async (url) => {
        try {
          const response = await fetch(url, {
            headers: {
              "User-Agent": USER_AGENT,
              "Accept": "application/geo+json",
            },
          });
          if (!response.ok) {
            throw new Error(`${response.status} ${response.statusText}`);
          }
          const zone = NWSZoneResponseSchema.parse(await response.json());

          await db.collection("nws_zones").doc(zoneDocId(url)).set({
            url,
            name: zone.properties?.name ?? null,
            geometry: JSON.stringify(zone.geometry),
          });
        } catch (error) {
          logger.warn(`Couldn't fetch NWS zone ${url}`, {error: String(error)});
        }
      })
    );
  }
}
