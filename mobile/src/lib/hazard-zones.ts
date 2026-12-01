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

export type HazardZoneDoc = {
  geometry?: string;
};

type GeoJsonPolygon = { type: 'Polygon'; coordinates: [number, number][][] };
type GeoJsonMultiPolygon = { type: 'MultiPolygon'; coordinates: [number, number][][][] };

const toLatLng = (ring: [number, number][]): LatLng[] =>
  ring.map(([longitude, latitude]) => ({ latitude, longitude }));

const toHazardPolygon = ([outer = [], ...holes]: [number, number][][]): HazardPolygon => ({
  outer: toLatLng(outer),
  holes: holes.map(toLatLng),
});

export function parseHazardZoneGeometry(geometry: string): HazardPolygon[] {
  const parsed = JSON.parse(geometry) as GeoJsonPolygon | GeoJsonMultiPolygon;

  if (parsed.type === 'MultiPolygon') {
    return parsed.coordinates.map(toHazardPolygon);
  }
  return [toHazardPolygon(parsed.coordinates)];
}
