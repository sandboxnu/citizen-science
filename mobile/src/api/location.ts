import * as Location from 'expo-location';

import { MOCK_USER_LOCATION } from '@/constants/mock-location';
import type { LatLng } from '@/lib/geo';

// Stored on the report at submit: the device geocoder is rate-limited, so the feed can't geocode every post on load.
export async function getPlaceName(point: LatLng): Promise<string | undefined> {
  try {
    const [address] = await Location.reverseGeocodeAsync(point);
    const name = address?.district ?? address?.city ?? address?.subregion ?? address?.region;
    return name?.trim().slice(0, 100) || undefined;
  } catch {
    return undefined;
  }
}

const FALLBACK_CENTER: LatLng = MOCK_USER_LOCATION;

const CURRENT_POSITION_TIMEOUT_MS = 3000;

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T | null> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });

const toLatLng = (position: Location.LocationObject): LatLng => ({
  latitude: position.coords.latitude,
  longitude: position.coords.longitude,
});

export async function getFeedCenter(): Promise<LatLng> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return FALLBACK_CENTER;
    const recent = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 });
    if (recent) return toLatLng(recent);
    const current = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      CURRENT_POSITION_TIMEOUT_MS
    ).catch(() => null);
    if (current) return toLatLng(current);

    const stale = await Location.getLastKnownPositionAsync();
    return stale ? toLatLng(stale) : FALLBACK_CENTER;
  } catch {
    return FALLBACK_CENTER;
  }
}
