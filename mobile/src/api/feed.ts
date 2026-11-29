import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from '@react-native-firebase/firestore';
import { z } from 'zod';

import { firestore } from '@/api/firebase';
import { METERS_PER_MILE, distanceMeters, geohashCellsInRadius, type LatLng } from '@/lib/geo';
import { ReportDocSchema, TimestampSchema, toFeedPost, type FeedPost } from '@/lib/feed';

export const FEED_PAGE_SIZE = 10;
export const FEED_RADIUS_MILES = 50;
const FEED_RADIUS_METERS = FEED_RADIUS_MILES * METERS_PER_MILE;
// Firestore allows at most 30 values in an `in` filter.
const MAX_IN_VALUES = 30;
// Cells overlap the circle's edge, so some fetched reports are just outside the radius and get dropped. Keep
// fetching until a page has enough posts, but cap round trips so a sparse area can't loop for long.
const MAX_FETCHES_PER_PAGE = 3;

const createdAtMillis = (snapshot: QueryDocumentSnapshot) => {
  const createdAt = TimestampSchema.safeParse(snapshot.get('createdAt'));
  return createdAt.success ? createdAt.data.toMillis() : Number.MAX_SAFE_INTEGER;
};

/**
 * Pagination state for a radius query. The radius is covered by geohash cells split into chunks of <= 30 (one
 * Firestore `in` query each). Each chunk keeps its own cursor; a page is the newest N docs across all chunks.
 */
export type FeedCursor = {
  center: LatLng;
  chunks: { cells: string[]; after: QueryDocumentSnapshot | null; done: boolean }[];
};

export function createFeedCursor(center: LatLng): FeedCursor {
  const cells = geohashCellsInRadius(center, FEED_RADIUS_METERS);
  const chunks: FeedCursor['chunks'] = [];
  for (let i = 0; i < cells.length; i += MAX_IN_VALUES) {
    chunks.push({ cells: cells.slice(i, i + MAX_IN_VALUES), after: null, done: false });
  }
  return { center, chunks };
}

export const cursorHasMore = (cursor: FeedCursor) => cursor.chunks.some((c) => !c.done);

export async function fetchFeedPage(cursor: FeedCursor): Promise<FeedPost[]> {
  // Restored on failure, so a retry doesn't skip reports from a round that succeeded.
  const saved = cursor.chunks.map((chunk) => ({ ...chunk }));
  try {
    return await fetchRounds(cursor);
  } catch (err) {
    cursor.chunks = saved;
    throw err;
  }
}

async function fetchRounds(cursor: FeedCursor): Promise<FeedPost[]> {
  const posts: FeedPost[] = [];
  for (let attempt = 0; attempt < MAX_FETCHES_PER_PAGE && posts.length < FEED_PAGE_SIZE; attempt++) {
    const open = cursor.chunks.filter((c) => !c.done);
    if (open.length === 0) break;

    const results = await Promise.all(
      open.map(async (chunk) => {
        const snapshot = await getDocs(
          query(
            collection(firestore, 'reports'),
            where('geohash4', 'in', chunk.cells),
            orderBy('createdAt', 'desc'),
            ...(chunk.after ? [startAfter(chunk.after)] : []),
            limit(FEED_PAGE_SIZE)
          )
        );
        return { chunk, docs: snapshot.docs };
      })
    );

    const page = results
      .flatMap(({ chunk, docs }) => docs.map((d) => ({ chunk, doc: d })))
      .sort((a, b) => createdAtMillis(b.doc) - createdAtMillis(a.doc))
      .slice(0, FEED_PAGE_SIZE);

    // Advance each chunk past what this page used. A chunk is done once it returned a short page and all of it
    // was used.
    for (const { chunk, docs } of results) {
      const used = page.filter((p) => p.chunk === chunk);
      if (used.length > 0) chunk.after = used[used.length - 1].doc;
      if (docs.length < FEED_PAGE_SIZE && used.length === docs.length) chunk.done = true;
    }

    for (const { doc: snapshot } of page) {
      const report = ReportDocSchema.safeParse(snapshot.data());
      if (!report.success) {
        console.warn(`Skipping malformed report ${snapshot.id}`, z.prettifyError(report.error));
        continue;
      }
      const post = toFeedPost(snapshot.id, report.data);
      if (post.slides.length === 0 || !post.location) continue;
      if (distanceMeters(cursor.center, post.location) > FEED_RADIUS_METERS) continue;
      posts.push(post);
    }
  }
  return posts;
}
