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
  }),
});
export type NWSFeature = z.infer<typeof NWSFeatureSchema>;

// Features are checked one at a time, so one bad alert doesn't drop the rest.
export const NWSResponseSchema = z.object({features: z.array(z.unknown())});
