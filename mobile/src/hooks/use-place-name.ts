import { useEffect, useState } from 'react';

import { getPlaceName } from '@/api/location';
import type { LatLng } from '@/lib/geo';

/** The neighborhood or city at `point`. `name` is undefined while loading or when the geocoder has no answer. */
export function usePlaceName(point: LatLng | null | undefined): { name: string | undefined; loading: boolean } {
  const latitude = point?.latitude;
  const longitude = point?.longitude;
  const [result, setResult] = useState<{ key: string; name: string | undefined }>();
  const key = latitude === undefined || longitude === undefined ? undefined : `${latitude},${longitude}`;

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    let cancelled = false;
    getPlaceName({ latitude, longitude }).then((name) => {
      if (!cancelled) setResult({ key: `${latitude},${longitude}`, name });
    });
    return () => {
      cancelled = true;
    };
  }, [latitude, longitude]);

  const resolved = result?.key === key;
  return { name: resolved ? result?.name : undefined, loading: key !== undefined && !resolved };
}
