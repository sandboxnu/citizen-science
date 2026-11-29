import { auth, firestore, storage } from '@/lib/firebase';
import { GeoPoint, Timestamp, addDoc, collection, doc, getDoc, serverTimestamp } from '@react-native-firebase/firestore';
import { deleteObject, getDownloadURL, putFile, ref } from '@react-native-firebase/storage';
import * as Location from 'expo-location';

import { encodeGeohash, type LatLng } from '@/lib/geo';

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


// Most concerns one post-disaster report can hold. Must match the cap in firebase/firestore.rules.
export const MAX_CONCERNS = 20;

export const KNOWN_CONCERN_TYPES = [
  "high_waterline",
  "standing_water",
  "impassable_roadway",
  "building_water_damage",
  "infrastructure_damage",
  "crop_damage",
  "power_utility_damage",
  "submerged_vehicle",
] as const;

export type KnownConcernType = (typeof KNOWN_CONCERN_TYPES)[number];

export type ConcernType = KnownConcernType | (string & {});

export const isKnownConcernType = (type: string): type is KnownConcernType =>
  (KNOWN_CONCERN_TYPES as readonly string[]).includes(type);

// Turns user-entered text into a concern type.
export const toConcernType = (text: string): ConcernType =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

export type Concern = {
  type: ConcernType;
  latitude: number;
  longitude: number;
  locationSource: LocationSource;
  observedAt: string; // auto-captured, user-editable in the UI
  observedAtSource: ObservedAtSource;
  damageRating?: number; 
  description?: string;
  photoUrls: { url: string; latitude: number; longitude: number }[]; // already-uploaded Storage URLs and locations, multiple per concern
};

export type SubmitPostDisasterReportInput = {
  userId: string;
  disasterType: DisasterType;
  concerns: Concern[];
};

// The neighborhood (e.g. "Fenway") or else the city a report was made in, shown as the feed's location tag. Reports
// store a name rather than geocoding on every feed load, which the device geocoder rate-limits. Returns undefined
// when the geocoder fails (offline, no result), so a report can still be submitted without one.
async function getPlaceName(point: LatLng): Promise<string | undefined> {
  try {
    const [address] = await Location.reverseGeocodeAsync(point);
    const name = address?.district ?? address?.city ?? address?.subregion ?? address?.region;
    return name?.trim().slice(0, 100) || undefined;
  } catch {
    return undefined;
  }
}

// Reports carry the author's username so the community feed can show it; other users can't read /users.
// firestore.rules checks it matches the profile.
async function getUsername(userId: string): Promise<string> {
  const snapshot = await getDoc(doc(firestore, 'users', userId));
  const username = (snapshot.data() as { username?: string } | undefined)?.username;
  if (!username) {
    throw new Error('Your profile has no username');
  }
  return username;
}

export async function submitPostDisasterReport(
  input: SubmitPostDisasterReportInput
): Promise<string> {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error('Must be signed in to submit a report');
    }
    if (input.userId !== currentUser.uid) {
      throw new Error('userId does not match the signed-in user');
    }
    if (input.concerns.length === 0 || input.concerns.length > MAX_CONCERNS) {
      throw new Error(`A report must have 1-${MAX_CONCERNS} concerns, got ${input.concerns.length}`);
    }
    const concerns = input.concerns.map((c) => {
      const observedAt = new Date(c.observedAt);
      if (Number.isNaN(observedAt.getTime())) {
        throw new Error(`Invalid observedAt for concern ${c.type}: ${c.observedAt}`);
      }
      return {
        type: c.type,
        location: new GeoPoint(c.latitude, c.longitude),
        locationSource: c.locationSource,
        observedAt: Timestamp.fromDate(observedAt),
        observedAtSource: c.observedAtSource,
        ...(c.damageRating !== undefined && { damageRating: c.damageRating }),
        ...(c.description !== undefined && { description: c.description }),
        photoUrls: c.photoUrls.map((p) => ({
          url: p.url,
          location: new GeoPoint(p.latitude, p.longitude),
        })),
      };
    });
    const [first] = input.concerns;
    if (!first) {
      throw new Error('A report needs at least one concern');
    }
    const placeName = await getPlaceName(first);
    const ref = await addDoc(collection(firestore, 'reports'), {
      userId: input.userId,
      username: await getUsername(input.userId),
      ...(placeName && { placeName }),
      disasterType: input.disasterType,
      createdAt: serverTimestamp(),
      // Feed radius queries match on this cell. Multi-concern reports are placed at their first concern.
      geohash4: encodeGeohash(first),
      concerns,
    });
  return ref.id;
}


export async function submitDuringDisasterReport(
  input: SubmitDuringDisasterReportInput
): Promise<void> {
  const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Must be signed in to submit a report');
    }
    if (input.userId !== currentUser.uid) {
      throw new Error('userId does not match the signed-in user');
    }
  const observedAt = new Date(input.observedAt);
  if (Number.isNaN(observedAt.getTime())) {
    throw new Error(`Invalid observedAt: ${input.observedAt}`);
  }
  const placeName = await getPlaceName(input);
  await addDoc(collection(firestore, 'reports'), {
    userId: input.userId,
    username: await getUsername(input.userId),
    ...(placeName && { placeName }),
    disasterType: input.disasterType,
    location: new GeoPoint(input.latitude, input.longitude),
    // Feed radius queries match on this cell.
    geohash4: encodeGeohash(input),
    locationSource: input.locationSource,
    observedAt: Timestamp.fromDate(observedAt),
    observedAtSource: input.observedAtSource,
    createdAt: serverTimestamp(), 
    photos: input.photoUrls.map((p) => ({
      url: p.url,
      location: new GeoPoint(p.latitude, p.longitude),
    })),
    ...(input.description !== undefined && { description: input.description }),
  });
}



const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
  webp: 'image/webp',
};

export type UploadedReportPhoto = { url: string; path: string };

// Uploads a local photo to reports/{uid}/ in Storage and returns its download URL, plus its path so a failed
// submission can delete it again.

export async function uploadReportPhoto(
  userId: string,
  localUri: string,
  onStored?: (path: string) => void,
): Promise<UploadedReportPhoto> {
  const extension = localUri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  const contentType = CONTENT_TYPES[extension] ?? 'image/jpeg';
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension in CONTENT_TYPES ? extension : 'jpg'}`;
  const path = `reports/${userId}/${fileName}`;
  const photoRef = ref(storage, path);
  await putFile(photoRef, localUri, { contentType });
  onStored?.(path);
  return { url: await getDownloadURL(photoRef), path };
}

export async function deleteReportPhotos(paths: string[]): Promise<void> {
  await Promise.allSettled(paths.map((path) => deleteObject(ref(storage, path))));
}
