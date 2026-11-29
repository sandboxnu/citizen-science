import { useCallback, useEffect, useRef, useState } from 'react';

import { createFeedCursor, cursorHasMore, fetchFeedPage, type FeedCursor } from '@/api/feed';
import { getFeedCenter } from '@/api/location';
import type { FeedPost } from '@/lib/feed';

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
