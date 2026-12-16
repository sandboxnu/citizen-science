import { getPlaceName } from '@/api/location';
import { supabase } from '@/api/supabase';
import type { Json } from '@/lib/database.types';
import {
  SubmitDuringDisasterReportInputSchema,
  SubmitPostDisasterReportInputSchema,
  type SubmitDuringDisasterReportInput,
  type SubmitPostDisasterReportInput,
} from '@/lib/reports';

const BUCKET = 'report-photos';

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
  webp: 'image/webp',
};

type Photo = { path: string; latitude: number; longitude: number };

const toPhotoRow = ({ path, latitude, longitude }: Photo) => ({ storage_path: path, latitude, longitude });

async function assertSignedInAs(userId: string) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Must be signed in to submit a report');
  if (data.session.user.id !== userId) throw new Error('userId does not match the signed-in user');
}

async function submit(payload: Json): Promise<string> {
  const { data, error } = await supabase.rpc('submit_report', { payload });
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('submit_report returned no id');
  return data;
}

export async function submitPostDisasterReport(input: SubmitPostDisasterReportInput): Promise<string> {
  const { userId, disasterType, concerns } = SubmitPostDisasterReportInputSchema.parse(input);
  await assertSignedInAs(userId);
  const placeName = await getPlaceName(concerns[0]);
  return submit({
    kind: 'post',
    disaster_type: disasterType,
    place_name: placeName,
    concerns: concerns.map((c) => ({
      type: c.type,
      custom_label: c.customLabel,
      latitude: c.latitude,
      longitude: c.longitude,
      location_source: c.locationSource,
      observed_at: c.observedAt,
      observed_at_source: c.observedAtSource,
      damage_rating: c.damageRating,
      description: c.description,
      photos: c.photos.map(toPhotoRow),
    })),
  });
}

export async function submitDuringDisasterReport(input: SubmitDuringDisasterReportInput): Promise<string> {
  const report = SubmitDuringDisasterReportInputSchema.parse(input);
  await assertSignedInAs(report.userId);
  const placeName = await getPlaceName(report);
  return submit({
    kind: 'during',
    disaster_type: report.disasterType,
    place_name: placeName,
    concerns: [
      {
        latitude: report.latitude,
        longitude: report.longitude,
        location_source: report.locationSource,
        observed_at: report.observedAt,
        observed_at_source: report.observedAtSource,
        description: report.description,
        photos: report.photos.map(toPhotoRow),
      },
    ],
  });
}

export async function uploadReportPhoto(
  userId: string,
  localUri: string,
  onStored?: (path: string) => void,
): Promise<string> {
  const extension = localUri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  const contentType = CONTENT_TYPES[extension] ?? 'image/jpeg';
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension in CONTENT_TYPES ? extension : 'jpg'}`;
  const path = `${userId}/${fileName}`;
  const bytes = await fetch(localUri).then((response) => response.arrayBuffer());
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType });
  if (error) throw error;
  onStored?.(path);
  return path;
}

export async function deleteReportPhotos(paths: string[]): Promise<void> {
  if (paths.length > 0) await supabase.storage.from(BUCKET).remove(paths);
}
