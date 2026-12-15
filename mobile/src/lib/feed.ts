import { z } from 'zod';

import type { LatLng } from '@/lib/geo';
import { ConcernType, DamageRatingSchema, DisasterTypeSchema, isConcernType, type DisasterType } from '@/lib/reports';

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

const optional = <T extends z.ZodType>(schema: T) => schema.nullish().transform((value) => value ?? undefined);

// `type` stays a plain string: types this app version doesn't know still show, as Other.
const ConcernRowSchema = z.object({
  type: optional(z.string()),
  custom_label: optional(z.string()),
  damage_rating: optional(DamageRatingSchema).catch(undefined),
  description: optional(z.string()),
  photos: z.array(z.object({ storage_path: z.string() })),
});

/** A row from feed_reports(). */
export const FeedRowSchema = z
  .object({
    id: z.string(),
    user_id: z.string(),
    username: optional(z.string()),
    place_name: optional(z.string()),
    disaster_type: DisasterTypeSchema,
    latitude: z.number(),
    longitude: z.number(),
    created_at: z.iso.datetime({ offset: true }),
    concerns: z.array(z.unknown()),
  })
  .transform(({ concerns, ...row }) => ({
    ...row,
    concerns: concerns.flatMap((concern) => ConcernRowSchema.safeParse(concern).data ?? []),
  }));
export type FeedRow = z.infer<typeof FeedRowSchema>;

export const photoPathsOf = (rows: FeedRow[]) =>
  rows.flatMap((row) => row.concerns.flatMap((concern) => concern.photos.map((photo) => photo.storage_path)));

function toSlides(row: FeedRow, photoUrls: ReadonlyMap<string, string>): FeedSlide[] {
  return row.concerns.flatMap((concern, ci) =>
    concern.photos.flatMap((photo, pi) => {
      const photoUrl = photoUrls.get(photo.storage_path);
      if (!photoUrl) return [];
      const evidence = !concern.type
        ? {}
        : isConcernType(concern.type)
          ? { concernType: concern.type, customLabel: concern.custom_label }
          : { concernType: ConcernType.Other, customLabel: concern.type };
      return [
        {
          key: `${row.id}-${ci}-${pi}`,
          photoUrl,
          ...evidence,
          damageRating: concern.damage_rating,
          description: concern.description,
        },
      ];
    })
  );
}

export function toFeedPost(row: FeedRow, photoUrls: ReadonlyMap<string, string>): FeedPost {
  return {
    id: row.id,
    userId: row.user_id,
    username: row.username,
    placeName: row.place_name,
    disasterType: row.disaster_type,
    createdAt: new Date(row.created_at),
    location: { latitude: row.latitude, longitude: row.longitude },
    slides: toSlides(row, photoUrls),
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
