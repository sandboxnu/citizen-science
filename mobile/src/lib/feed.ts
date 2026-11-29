import type { LatLng } from '@/lib/geo';
import { ConcernType, isConcernType, type DisasterType } from '@/lib/reports';

// Feed post shapes and conversions from report documents. No Firebase or React here; api/feed.ts does the reads.

/** A Firestore Timestamp, described by the methods used on it. */
type TimestampLike = { toDate(): Date; toMillis(): number };

/** One page in a post's photo carousel. Tags and caption follow the photo on screen. */
export type FeedSlide = {
  key: string;
  photoUrl: string;
  concernType?: ConcernType;
  customLabel?: string;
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

type GeoPointDoc = { latitude: number; longitude: number };
type PhotoDoc = { url: string };
type ConcernDoc = {
  type: string;
  customLabel?: string;
  location: GeoPointDoc;
  damageRating: number;
  description?: string;
  photoUrls: PhotoDoc[];
};
export type ReportDoc = {
  userId: string;
  disasterType: DisasterType;
  createdAt?: TimestampLike | null;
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
    // Rules can't validate list items, so skip malformed concerns rather than fail the whole page.
    return data.concerns.flatMap((concern, ci) =>
      (concern?.photoUrls ?? []).map((photo, pi) => ({
        key: `${id}-${ci}-${pi}`,
        photoUrl: photo.url,
        // Types this app version doesn't know show as Other with the raw value.
        ...(isConcernType(concern.type)
          ? { concernType: concern.type, customLabel: concern.customLabel }
          : { concernType: ConcernType.Other, customLabel: concern.type }),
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

/** Turns a report document into a feed post. */
export function toFeedPost(id: string, data: ReportDoc): FeedPost {
  // Post-disaster reports are placed by their first concern, matching how `geohash4` is chosen on submit.
  const point = data.location ?? data.concerns?.[0]?.location;
  return {
    id,
    userId: data.userId,
    username: data.username,
    placeName: data.placeName,
    disasterType: data.disasterType,
    createdAt: data.createdAt?.toDate() ?? null,
    location: point ? { latitude: point.latitude, longitude: point.longitude } : null,
    slides: toSlides(id, data),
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
