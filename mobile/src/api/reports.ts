import { GeoPoint, Timestamp, addDoc, collection, doc, getDoc, serverTimestamp } from '@react-native-firebase/firestore';
import { deleteObject, getDownloadURL, putFile, ref } from '@react-native-firebase/storage';

import { auth, firestore, storage } from '@/api/firebase';
import { getPlaceName } from '@/api/location';
import { encodeGeohash } from '@/lib/geo';
import {
  SubmitDuringDisasterReportInputSchema,
  SubmitPostDisasterReportInputSchema,
  type SubmitDuringDisasterReportInput,
  type SubmitPostDisasterReportInput,
} from '@/lib/reports';
import { UserProfileSchema } from '@/lib/users';

// Copied onto reports because other users can't read /users. firestore.rules checks it matches the profile.
async function getUsername(userId: string): Promise<string> {
  const snapshot = await getDoc(doc(firestore, 'users', userId));
  const profile = UserProfileSchema.pick({ username: true }).safeParse(snapshot.data());
  if (!profile.success) {
    throw new Error('Your profile has no username');
  }
  return profile.data.username;
}

function assertSignedInAs(userId: string) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Must be signed in to submit a report');
  }
  if (userId !== currentUser.uid) {
    throw new Error('userId does not match the signed-in user');
  }
}

export async function submitPostDisasterReport(input: SubmitPostDisasterReportInput): Promise<string> {
  const { userId, disasterType, concerns } = SubmitPostDisasterReportInputSchema.parse(input);
  assertSignedInAs(userId);
  const [first] = concerns;
  const placeName = await getPlaceName(first);
  const report = await addDoc(collection(firestore, 'reports'), {
    userId,
    username: await getUsername(userId),
    ...(placeName && { placeName }),
    disasterType,
    createdAt: serverTimestamp(),
    // Multi-concern reports are placed at their first concern.
    geohash4: encodeGeohash(first),
    concerns: concerns.map((c) => ({
      type: c.type,
      ...(c.customLabel !== undefined && { customLabel: c.customLabel }),
      location: new GeoPoint(c.latitude, c.longitude),
      locationSource: c.locationSource,
      observedAt: Timestamp.fromDate(new Date(c.observedAt)),
      observedAtSource: c.observedAtSource,
      ...(c.damageRating !== undefined && { damageRating: c.damageRating }),
      ...(c.description !== undefined && { description: c.description }),
      photoUrls: c.photoUrls.map((p) => ({ url: p.url, location: new GeoPoint(p.latitude, p.longitude) })),
    })),
  });
  return report.id;
}

export async function submitDuringDisasterReport(input: SubmitDuringDisasterReportInput): Promise<void> {
  const report = SubmitDuringDisasterReportInputSchema.parse(input);
  assertSignedInAs(report.userId);
  const placeName = await getPlaceName(report);
  await addDoc(collection(firestore, 'reports'), {
    userId: report.userId,
    username: await getUsername(report.userId),
    ...(placeName && { placeName }),
    disasterType: report.disasterType,
    location: new GeoPoint(report.latitude, report.longitude),
    geohash4: encodeGeohash(report),
    locationSource: report.locationSource,
    observedAt: Timestamp.fromDate(new Date(report.observedAt)),
    observedAtSource: report.observedAtSource,
    createdAt: serverTimestamp(),
    photos: report.photoUrls.map((p) => ({ url: p.url, location: new GeoPoint(p.latitude, p.longitude) })),
    ...(report.description !== undefined && { description: report.description }),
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

// Also returns the Storage path, so a failed submission can delete the photo.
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
