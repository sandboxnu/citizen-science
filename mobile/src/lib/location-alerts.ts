import { METERS_PER_MILE } from '@/lib/geo';
import { isLocationInHazardZone, type LatLng } from '@/lib/hazard-zones';
import type { NwsAlert } from '@/lib/nws-alerts';

export const INACTIVE_DISASTER_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
export const ALERT_RADIUS_MILES = 10;
export const ALERT_RADIUS_METERS = ALERT_RADIUS_MILES * METERS_PER_MILE;

export type LocationAlert = {
  type: 'flood' | 'boundary';
  id: string;
  alert: NwsAlert;
  startDate: string;
  endDate: string;
};

const parse = (iso: string | undefined) => {
  const time = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(time) ? time : undefined;
};

function latestMessages(alerts: NwsAlert[]): NwsAlert[] {
  const replaced = new Set(alerts.flatMap((alert) => alert.references?.map((ref) => ref.identifier) ?? []));
  return alerts.filter((alert) => !replaced.has(alert.id));
}

function eventOf(alert: NwsAlert, byId: Map<string, NwsAlert>) {
  const replaced = (alert.references ?? [])
    .map((ref) => byId.get(ref.identifier))
    .filter((other): other is NwsAlert => !!other);
  const source = alert.messageType === 'Cancel' ? (replaced[0] ?? alert) : alert;

  const start = parse(source.onset) ?? parse(source.effective) ?? parse(source.sent);
  const scheduledEnd = parse(source.ends) ?? parse(source.expires);
  const end = alert.messageType === 'Cancel' ? parse(alert.sent) : scheduledEnd;
  const polygons = alert.polygons.length > 0 ? alert.polygons : replaced.flatMap((other) => other.polygons);
  return { start, end, polygons, cancelled: alert.messageType === 'Cancel' };
}

export function getLocationAlerts(
  alerts: NwsAlert[],
  location: LatLng,
  accuracyMeters: number,
  now: number = Date.now()
): LocationAlert[] {
  const byId = new Map(alerts.map((alert) => [alert.id, alert]));
  const results: LocationAlert[] = [];

  for (const alert of latestMessages(alerts)) {
    const { start, end, polygons, cancelled } = eventOf(alert, byId);
    if (start === undefined) continue;
    if (end !== undefined && now - end > INACTIVE_DISASTER_WINDOW_MS) continue;
    if (!isLocationInHazardZone(location, accuracyMeters + ALERT_RADIUS_METERS, polygons)) continue;

    const dates = {
      alert,
      startDate: new Date(start).toISOString(),
      endDate: new Date(end ?? start).toISOString(),
    };
    if (!cancelled) {
      results.push({ type: 'flood', id: `flood-${alert.id}`, ...dates });
    }
    const atZone = isLocationInHazardZone(location, accuracyMeters, polygons);
    if (atZone && start <= now && (end === undefined || start <= end)) {
      results.push({ type: 'boundary', id: `boundary-${alert.id}`, ...dates });
    }
  }
  return results;
}
