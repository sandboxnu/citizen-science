import { OutlinedTag } from '@/components/feed/outlined-tag';
import { SEVERITY_LEVELS } from '@/components/report/severity-slider';

/** Outlined "Severity: X" tag. High and Critical are orange. */
export function SeverityTag({ rating }: { rating: number }) {
  const level = SEVERITY_LEVELS[Math.min(Math.max(Math.round(rating), 1), SEVERITY_LEVELS.length) - 1];
  const accent = level.label === 'High' || level.label === 'Critical';
  return (
    <OutlinedTag
      icon={accent ? require('@/assets/images/feedIcons/caution-high.svg') : require('@/assets/images/feedIcons/caution.svg')}
      label={`Severity: ${level.label}`}
      accent={accent}
    />
  );
}
