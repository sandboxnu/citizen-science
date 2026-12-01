import { parseHazardZoneGeometry, type HazardPolygon } from '@/lib/hazard-zones';

export type NwsAlert = {
  id: string;
  polygons: HazardPolygon[];
  event: string;
  messageType: string;
  severity: string;
  sent: string;
  areaDesc?: string;
  effective?: string;
  onset?: string;
  ends?: string;
  expires?: string;
  description?: string;
  instruction?: string;
  affectedZones?: string[];
  references?: { identifier: string }[];
};

export type NwsAlertDoc = Omit<NwsAlert, 'id' | 'polygons'> & { geometry?: string | null };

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
