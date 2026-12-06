export type AlertSectionKey = 'today' | 'last7Days' | 'last30Days' | 'older';

export const ALERT_SECTION_LABELS: Record<AlertSectionKey, string> = {
  today: 'Today',
  last7Days: 'Last 7 days',
  last30Days: 'Last 30 days',
  older: 'Older',
};

const SECTION_ORDER: AlertSectionKey[] = ['today', 'last7Days', 'last30Days', 'older'];

function startOfDaysAgo(now: number, days: number): number {
  const date = new Date(now);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - days).getTime();
}

function sectionOf(time: number, now: number): AlertSectionKey {
  if (time >= startOfDaysAgo(now, 0)) return 'today';
  if (time >= startOfDaysAgo(now, 6)) return 'last7Days';
  if (time >= startOfDaysAgo(now, 29)) return 'last30Days';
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
