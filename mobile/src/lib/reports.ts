export type DisasterType = "flooding" | "earthquake" | "forest_fire";

/** Where a location or time came from: the photo's metadata, the device at upload, or the user. */
export type ValueSource = "photo" | "current" | "edited";

export type SubmitDuringDisasterReportInput = {
  userId: string;
  disasterType: DisasterType; // defaults to "flooding" in the UI, required here
  latitude: number;
  longitude: number;
  locationSource: ValueSource;
  observedAt: string; // auto-captured, user-editable in the UI
  observedAtSource: ValueSource;
  photoUrls: { url: string; latitude: number; longitude: number }[]; // already uploaded
  description?: string;
};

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

const CONCERN_TYPES: readonly string[] = Object.values(ConcernType);

export const isConcernType = (type: string): type is ConcernType => CONCERN_TYPES.includes(type);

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

export type Concern = {
  type: ConcernType;
  customLabel?: string; // only for ConcernType.Other
  latitude: number;
  longitude: number;
  locationSource: ValueSource;
  observedAt: string; // auto-captured, user-editable in the UI
  observedAtSource: ValueSource;
  damageRating?: number; // 1-5
  description?: string;
  photoUrls: { url: string; latitude: number; longitude: number }[]; // already uploaded
};

export type SubmitPostDisasterReportInput = {
  userId: string;
  disasterType: DisasterType;
  concerns: Concern[];
};
