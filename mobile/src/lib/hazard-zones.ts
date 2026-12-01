import { z } from 'zod';

import { EARTH_RADIUS_M, toRadians, type LatLng } from '@/lib/geo';

export type { LatLng };

export type HazardPolygon = {
  outer: LatLng[];
  holes: LatLng[][];
};

export type HazardZone = {
  id: string;
  polygons: HazardPolygon[];
};

/** A `hazard_zones/{id}` document. */
export const HazardZoneDocSchema = z.object({ geometry: z.string().optional() });

// GeoJSON positions are [longitude, latitude], sometimes with an altitude after.
const PositionSchema = z.tuple([z.number(), z.number()]).rest(z.number());
type Ring = z.infer<typeof PositionSchema>[];
const PolygonCoordinatesSchema = z.array(z.array(PositionSchema));

const GeometrySchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('Polygon'), coordinates: PolygonCoordinatesSchema }),
  z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(PolygonCoordinatesSchema) }),
]);

const toLatLng = (ring: Ring): LatLng[] => ring.map(([longitude, latitude]) => ({ latitude, longitude }));

const toHazardPolygon = ([outer = [], ...holes]: Ring[]): HazardPolygon => ({
  outer: toLatLng(outer),
  holes: holes.map(toLatLng),
});

/** Parses a GeoJSON geometry string. Throws if it isn't JSON or isn't a Polygon or MultiPolygon. */
export function parseHazardZoneGeometry(geometry: string): HazardPolygon[] {
  const parsed = GeometrySchema.parse(JSON.parse(geometry));
  if (parsed.type === 'MultiPolygon') {
    return parsed.coordinates.map(toHazardPolygon);
  }
  return [toHazardPolygon(parsed.coordinates)];
}

function pointInRing(point: LatLng, ring: LatLng[]): boolean {
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].longitude;
    const yi = ring[i].latitude;
    const xj = ring[j].longitude;
    const yj = ring[j].latitude;

    const intersects =
      yi > point.latitude !== yj > point.latitude &&
      point.longitude <
        ((xj - xi) * (point.latitude - yi)) / (yj - yi) + xi;

    if (intersects) inside = !inside;
  }

  return inside;
}

function isPointInHazardPolygon(point: LatLng, polygon: HazardPolygon): boolean {
  if (!pointInRing(point, polygon.outer)) return false;

  return !polygon.holes.some((hole) => pointInRing(point, hole));
}

function toLocalMeters(point: LatLng, origin: LatLng): { x: number; y: number } {
  const cosLat = Math.cos(toRadians(origin.latitude));
  return {
    x: toRadians(point.longitude - origin.longitude) * cosLat * EARTH_RADIUS_M,
    y: toRadians(point.latitude - origin.latitude) * EARTH_RADIUS_M,
  };
}

function distanceToSegmentMeters(center: LatLng, a: LatLng, b: LatLng): number {
  const p1 = toLocalMeters(a, center);
  const p2 = toLocalMeters(b, center);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const lengthSquared = dx * dx + dy * dy;

  const t =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, -(p1.x * dx + p1.y * dy) / lengthSquared));

  return Math.hypot(p1.x + t * dx, p1.y + t * dy);
}

function isRingWithinRadius(center: LatLng, radiusMeters: number, ring: LatLng[]): boolean {
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    if (distanceToSegmentMeters(center, ring[j], ring[i]) <= radiusMeters) return true;
  }
  return false;
}

/** Whether `center`, or any point within `radiusMeters` of it, is inside the polygon (and not in a hole). */
export function isLocationInHazardPolygon(
  center: LatLng,
  radiusMeters: number,
  polygon: HazardPolygon
): boolean {
  if (isPointInHazardPolygon(center, polygon)) return true;
  if (radiusMeters <= 0) return false;

  return [polygon.outer, ...polygon.holes].some((ring) =>
    isRingWithinRadius(center, radiusMeters, ring)
  );
}

export function isLocationInHazardZone(
  center: LatLng,
  accuracyMeters: number,
  polygons: HazardPolygon[]
): boolean {
  return polygons.some((polygon) =>
    isLocationInHazardPolygon(center, accuracyMeters, polygon)
  );
}
