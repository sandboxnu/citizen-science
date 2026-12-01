import type { Coordinates } from '@/lib/photo-metadata';

export const formatCoordinates = ({ latitude, longitude }: Coordinates) =>
  `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

// e.g. "Nov. 12, 05:43 PM" (May is already short, so it gets no period).
export const formatTime = (date: Date) => {
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return `${month}${month === 'May' ? '' : '.'} ${date.getDate()}, ${time}`;
};
