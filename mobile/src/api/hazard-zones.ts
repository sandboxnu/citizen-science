import { collection, getDocs } from '@react-native-firebase/firestore';

import { firestore } from '@/api/firebase';
import { HazardZoneDocSchema, parseHazardZoneGeometry, type HazardZone } from '@/lib/hazard-zones';

export async function fetchHazardZones(): Promise<HazardZone[]> {
  const snapshot = await getDocs(collection(firestore, 'hazard_zones'));

  const zones: HazardZone[] = [];
  for (const doc of snapshot.docs) {
    const data = HazardZoneDocSchema.safeParse(doc.data());
    if (!data.success || !data.data.geometry) continue;

    try {
      const polygons = parseHazardZoneGeometry(data.data.geometry).filter((polygon) => polygon.outer.length > 0);
      if (polygons.length === 0) continue;
      zones.push({ id: doc.id, polygons });
    } catch {
      continue;
    }
  }
  return zones;
}
