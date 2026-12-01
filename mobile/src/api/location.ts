import * as Location from 'expo-location';

import { MOCK_USER_LOCATION } from '@/constants/mock-location';
import type { LatLng } from '@/lib/geo';

// Called once on submit and stored on the report: the device geocoder is rate-limited, so the feed can't geocode
// every post on load.
export async function getPlaceName(point: LatLng): Promise<string | undefined> {
  try {
    const [address] = await Location.reverseGeocodeAsync(point);
    const name = address?.district ?? address?.city ?? address?.subregion ?? address?.region;
    return name?.trim().slice(0, 100) || undefined;
  } catch {
    return undefined;
  }
}

// Same spot as the map's mock location when location permission is denied.
const FALLBACK_CENTER: LatLng = MOCK_USER_LOCATION;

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
