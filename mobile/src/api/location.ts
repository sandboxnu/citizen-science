import * as Location from 'expo-location';

import type { LatLng } from '@/lib/geo';

// Same fallback as the map (Richards Hall, Northeastern) when location permission is denied.
const FALLBACK_CENTER: LatLng = { latitude: 42.3399, longitude: -71.0889 };

/** Where the feed is centered: the user's location, or Northeastern if it isn't available. */
export async function getFeedCenter(): Promise<LatLng> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return FALLBACK_CENTER;
    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 });
    const position = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return FALLBACK_CENTER;
  }
}
