import { z } from 'zod';

import { parseHazardZoneGeometry, type HazardPolygon } from '@/lib/hazard-zones';

// The NWS API sends null for fields it has no value for.
const OptionalString = z
  .string()
  .nullish()
  .transform((value) => value ?? undefined);

/** An `nws_alerts/{id}` document: the NWS alert's properties, plus its geometry as a GeoJSON string. */
export const NwsAlertDocSchema = z.object({
  event: z.string(),
  messageType: z.string(),
  severity: z.string(),
  sent: z.string(),
  areaDesc: OptionalString,
  effective: OptionalString,
  onset: OptionalString,
  ends: OptionalString,
  expires: OptionalString,
  description: OptionalString,
  instruction: OptionalString,
  // NWS zone URLs, used for the outline when the alert has no geometry of its own.
  affectedZones: z.array(z.string()).optional(),
  // Earlier messages this one updates or cancels.
  references: z.array(z.object({ identifier: z.string() })).optional(),
  geometry: z.string().nullish(),
});
export type NwsAlertDoc = z.infer<typeof NwsAlertDocSchema>;

export type NwsAlert = Omit<NwsAlertDoc, 'geometry'> & { id: string; polygons: HazardPolygon[] };

/** An `nws_zones/{id}` document, written by firebase/functions/src/nwsZones.ts. */
export const NwsZoneDocSchema = z.object({ geometry: z.string() });

/** The raw `nws_alerts` documents that match the schema; the rest are skipped. */
export const parseNwsAlertDocs = (docs: { id: string; data: unknown }[]) =>
  docs.flatMap(({ id, data }) => {
    const alert = NwsAlertDocSchema.safeParse(data);
    return alert.success ? [{ id, data: alert.data }] : [];
  });

/** Polygons from a GeoJSON geometry string, or none if it's missing or malformed. */
export function parsePolygons(geometry: string | null | undefined): HazardPolygon[] {
  if (!geometry) return [];
  try {
    return parseHazardZoneGeometry(geometry).filter((polygon) => polygon.outer.length > 0);
  } catch {
    return [];
  }
}

export function isActiveNwsAlert(alert: NwsAlertDoc): boolean {
  if (alert.messageType === 'Cancel') {
    return false;
  }
  return !alert.expires || Date.parse(alert.expires) > Date.now();
}

// "https://api.weather.gov/zones/forecast/NCZ033" -> "forecast_NCZ033". Must match zoneDocId in
// firebase/functions/src/nwsZones.ts, which writes nws_zones.
export function zoneDocId(zoneUrl: string): string | undefined {
  const path = /\/zones\/([^?#]+)/.exec(zoneUrl)?.[1];
  return path?.replace(/\/+$/, '').replace(/\//g, '_');
}

export const zoneIdsOf = (alert: Pick<NwsAlertDoc, 'affectedZones'>) =>
  (alert.affectedZones ?? []).map(zoneDocId).filter((id): id is string => !!id);

/**
 * Alerts from `nws_alerts` documents. Most Flood Watches have no geometry of their own, so they're drawn from their
 * zones' outlines in `zonePolygons` (keyed by zoneDocId).
 */
export function toNwsAlerts(
  docs: { id: string; data: NwsAlertDoc }[],
  zonePolygons: ReadonlyMap<string, HazardPolygon[]>,
  { includeInactive = false }: { includeInactive?: boolean } = {}
): NwsAlert[] {
  return docs
    .filter(({ data }) => includeInactive || isActiveNwsAlert(data))
    .map(({ id, data: { geometry, ...fields } }) => ({
      ...fields,
      id,
      polygons: geometry
        ? parsePolygons(geometry)
        : zoneIdsOf(fields).flatMap((zoneId) => zonePolygons.get(zoneId) ?? []),
    }));
}
