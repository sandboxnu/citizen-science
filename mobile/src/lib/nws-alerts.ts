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
};

export type NwsAlertDoc = Omit<NwsAlert, 'id' | 'polygons'> & { geometry?: string | null };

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

/** The active alerts among `nws_alerts` documents, with their geometry parsed into polygons. */
export function toActiveNwsAlerts(docs: { id: string; data: NwsAlertDoc }[]): NwsAlert[] {
  return docs
    .filter(({ data }) => isActive(data))
    .map(({ id, data: { geometry, ...fields } }) => ({ ...fields, id, polygons: parsePolygons(geometry) }));
}
