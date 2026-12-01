import { useEffect, useState } from 'react';

import { fetchHazardZones } from '@/api/hazard-zones';
import type { HazardZone } from '@/lib/hazard-zones';

/** Hazard zones, loaded once. Empty until they load, or if loading fails. */
export function useHazardZones(): HazardZone[] {
  const [zones, setZones] = useState<HazardZone[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchHazardZones()
      .then((next) => {
        if (!cancelled) setZones(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return zones;
}
