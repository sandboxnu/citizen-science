import type { ImageSource } from 'expo-image';

import { OutlinedTag } from '@/components/feed/outlined-tag';
import { ConcernType, isConcernType, type CustomConcernType } from '@/lib/reports';

const EVIDENCE: Record<ConcernType, { label: string; icon: ImageSource }> = {
  [ConcernType.HighWaterline]: { label: 'High Waterline', icon: require('@/assets/images/feedIcons/high-waterline.svg') },
  [ConcernType.StandingWater]: { label: 'Standing Water', icon: require('@/assets/images/feedIcons/standing-water.svg') },
  [ConcernType.ImpassableRoadway]: {
    label: 'Impassable Roadway',
    icon: require('@/assets/images/feedIcons/impassable-roadway.svg'),
  },
  [ConcernType.BuildingWaterDamage]: {
    label: 'Building Water Damage',
    icon: require('@/assets/images/feedIcons/building-water-damage.svg'),
  },
  [ConcernType.InfrastructureDamage]: {
    label: 'Infrastructure Damage',
    icon: require('@/assets/images/feedIcons/infrastructure-damage.svg'),
  },
  [ConcernType.PowerUtilityDamage]: {
    label: 'Power / Utility Damage',
    icon: require('@/assets/images/feedIcons/power-utility-damage.svg'),
  },
  [ConcernType.SubmergedVehicle]: { label: 'Submerged Vehicle', icon: require('@/assets/images/feedIcons/submerged-vehicle.svg') },
  [ConcernType.CropDamage]: { label: 'Crop Damage', icon: require('@/assets/images/feedIcons/crop-damage.svg') },
};

// Custom evidence is stored snake_cased (see toConcernType), so turn it back into words.
const humanize = (type: string) => type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Outlined evidence-type tag. Custom ("Other") evidence shows the user's text with the disaster-type icon. */
export function EvidenceTag({ type }: { type: ConcernType | CustomConcernType }) {
  const known = isConcernType(type) ? EVIDENCE[type] : null;
  return (
    <OutlinedTag
      icon={known?.icon ?? require('@/assets/images/feedIcons/other.svg')}
      label={known?.label ?? humanize(type)}
    />
  );
}
