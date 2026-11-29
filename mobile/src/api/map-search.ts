import * as Location from 'expo-location';

import PlaceSearch from '../../modules/place-search';
import type { LatLng } from '@/lib/geo';
import {
  PLACE_ZOOM_DELTA,
  describe,
  distanceKm,
  leadingHouseNumber,
  matchKind,
  tokenize,
  type PinnedPlace,
  type PlaceResult,
} from '@/lib/map-search';

const MAX_PLACE_RESULTS = 4;
// Geocoder hits to reverse-geocode and fuzzy-check before keeping the best few.
const MAX_GEOCODE_CANDIDATES = 5;
// MapKit ranks suggestions inside this radius of the user first; farther ones still appear.
const SEARCH_BIAS_RADIUS_METERS = 50_000;

// Places matching `query`, nearby ones first. Uses Apple Maps search where it's built in (iOS),
// which lists every match ("31 Mohave Rd" in Worcester and Medfield) plus businesses and
// landmarks; elsewhere falls back to the platform geocoder. Resolves to null when the search
// itself failed (offline, service error), so callers can tell that apart from no matches.
export async function searchPlaces(query: string, origin: LatLng): Promise<PlaceResult[] | null> {
  return PlaceSearch ? searchMapKit(PlaceSearch, query, origin) : searchGeocoder(query, origin);
}

async function searchMapKit(
  mapKit: NonNullable<typeof PlaceSearch>,
  query: string,
  origin: LatLng
): Promise<PlaceResult[] | null> {
  try {
    const suggestions = await mapKit.autocomplete(
      query,
      origin.latitude,
      origin.longitude,
      SEARCH_BIAS_RADIUS_METERS
    );
    return suggestions.slice(0, MAX_PLACE_RESULTS).map(({ id, title, subtitle }) => ({
      id,
      name: title,
      subtitle: subtitle.replace(/,?\s*United States$/, '') || undefined,
      resolve: async () => {
        const place = await mapKit.resolve(id).catch(() => null);
        if (!place) return null;
        return {
          id,
          name: title,
          coordinate: { latitude: place.latitude, longitude: place.longitude },
          zoomDelta: PLACE_ZOOM_DELTA[place.kind],
        };
      },
    }));
  } catch {
    return null;
  }
}

// Platform geocoder (CLGeocoder on iOS), closest to `origin` first. Hits that don't fuzzy-match
// the query are dropped, and each is labeled at the level the query names (a city search shows
// the city, not a street near its center).
async function searchGeocoder(query: string, origin: LatLng): Promise<PlaceResult[] | null> {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];
  const houseNumber = leadingHouseNumber(query);
  try {
    const hits = (await Location.geocodeAsync(query))
      .sort((a, b) => distanceKm(origin, a) - distanceKm(origin, b))
      .slice(0, MAX_GEOCODE_CANDIDATES);
    const candidates = await Promise.all(
      hits.map(async ({ latitude, longitude }, i): Promise<PinnedPlace & { subtitle?: string } | null> => {
        const [address] = await Location.reverseGeocodeAsync({ latitude, longitude }).catch(() => []);
        if (!address) return null;
        const kind = matchKind(queryTokens, houseNumber, address);
        if (!kind) return null;
        return {
          id: `${latitude},${longitude},${i}`,
          ...describe(kind, address, query.trim(), houseNumber),
          coordinate: { latitude, longitude },
          zoomDelta: PLACE_ZOOM_DELTA[kind],
        };
      })
    );
    const seen = new Set<string>();
    return candidates
      .filter((place): place is NonNullable<typeof place> => {
        if (!place) return false;
        const key = `${place.name}|${place.subtitle ?? ''}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, MAX_PLACE_RESULTS)
      .map(({ subtitle, ...pinned }) => ({
        id: pinned.id,
        name: pinned.name,
        subtitle,
        resolve: async () => pinned,
      }));
  } catch {
    return null;
  }
}
