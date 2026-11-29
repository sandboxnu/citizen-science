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
}

/** Evidence the user typed in themselves ("Other"), stored as snake_case text, e.g. "fallen_tree". */
export type CustomConcernType = string & {};

const CONCERN_TYPES: readonly string[] = Object.values(ConcernType);

export const isConcernType = (type: string): type is ConcernType => CONCERN_TYPES.includes(type);

// Turns user-entered text into a concern type: one of ConcernType if it matches, otherwise custom.
export const toConcernType = (text: string): ConcernType | CustomConcernType =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export type Concern = {
  type: ConcernType | CustomConcernType;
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
