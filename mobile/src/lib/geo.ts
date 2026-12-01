import geohash from 'ngeohash';

export type LatLng = { latitude: number; longitude: number };

export const EARTH_RADIUS_M = 6_371_000;
// Same sphere as distanceMeters, so the cell search never stops short of the haversine radius.
const METERS_PER_DEGREE_LAT = (EARTH_RADIUS_M * Math.PI) / 180;

export const METERS_PER_MILE = 1609.344;

/**
 * Geohash precision stored on reports as `geohash4` and used by the feed's radius query. A precision-4 cell is
 * 0.3516° lon x 0.1758° lat (~29 x 20 km at Boston), so a 50-mile radius is covered by ~50 cells: two
 * Firestore `in` queries of up to 30 values each.
 */
export const FEED_GEOHASH_PRECISION = 4;

export const encodeGeohash = ({ latitude, longitude }: LatLng, precision = FEED_GEOHASH_PRECISION): string =>
  geohash.encode(latitude, longitude, precision);

export const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle distance in meters (haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/**
 * Every geohash cell (at FEED_GEOHASH_PRECISION) that overlaps a circle: the cells covering the circle's bounding
 * box, minus those whose nearest point is outside the radius.
 */
export function geohashCellsInRadius(center: LatLng, radiusMeters: number): string[] {
  const dLat = radiusMeters / METERS_PER_DEGREE_LAT;
  // Widest longitude the circle reaches (slightly poleward of the center), not the width at the center.
  const sinRatio = Math.sin(radiusMeters / EARTH_RADIUS_M) / Math.cos(toRadians(center.latitude));
  const dLon = sinRatio >= 1 ? 180 : (Math.asin(sinRatio) * 180) / Math.PI;
  const south = clamp(center.latitude - dLat, -90, 90);
  const north = clamp(center.latitude + dLat, -90, 90);
  const west = center.longitude - dLon;
  const east = center.longitude + dLon;

  // `bboxes` doesn't wrap around the antimeridian, so a box that crosses it is split in two.
  const boxes: [number, number][] =
    west < -180 ? [[west + 360, 180], [-180, east]] : east > 180 ? [[west, 180], [-180, east - 360]] : [[west, east]];
  const cells = boxes.flatMap(([w, e]) => geohash.bboxes(south, w, north, e, FEED_GEOHASH_PRECISION));

  return [...new Set(cells)].filter((cell) => {
    const [minLat, minLon, maxLat, maxLon] = geohash.decode_bbox(cell);
    // For a cell across the antimeridian, measure from the center's longitude shifted onto the cell's side.
    let lon = center.longitude;
    if (lon - maxLon > 180) lon -= 360;
    else if (minLon - lon > 180) lon += 360;
    const nearest = { latitude: clamp(center.latitude, minLat, maxLat), longitude: clamp(lon, minLon, maxLon) };
    return distanceMeters(center, nearest) <= radiusMeters;
  });
}
