import {z} from "zod";

// One alert from api.weather.gov/alerts/active. Properties are kept as NWS
// sends them, but the fields the app reads must be there.
export const NWSFeatureSchema = z.object({
  geometry: z.unknown().nullable(),
  properties: z.looseObject({
    id: z.string().min(1),
    event: z.string(),
    messageType: z.string(),
    severity: z.string(),
    sent: z.string(),
    // Zone URLs; the outline comes from these when there's no geometry.
    affectedZones: z.array(z.string()).optional(),
  }),
});
export type NWSFeature = z.infer<typeof NWSFeatureSchema>;

// Features are checked one at a time, so one bad alert doesn't drop the rest.
export const NWSResponseSchema = z.object({features: z.array(z.unknown())});

// The dates pruneOldAlerts reads from a stored nws_alerts document.
export const NWSAlertDatesSchema = z.object({
  ends: z.string().nullish(),
  expires: z.string().nullish(),
});

// One zone from api.weather.gov/zones/..., as cacheZoneGeometries stores it.
export const NWSZoneResponseSchema = z.object({
  geometry: z.custom<object>(
    (value) => typeof value === "object" && value !== null,
    {message: "zone has no geometry"}
  ),
  properties: z.object({name: z.string().optional()}).optional(),
});
