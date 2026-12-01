export type LatLng = { latitude: number; longitude: number };

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz';
const EARTH_RADIUS_M = 6_371_000;
// Same sphere as distanceMeters, so the cell search never stops short of the haversine radius.
const METERS_PER_DEGREE_LAT = (EARTH_RADIUS_M * Math.PI) / 180;

export const METERS_PER_MILE = 1609.344;

/**
 * Geohash precision stored on reports as `geohash4` and used by the feed's radius query. A precision-4 cell is
 * 0.3516° lon x 0.1758° lat (~29 x 20 km at Boston), so a 50-mile radius is covered by ~50 cells: two
 * Firestore `in` queries of up to 30 values each.
 */
export const FEED_GEOHASH_PRECISION = 4;

const CELL_LON_DEG = 360 / 2 ** Math.ceil((FEED_GEOHASH_PRECISION * 5) / 2);
const CELL_LAT_DEG = 180 / 2 ** Math.floor((FEED_GEOHASH_PRECISION * 5) / 2);

export function encodeGeohash({ latitude, longitude }: LatLng, precision = FEED_GEOHASH_PRECISION): string {
  let latMin = -90;
  let latMax = 90;
  let lonMin = -180;
  let lonMax = 180;
  let hash = '';
  let bits = 0;
  let value = 0;
  let evenBit = true; // Geohash interleaves bits starting with longitude.
  while (hash.length < precision) {
    if (evenBit) {
      const mid = (lonMin + lonMax) / 2;
      if (longitude >= mid) {
        value = value * 2 + 1;
        lonMin = mid;
      } else {
        value *= 2;
        lonMax = mid;
      }
    } else {
      const mid = (latMin + latMax) / 2;
      if (latitude >= mid) {
        value = value * 2 + 1;
        latMin = mid;
      } else {
        value *= 2;
        latMax = mid;
      }
    }
    evenBit = !evenBit;
    if (++bits === 5) {
      hash += BASE32[value];
      bits = 0;
      value = 0;
    }
  }
  return hash;
}

/** Great-circle distance in meters (haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

const wrapLon = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/**
 * Every precision-4 geohash cell that overlaps a circle. Walks the cell grid over the circle's bounding box and
 * drops cells whose nearest point is outside the radius.
 */
export function geohashCellsInRadius(center: LatLng, radiusMeters: number): string[] {
  const dLat = radiusMeters / METERS_PER_DEGREE_LAT;
  // Widest longitude the circle reaches (slightly poleward of the center), not the width at the center.
  const sinRatio = Math.sin(radiusMeters / EARTH_RADIUS_M) / Math.cos((center.latitude * Math.PI) / 180);
  const dLon = sinRatio >= 1 ? 180 : (Math.asin(sinRatio) * 180) / Math.PI;

  // Snap the box to the cell grid so each step lands inside a distinct cell.
  const latStart = Math.floor((clamp(center.latitude - dLat, -90, 90) + 90) / CELL_LAT_DEG) * CELL_LAT_DEG - 90;
  const latEnd = clamp(center.latitude + dLat, -90, 90);
  const lonStart = Math.floor((center.longitude - dLon + 180) / CELL_LON_DEG) * CELL_LON_DEG - 180;
  const lonEnd = center.longitude + dLon;

  const cells = new Set<string>();
  for (let lat = latStart; lat < latEnd; lat += CELL_LAT_DEG) {
    for (let lon = lonStart; lon < lonEnd; lon += CELL_LON_DEG) {
      const nearest = {
        latitude: clamp(center.latitude, lat, lat + CELL_LAT_DEG),
        longitude: wrapLon(clamp(center.longitude, lon, lon + CELL_LON_DEG)),
      };
      if (distanceMeters(center, nearest) > radiusMeters) continue;
      cells.add(
        encodeGeohash({
          latitude: clamp(lat + CELL_LAT_DEG / 2, -90, 90),
          longitude: wrapLon(lon + CELL_LON_DEG / 2),
        })
      );
    }
  }
  return [...cells];
}
