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
  geometry: z.string().nullish(),
});
export type NwsAlertDoc = z.infer<typeof NwsAlertDocSchema>;

export type NwsAlert = Omit<NwsAlertDoc, 'geometry'> & { id: string; polygons: HazardPolygon[] };

function parsePolygons(geometry: string | null | undefined): HazardPolygon[] {
  if (!geometry) return [];
  try {
    return parseHazardZoneGeometry(geometry).filter((polygon) => polygon.outer.length > 0);
  } catch {
    return [];
  }
}

function isActive(alert: NwsAlertDoc): boolean {
  if (alert.messageType === 'Cancel') {
    return false;
  }
  return !alert.expires || Date.parse(alert.expires) > Date.now();
}

/** Active alerts among raw `nws_alerts` documents. Documents that don't match the schema are skipped. */
export function toActiveNwsAlerts(docs: { id: string; data: unknown }[]): NwsAlert[] {
  return docs
    .flatMap(({ id, data }) => {
      const alert = NwsAlertDocSchema.safeParse(data);
      return alert.success ? [{ id, data: alert.data }] : [];
    })
    .filter(({ data }) => isActive(data))
    .map(({ id, data: { geometry, ...fields } }) => ({ ...fields, id, polygons: parsePolygons(geometry) }));
}
