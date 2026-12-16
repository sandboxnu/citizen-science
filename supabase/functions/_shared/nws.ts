export type NwsFeature = {
  geometry: unknown;
  properties: Record<string, unknown> & { id: string; sent: string; affectedZones?: string[] };
};

export type NwsZone = { id: string; name: string | null; geometry: unknown };

export const FLOOD_EVENTS = [
  "Flood Warning",
  "Flood Watch",
  "Flash Flood Warning",
  "Flash Flood Watch",
  "Flood Advisory",
];

const HEADERS = {
  "User-Agent": "(citizen-science-platform, https://github.com/sandboxnu/citizen-science)",
  Accept: "application/geo+json",
};

export function nwsAlertsUrl(area: string): string {
  const query = new URLSearchParams({ status: "actual", event: FLOOD_EVENTS.join(",") });
  if (area !== "US") query.set("area", area);
  return `https://api.weather.gov/alerts/active?${query}`;
}

export async function fetchNwsAlerts(area: string): Promise<NwsFeature[]> {
  const response = await fetch(nwsAlertsUrl(area), { headers: HEADERS });
  if (!response.ok) throw new Error(`NWS alerts request failed: ${response.status} ${response.statusText}`);
  const body = await response.json();
  if (!Array.isArray(body?.features)) throw new Error("NWS alerts response has no features list");
  return body.features.filter(
    (feature: Partial<NwsFeature>): feature is NwsFeature => typeof feature?.properties?.id === "string"
  );
}

export function nwsZoneId(url: string): string | undefined {
  const path = /\/zones\/([^?#]+)/.exec(url)?.[1]?.replace(/\/+$/, "");
  return path || undefined;
}

export function zonesCoveredBy(features: NwsFeature[]): Map<string, string> {
  const zones = new Map<string, string>();
  for (const { properties } of features) {
    for (const url of properties.affectedZones ?? []) {
      const id = nwsZoneId(url);
      if (id) zones.set(id, url);
    }
  }
  return zones;
}

export async function fetchNwsZones(
  zones: [id: string, url: string][]
): Promise<{ zones: NwsZone[]; failed: string[] }> {
  const fetched: NwsZone[] = [];
  const failed: string[] = [];
  for (const [id, url] of zones) {
    try {
      const response = await fetch(url, { headers: HEADERS });
      if (!response.ok) throw new Error(`${response.status}`);
      const zone = await response.json();
      if (!zone?.geometry) throw new Error("no geometry");
      fetched.push({ id, name: zone.properties?.name ?? null, geometry: zone.geometry });
    } catch {
      failed.push(id);
    }
  }
  return { zones: fetched, failed };
}
