import type { Coordinates } from '@/lib/photo-metadata';

export const formatCoordinates = ({ latitude, longitude }: Coordinates) =>
  `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

// e.g. "Nov. 12, 05:43 PM" (May is already short, so it gets no period).
export const formatTime = (date: Date) => {
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${month}${month === 'May' ? '' : '.'} ${date.getDate()}, ${time}`;
};

// e.g. "Nov 12, 2026".
export const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** "just now", "30s ago", "5m ago", "3h ago", "2d ago", then the date once it's a week old. */
export function timeAgo(date: Date, now = Date.now()): string {
  const diff = now - date.getTime();
  if (!Number.isFinite(diff) || diff < 0 || diff >= 7 * DAY_MS) return formatDate(date);
  if (diff === 0) return 'just now';
  if (diff < MINUTE_MS) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < HOUR_MS) return `${Math.floor(diff / MINUTE_MS)}m ago`;
  if (diff < DAY_MS) return `${Math.floor(diff / HOUR_MS)}h ago`;
  return `${Math.floor(diff / DAY_MS)}d ago`;
}
