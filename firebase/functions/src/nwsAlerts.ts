import {z} from "zod";

// https://www.weather.gov/documentation/services-web-api#/default/alerts_active
export const NWSFeatureSchema = z.object({
  geometry: z.unknown().nullable(),
  properties: z
    .looseObject({
      id: z.string().min(1),
      event: z.string(),
      messageType: z.string(),
      severity: z.string(),
      sent: z.string(),
      affectedZones: z.array(z.url()).optional(),
    })
    .transform(({affectedZones, ...properties}) => ({
      ...properties,
      affectedZoneUrls: affectedZones,
    })),
});
export type NWSFeature = z.infer<typeof NWSFeatureSchema>;

// Features are checked one at a time, so one bad alert doesn't drop the rest.
export const NWSResponseSchema = z.object({features: z.array(z.unknown())});

export const NWSAlertDatesSchema = z.object({
  ends: z.string().nullish(),
  expires: z.string().nullish(),
});


export const NWSZoneResponseSchema = z.object({
  geometry: z.custom<object>(
    (value) => typeof value === "object" && value !== null,
    {message: "zone has no geometry"}
  ),
  properties: z.object({name: z.string().optional()}).optional(),
});
