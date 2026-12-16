import { z } from 'zod';

import { supabase } from '@/api/supabase';
import { FeedRowSchema, photoPathsOf, toFeedPost, type FeedPost, type FeedRow } from '@/lib/feed';
import { METERS_PER_MILE, type LatLng } from '@/lib/geo';

export const FEED_PAGE_SIZE = 10;
export const FEED_RADIUS_MILES = 50;
const FEED_RADIUS_METERS = FEED_RADIUS_MILES * METERS_PER_MILE;
const PHOTO_URL_TTL_SECONDS = 60 * 60;

export type FeedCursor = { center: LatLng; before: string | null; done: boolean };

export const createFeedCursor = (center: LatLng): FeedCursor => ({ center, before: null, done: false });

export const cursorHasMore = (cursor: FeedCursor) => !cursor.done;

async function signedPhotoUrls(paths: string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const { data, error } = await supabase.storage.from('report-photos').createSignedUrls(paths, PHOTO_URL_TTL_SECONDS);
  if (error) throw error;
  return new Map(data.flatMap(({ path, signedUrl }) => (path && signedUrl ? [[path, signedUrl] as const] : [])));
}

export async function fetchFeedPage(cursor: FeedCursor): Promise<FeedPost[]> {
  const { data, error } = await supabase.rpc('feed_reports', {
    lat: cursor.center.latitude,
    lng: cursor.center.longitude,
    radius_m: FEED_RADIUS_METERS,
    before: cursor.before ?? undefined,
    page_size: FEED_PAGE_SIZE,
  });
  if (error) throw error;

  const page = z.array(z.looseObject({ created_at: z.string() })).parse(data);
  const rows: FeedRow[] = [];
  for (const raw of page) {
    const row = FeedRowSchema.safeParse(raw);
    if (row.success) rows.push(row.data);
    else console.warn('Skipping malformed report', z.prettifyError(row.error));
  }

  const photoUrls = await signedPhotoUrls(photoPathsOf(rows));
  cursor.before = page.at(-1)?.created_at ?? cursor.before;
  cursor.done = page.length < FEED_PAGE_SIZE;

  return rows.map((row) => toFeedPost(row, photoUrls)).filter((post) => post.slides.length > 0);
}
