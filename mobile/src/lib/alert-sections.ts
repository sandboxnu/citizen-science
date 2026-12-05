const DAY_MS = 24 * 60 * 60 * 1000;

export type AlertSectionKey = 'today' | 'last7Days' | 'last30Days' | 'older';

export const ALERT_SECTION_LABELS: Record<AlertSectionKey, string> = {
  today: 'Today',
  last7Days: 'Last 7 days',
  last30Days: 'Last 30 days',
  older: 'Older',
};

const SECTION_ORDER: AlertSectionKey[] = ['today', 'last7Days', 'last30Days', 'older'];

function sectionOf(time: number, now: number): AlertSectionKey {
  const startOfToday = new Date(now).setHours(0, 0, 0, 0);
  if (time >= startOfToday) return 'today';
  if (time >= startOfToday - 6 * DAY_MS) return 'last7Days';
  if (time >= startOfToday - 29 * DAY_MS) return 'last30Days';
  return 'older';
}

export function groupAlertsBySection<T extends { startDate: string }>(
  items: T[],
  now: number
): { key: AlertSectionKey; items: T[] }[] {
  const groups = new Map<AlertSectionKey, T[]>(SECTION_ORDER.map((key) => [key, []]));
  for (const item of items) {
    groups.get(sectionOf(Date.parse(item.startDate), now))?.push(item);
  }
  return SECTION_ORDER.map((key) => ({ key, items: groups.get(key) ?? [] })).filter(({ items }) => items.length > 0);
}
