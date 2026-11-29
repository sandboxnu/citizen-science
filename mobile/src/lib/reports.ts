// Report types and evidence (concern) types. No Firebase here; api/reports.ts submits reports.

export type DisasterType = "flooding" | "earthquake" | "forest_fire";

export type LocationSource = "photo" | "current" | "edited";

export type ObservedAtSource = "photo" | "current" | "edited";

export type SubmitDuringDisasterReportInput = {
  userId: string;
  disasterType: DisasterType; // defaults to "flooding" in the UI, required here
  latitude: number;
  longitude: number;
  locationSource: LocationSource;
  observedAt: string; // auto-captured, user-editable in the UI
  observedAtSource: ObservedAtSource;
  photoUrls: { url: string; latitude: number; longitude: number }[]; // already-uploaded Storage URLs and locations 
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
  locationSource: LocationSource;
  observedAt: string; // auto-captured, user-editable in the UI
  observedAtSource: ObservedAtSource;
  damageRating: number; // required, 1-5
  description?: string; // optional
  photoUrls: { url: string; latitude: number; longitude: number }[]; // already-uploaded Storage URLs and locations, multiple per concern
};

export type SubmitPostDisasterReportInput = {
  userId: string;
  disasterType: DisasterType;
  concerns: Concern[];
};
