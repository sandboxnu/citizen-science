import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
  type Timestamp,
} from '@react-native-firebase/firestore';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import { firestore } from '@/lib/firebase';
import { METERS_PER_MILE, distanceMeters, geohashCellsInRadius, type LatLng } from '@/lib/geo';
import type { ConcernType, DisasterType } from '@/lib/reports';

export const FEED_PAGE_SIZE = 10;
export const FEED_RADIUS_MILES = 50;
const FEED_RADIUS_METERS = FEED_RADIUS_MILES * METERS_PER_MILE;
// Firestore allows at most 30 values in an `in` filter.
const MAX_IN_VALUES = 30;
// Cells overlap the circle's edge, so some fetched reports are just outside the radius and get dropped. Keep
// fetching until a page has enough posts, but cap round trips so a sparse area can't loop for long.
const MAX_FETCHES_PER_PAGE = 3;

// Same fallback as the map (Richards Hall, Northeastern) when location permission is denied.
const FALLBACK_CENTER: LatLng = { latitude: 42.3399, longitude: -71.0889 };

/** One page in a post's photo carousel. Tags and caption follow the photo on screen. */
export type FeedSlide = {
  key: string;
  photoUrl: string;
  concernType?: ConcernType;
  damageRating?: number; // 1-5
  description?: string;
};

export type FeedPost = {
  id: string;
  userId: string;
  username?: string;
  // Neighborhood/city name, shown as the location pill. Not stored on reports yet.
  placeName?: string;
  disasterType: DisasterType;
  createdAt: Date | null;
  location: LatLng | null;
  slides: FeedSlide[];
};

type Snapshot = QueryDocumentSnapshot;

type GeoPointDoc = { latitude: number; longitude: number };
type PhotoDoc = { url: string };
type ConcernDoc = {
  type: ConcernType;
  location: GeoPointDoc;
  damageRating: number;
  description?: string;
  photoUrls: PhotoDoc[];
};
type ReportDoc = {
  userId: string;
  disasterType: DisasterType;
  createdAt?: Timestamp | null;
  geohash4?: string;
  username?: string;
  placeName?: string;
  // Post-disaster reports
  concerns?: ConcernDoc[];
  // During-disaster reports
  location?: GeoPointDoc;
  photos?: PhotoDoc[];
  description?: string;
};

// Post-disaster reports become one slide per (concern, photo) so each photo shows its own evidence tags and caption.
function toSlides(id: string, data: ReportDoc): FeedSlide[] {
  if (data.concerns) {
    // Reports from before the rules checked each concern can be malformed; skip those rather than fail the page.
    return data.concerns.flatMap((concern, ci) =>
      (concern?.photoUrls ?? []).map((photo, pi) => ({
        key: `${id}-${ci}-${pi}`,
        photoUrl: photo.url,
        concernType: concern.type,
        damageRating: concern.damageRating,
        description: concern.description,
      }))
    );
  }
  return (data.photos ?? []).map((photo, pi) => ({
    key: `${id}-${pi}`,
    photoUrl: photo.url,
    description: data.description,
  }));
}

function toPost(snapshot: Snapshot): FeedPost {
  const data = snapshot.data() as ReportDoc;
  // Post-disaster reports are placed by their first concern, matching how `geohash4` is chosen on submit.
  const point = data.location ?? data.concerns?.[0]?.location;
  return {
    id: snapshot.id,
    userId: data.userId,
    username: data.username,
    placeName: data.placeName,
    disasterType: data.disasterType,
    createdAt: data.createdAt?.toDate() ?? null,
    location: point ? { latitude: point.latitude, longitude: point.longitude } : null,
    slides: toSlides(snapshot.id, data),
  };
}

const createdAtMillis = (snapshot: Snapshot) =>
  (snapshot.data() as ReportDoc).createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;

/**
 * Pagination state for a radius query. The radius is covered by geohash cells split into chunks of <= 30 (one
 * Firestore `in` query each). Each chunk keeps its own cursor; a page is the newest N docs across all chunks.
 */
export type FeedCursor = {
  center: LatLng;
  chunks: { cells: string[]; after: Snapshot | null; done: boolean }[];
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

/**
 * Fetches the next page of everyone's reports within FEED_RADIUS_MILES of `cursor.center`, newest first, and
 * advances the cursor in place.
 */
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

    // Newest FEED_PAGE_SIZE across chunks. Cells don't overlap, so no report shows up in two chunks.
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
      const post = toPost(snapshot);
      if (post.slides.length === 0 || !post.location) continue;
      if (distanceMeters(cursor.center, post.location) > FEED_RADIUS_METERS) continue;
      posts.push(post);
    }
  }
  return posts;
}

async function getFeedCenter(): Promise<LatLng> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return FALLBACK_CENTER;
    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 });
    const position = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return FALLBACK_CENTER;
  }
}

/**
 * Infinite-scroll state for the feed: reports within FEED_RADIUS_MILES of the user. First page on mount,
 * `loadMore` at the end of the list, `refresh` on pull (which also re-reads the user's location).
 */
export function useFeed(userId: string | undefined) {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [status, setStatus] = useState<'loading' | 'idle' | 'refreshing' | 'loadingMore' | 'error'>('loading');
  const [hasMore, setHasMore] = useState(true);
  const cursor = useRef<FeedCursor | null>(null);
  const inFlight = useRef(false);
  // Bumped on refresh so a slow loadMore from before the refresh can't append stale posts.
  const generation = useRef(0);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' | 'more') => {
      if (!userId) return;
      if (mode === 'more' && (inFlight.current || !cursor.current || !cursorHasMore(cursor.current))) return;
      const gen = mode === 'more' ? generation.current : ++generation.current;
      inFlight.current = true;
      setStatus(mode === 'initial' ? 'loading' : mode === 'refresh' ? 'refreshing' : 'loadingMore');
      try {
        // Fresh cursor (and location) for the first page; a refresh may have moved the user.
        const current = mode === 'more' && cursor.current ? cursor.current : createFeedCursor(await getFeedCenter());
        // A page can be empty when every candidate is outside the radius; keep going so older nearby reports load.
        let page = await fetchFeedPage(current);
        while (page.length === 0 && cursorHasMore(current)) page = await fetchFeedPage(current);
        if (gen !== generation.current) return;
        cursor.current = current;
        setHasMore(cursorHasMore(current));
        setPosts((prev) => (mode === 'more' ? [...prev, ...page] : page));
        setStatus('idle');
      } catch (err) {
        console.warn('Failed to load feed', err);
        if (gen === generation.current) setStatus('error');
      } finally {
        if (gen === generation.current) inFlight.current = false;
      }
    },
    [userId]
  );

  useEffect(() => {
    load('initial');
  }, [load]);

  return {
    posts,
    status,
    hasMore,
    loadMore: useCallback(() => load('more'), [load]),
    refresh: useCallback(() => load('refresh'), [load]),
  };
}

/** "now", "5m", "1h", "3d", "2w": matches the Figma "• 1h" timestamp. */
export function relativeTime(date: Date | null, now = Date.now()): string {
  if (!date) return 'now';
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return `${Math.floor(days / 7)}w`;
}
