import { GeoPoint, Timestamp, addDoc, collection, doc, getDoc, serverTimestamp } from '@react-native-firebase/firestore';
import { deleteObject, getDownloadURL, putFile, ref } from '@react-native-firebase/storage';

import { auth, firestore, storage } from '@/api/firebase';
import { getPlaceName } from '@/api/location';
import { encodeGeohash } from '@/lib/geo';
import { MAX_CONCERNS, type SubmitDuringDisasterReportInput, type SubmitPostDisasterReportInput } from '@/lib/reports';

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
        ...(c.customLabel !== undefined && { customLabel: c.customLabel }),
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
