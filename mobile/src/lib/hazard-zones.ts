import { z } from 'zod';

import type { LatLng } from '@/lib/geo';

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
