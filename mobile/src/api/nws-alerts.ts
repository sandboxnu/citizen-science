import { collection, doc, getDoc, onSnapshot, type Unsubscribe } from '@react-native-firebase/firestore';

import { firestore } from '@/api/firebase';
import type { HazardPolygon } from '@/lib/hazard-zones';
import {
  NwsZoneDocSchema,
  isActiveNwsAlert,
  parseNwsAlertDocs,
  parsePolygons,
  toNwsAlerts,
  zoneIdsOf,
  type NwsAlert,
} from '@/lib/nws-alerts';

// Zone outlines don't change, so each is read from Firestore once per app session.
const zoneCache = new Map<string, HazardPolygon[]>();

async function loadZonePolygons(zoneIds: string[]): Promise<void> {
  const missing = [...new Set(zoneIds)].filter((id) => !zoneCache.has(id));
  await Promise.all(
    missing.map(async (id) => {
      try {
        const snapshot = await getDoc(doc(firestore, 'nws_zones', id));
        const zone = NwsZoneDocSchema.safeParse(snapshot.data());
        const polygons = zone.success ? parsePolygons(zone.data.geometry) : [];
        if (polygons.length > 0) zoneCache.set(id, polygons);
      } catch {
        // A zone that fails to load just isn't drawn; the next snapshot tries again.
      }
    })
  );
}

export function subscribeToNwsAlerts(
  onChange: (alerts: NwsAlert[]) => void,
  onError: (error: Error) => void,
  { includeInactive = false }: { includeInactive?: boolean } = {}
): Unsubscribe {
  // Zone loading is async, so a slow snapshot must not overwrite a newer one, or report after unsubscribing.
  let latest = 0;
  let unsubscribed = false;

  const unsubscribe = onSnapshot(
    collection(firestore, 'nws_alerts'),
    async (snapshot) => {
      const run = ++latest;
      const docs = parseNwsAlertDocs(snapshot.docs.map((alertDoc) => ({ id: alertDoc.id, data: alertDoc.data() })));
      await loadZonePolygons(
        docs
          .filter(({ data }) => !data.geometry && (includeInactive || isActiveNwsAlert(data)))
          .flatMap(({ data }) => zoneIdsOf(data))
      );
      if (unsubscribed || run !== latest) return;
      onChange(toNwsAlerts(docs, zoneCache, { includeInactive }));
    },
    onError
  );

  return () => {
    unsubscribed = true;
    unsubscribe();
  };
}
