import { z } from "zod";

export const DisasterTypeSchema = z.enum(["flooding", "earthquake", "forest_fire"]);
export type DisasterType = z.infer<typeof DisasterTypeSchema>;

/** Where a location or time came from: the photo's metadata, the device at upload, or the user. */
export const ValueSourceSchema = z.enum(["photo", "current", "edited"]);
export type ValueSource = z.infer<typeof ValueSourceSchema>;

const LatitudeSchema = z.number().min(-90).max(90);
const LongitudeSchema = z.number().min(-180).max(180);

// A photo already uploaded to Storage, with where it was taken.
const UploadedPhotoSchema = z.object({ url: z.url(), latitude: LatitudeSchema, longitude: LongitudeSchema });

// Limits match firebase/firestore.rules.
export const SubmitDuringDisasterReportInputSchema = z.object({
  userId: z.string().min(1),
  disasterType: DisasterTypeSchema,
  latitude: LatitudeSchema,
  longitude: LongitudeSchema,
  locationSource: ValueSourceSchema,
  observedAt: z.iso.datetime(),
  observedAtSource: ValueSourceSchema,
  photoUrls: z.array(UploadedPhotoSchema).max(20),
  description: z.string().max(2000).optional(),
});
export type SubmitDuringDisasterReportInput = z.infer<typeof SubmitDuringDisasterReportInputSchema>;

/** Evidence types the app offers. The values are what's stored in Firestore, so don't change them. */
export enum ConcernType {
  HighWaterline = "high_waterline",
  StandingWater = "standing_water",
  ImpassableRoadway = "impassable_roadway",
  BuildingWaterDamage = "building_water_damage",
  InfrastructureDamage = "infrastructure_damage",
  CropDamage = "crop_damage",
  PowerUtilityDamage = "power_utility_damage",
  SubmergedVehicle = "submerged_vehicle",
  /** Evidence the user typed in themselves. Their text goes in `customLabel`. */
  Other = "other",
}

export const SEVERITY_LEVELS = [
  { label: "Low", description: "Little or no damage. Nothing needs to be done." },
  { label: "Minor", description: "Small or limited damage. Easy to fix or clean up." },
  { label: "Moderate", description: "Noticeable damage. Still usable but needs repair." },
  { label: "High", description: "Serious damage. Unsafe or unusable until it’s fixed." },
  { label: "Critical", description: "Severe damage. Immediate danger or risk to life." },
] as const;

/** A whole number from 1 (Low) to 5 (Critical), one per entry in SEVERITY_LEVELS. */
export const DamageRatingSchema = z.number().int().min(1).max(5);

/** The level for a 1-5 damage rating, clamped so a bad stored value still shows something. */
export const severityLevel = (rating: number) =>
  SEVERITY_LEVELS[Math.min(Math.max(Math.round(rating), 1), SEVERITY_LEVELS.length) - 1];

// Most concerns one post-disaster report can hold. Must match the cap in firebase/firestore.rules.
export const MAX_CONCERNS = 20;

export const CONCERN_LABELS: Record<ConcernType, string> = {
  [ConcernType.HighWaterline]: "High Waterline",
  [ConcernType.StandingWater]: "Standing Water",
  [ConcernType.ImpassableRoadway]: "Impassable Roadway",
  [ConcernType.BuildingWaterDamage]: "Building Water Damage",
  [ConcernType.InfrastructureDamage]: "Infrastructure Damage",
  [ConcernType.CropDamage]: "Crop Damage",
  [ConcernType.PowerUtilityDamage]: "Power or Utility Damage",
  [ConcernType.SubmergedVehicle]: "Submerged Vehicle",
  [ConcernType.Other]: "Other",
};

export const ConcernTypeSchema = z.enum(ConcernType);

export const isConcernType = (type: string): type is ConcernType => ConcernTypeSchema.safeParse(type).success;

export const concernLabel = (type: ConcernType, customLabel?: string): string =>
  type === ConcernType.Other && customLabel
    ? customLabel.charAt(0).toUpperCase() + customLabel.slice(1)
    : CONCERN_LABELS[type];

// Typed text that matches a built-in label (ignoring case and extra spaces) becomes that type, so "standing
// water" isn't stored as Other.
export const toConcern = (text: string): { type: ConcernType; customLabel?: string } => {
  const cleaned = text.trim().replace(/\s+/g, " ");
  const match = (Object.keys(CONCERN_LABELS) as ConcernType[]).find(
    (type) => type !== ConcernType.Other && CONCERN_LABELS[type].toLowerCase() === cleaned.toLowerCase()
  );
  return match ? { type: match } : { type: ConcernType.Other, customLabel: cleaned };
};

export const ConcernSchema = z
  .object({
    type: ConcernTypeSchema,
    customLabel: z.string().min(1).max(100).optional(),
    latitude: LatitudeSchema,
    longitude: LongitudeSchema,
    locationSource: ValueSourceSchema,
    observedAt: z.iso.datetime(),
    observedAtSource: ValueSourceSchema,
    damageRating: DamageRatingSchema.optional(),
    description: z.string().optional(),
    photoUrls: z.array(UploadedPhotoSchema).min(1),
  })
  .refine((concern) => (concern.type === ConcernType.Other) === (concern.customLabel !== undefined), {
    message: "customLabel is required for Other evidence and not allowed otherwise",
    path: ["customLabel"],
  });
export type Concern = z.infer<typeof ConcernSchema>;

export const SubmitPostDisasterReportInputSchema = z.object({
  userId: z.string().min(1),
  disasterType: DisasterTypeSchema,
  concerns: z.array(ConcernSchema).nonempty().max(MAX_CONCERNS),
});
export type SubmitPostDisasterReportInput = z.infer<typeof SubmitPostDisasterReportInputSchema>;
