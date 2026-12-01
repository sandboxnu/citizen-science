import { firestore } from '@/lib/firebase';
import { parseHazardZoneGeometry, type HazardPolygon } from '@/lib/hazard-zones';
import { collection, doc, getDoc, onSnapshot, type Unsubscribe } from '@react-native-firebase/firestore';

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

type NwsAlertDoc = Omit<NwsAlert, 'id' | 'polygons'> & { geometry?: string | null };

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

function zoneDocId(zoneUrl: string): string | undefined {
  const path = /\/zones\/([^?#]+)/.exec(zoneUrl)?.[1];
  return path?.replace(/\/+$/, '').replace(/\//g, '_');
}

const zoneCache = new Map<string, HazardPolygon[]>();

async function loadZonePolygons(zoneIds: string[]): Promise<void> {
  const missing = [...new Set(zoneIds)].filter((id) => !zoneCache.has(id));
  await Promise.all(
    missing.map(async (id) => {
      try {
        const snapshot = await getDoc(doc(firestore, 'nws_zones', id));
        const geometry = (snapshot.data() as { geometry?: string } | undefined)?.geometry;
        const polygons = parsePolygons(geometry);
        if (polygons.length > 0) zoneCache.set(id, polygons);
      } catch {
      }
    })
  );
}

const zoneIdsOf = (alert: NwsAlertDoc) =>
  (alert.affectedZones ?? []).map(zoneDocId).filter((id): id is string => !!id);

type SubscribeOptions = {
  includeInactive?: boolean;
};

export function subscribeToNwsAlerts(
  onChange: (alerts: NwsAlert[]) => void,
  onError: (error: Error) => void,
  { includeInactive = false }: SubscribeOptions = {}
): Unsubscribe {

  let latest = 0;
  let unsubscribed = false;

  const unsubscribe = onSnapshot(
    collection(firestore, 'nws_alerts'),
    async (snapshot) => {
      const run = ++latest;
      const docs = snapshot.docs
        .map((alertDoc) => ({ id: alertDoc.id, data: alertDoc.data() as NwsAlertDoc }))
        .filter(({ data }) => includeInactive || isActive(data));

      await loadZonePolygons(docs.filter(({ data }) => !data.geometry).flatMap(({ data }) => zoneIdsOf(data)));
      if (unsubscribed || run !== latest) return;

      onChange(
        docs.map(({ id, data: { geometry, ...fields } }) => ({
          ...fields,
          id,
          polygons: geometry
            ? parsePolygons(geometry)
            : zoneIdsOf(fields).flatMap((zoneId) => zoneCache.get(zoneId) ?? []),
        }))
      );
    },
    onError
  );

  return () => {
    unsubscribed = true;
    unsubscribe();
  };
}
