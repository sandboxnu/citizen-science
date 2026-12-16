import { z } from 'zod';

import type { LatLng } from '@/lib/geo';
import { ConcernType, DamageRatingSchema, DisasterTypeSchema, isConcernType, type DisasterType } from '@/lib/reports';

export const TimestampSchema = z.custom<{ toDate(): Date; toMillis(): number }>(
  (value) =>
    typeof (value as { toDate?: unknown } | null)?.toDate === 'function' &&
    typeof (value as { toMillis?: unknown } | null)?.toMillis === 'function',
);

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
  placeName?: string;
  disasterType: DisasterType;
  createdAt: Date | null;
  location: LatLng | null;
  slides: FeedSlide[];
};

const GeoPointDocSchema = z.object({ latitude: z.number(), longitude: z.number() });
const FirstConcernLocationSchema = z.object({ location: GeoPointDocSchema });
const PhotoDocSchema = z.object({ url: z.string() });

// `type` stays a plain string: types this app version doesn't know still show, as Other.
const ConcernDocSchema = z.object({
  type: z.string(),
  customLabel: z.string().optional(),
  location: GeoPointDocSchema.optional(),
  // An out-of-range rating is dropped, so the post still shows without a severity tag.
  damageRating: DamageRatingSchema.optional().catch(undefined),
  description: z.string().optional(),
  photoUrls: z.array(PhotoDocSchema),
});

/** A `reports/{id}` document as the feed reads it. */
export const ReportDocSchema = z
  .object({
    userId: z.string(),
    disasterType: DisasterTypeSchema,
    createdAt: TimestampSchema.nullish(),
    username: z.string().optional(),
    placeName: z.string().optional(),
    concerns: z.array(z.unknown()).optional(),
    location: GeoPointDocSchema.optional(),
    photos: z.array(PhotoDocSchema).optional(),
    description: z.string().optional(),
  })
  .transform(({ concerns, ...doc }) => ({
    ...doc,
    // Read before filtering, so a malformed first concern still places the report where `geohash4` did on submit.
    firstConcernLocation: concerns && FirstConcernLocationSchema.safeParse(concerns[0]).data?.location,
    // Reports from before the rules checked each concern can have malformed ones; drop those, keep the rest.
    concerns: concerns?.flatMap((concern) => ConcernDocSchema.safeParse(concern).data ?? []),
  }));
export type ReportDoc = z.infer<typeof ReportDocSchema>;

// Post-disaster reports become one slide per (concern, photo) so each photo shows its own evidence tags and caption.
function toSlides(id: string, data: ReportDoc): FeedSlide[] {
  if (data.concerns) {
    return data.concerns.flatMap((concern, ci) =>
      concern.photoUrls.map((photo, pi) => ({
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

export function toFeedPost(id: string, data: ReportDoc): FeedPost {
  const point = data.location ?? data.firstConcernLocation;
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
