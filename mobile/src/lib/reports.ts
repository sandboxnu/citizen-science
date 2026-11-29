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


/** Evidence types the app offers. The values are both stored in Firestore and shown on screen. */
export enum ConcernType {
  HighWaterline = "High Waterline",
  StandingWater = "Standing Water",
  ImpassableRoadway = "Impassable Roadway",
  BuildingWaterDamage = "Building Water Damage",
  InfrastructureDamage = "Infrastructure Damage",
  CropDamage = "Crop Damage",
  PowerUtilityDamage = "Power or Utility Damage",
  SubmergedVehicle = "Submerged Vehicle",
}

/** Evidence the user typed in themselves ("Other"), stored as they typed it. */
export type CustomConcernType = string & {};

const CONCERN_TYPES: readonly string[] = Object.values(ConcernType);

export const isConcernType = (type: string): type is ConcernType => CONCERN_TYPES.includes(type);

// Typed text that matches a ConcernType (ignoring case and extra spaces) becomes that type, so "standing water"
// isn't stored as custom evidence.
export const toConcernType = (text: string): ConcernType | CustomConcernType => {
  const cleaned = text.trim().replace(/\s+/g, " ");
  const match = CONCERN_TYPES.find((type) => type.toLowerCase() === cleaned.toLowerCase());
  return (match as ConcernType | undefined) ?? cleaned;
};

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
