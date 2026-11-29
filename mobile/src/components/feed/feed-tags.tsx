import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { SEVERITY_LEVELS } from '@/components/report/severity-slider';
import { FeedColors, FontFamily, Spacing } from '@/constants/theme';
import { isKnownConcernType, type ConcernType, type DisasterType, type KnownConcernType } from '@/lib/reports';

const EVIDENCE: Record<KnownConcernType, { label: string; icon: ImageSource }> = {
  high_waterline: { label: 'High Waterline', icon: require('@/assets/images/feedIcons/high-waterline.svg') },
  standing_water: { label: 'Standing Water', icon: require('@/assets/images/feedIcons/standing-water.svg') },
  impassable_roadway: {
    label: 'Impassable Roadway',
    icon: require('@/assets/images/feedIcons/impassable-roadway.svg'),
  },
  building_water_damage: {
    label: 'Building Water Damage',
    icon: require('@/assets/images/feedIcons/building-water-damage.svg'),
  },
  infrastructure_damage: {
    label: 'Infrastructure Damage',
    icon: require('@/assets/images/feedIcons/infrastructure-damage.svg'),
  },
  power_utility_damage: {
    label: 'Power / Utility Damage',
    icon: require('@/assets/images/feedIcons/power-utility-damage.svg'),
  },
  submerged_vehicle: { label: 'Submerged Vehicle', icon: require('@/assets/images/feedIcons/submerged-vehicle.svg') },
  crop_damage: { label: 'Crop Damage', icon: require('@/assets/images/feedIcons/crop-damage.svg') },
};

const DISASTER_LABELS: Record<DisasterType, string> = {
  flooding: 'Flooding',
  earthquake: 'Earthquake',
  forest_fire: 'Forest Fire',
};

// Custom evidence is stored snake_cased (see toConcernType), so turn it back into words.
const humanize = (type: string) => type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Outlined evidence-type tag. Custom ("Other") evidence shows the user's text with the disaster-type icon. */
export function EvidenceTag({ type }: { type: ConcernType }) {
  const known = isKnownConcernType(type) ? EVIDENCE[type] : null;
  return (
    <OutlinedTag
      icon={known?.icon ?? require('@/assets/images/feedIcons/other.svg')}
      label={known?.label ?? humanize(type)}
    />
  );
}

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

function OutlinedTag({ icon, label, accent }: { icon: ImageSource; label: string; accent?: boolean }) {
  return (
    <View style={styles.tag}>
      <Image source={icon} style={styles.tagIcon} />
      <Text style={[styles.tagText, accent && styles.tagTextAccent]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Grey rounded pill next to the username: location and disaster type. */
export function LocationPill({ name }: { name: string }) {
  return (
    <View style={styles.pill}>
      <View style={styles.locationIconSlot}>
        <Image source={require('@/assets/images/feedIcons/tag-location.svg')} style={styles.locationIcon} />
      </View>
      <Text style={styles.pillText} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

export function DisasterPill({ type }: { type: DisasterType }) {
  return (
    <View style={styles.pill}>
      <Image source={require('@/assets/images/feedIcons/tag-flooding.svg')} style={styles.disasterIcon} />
      <Text style={styles.pillText}>{DISASTER_LABELS[type]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.seven,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FeedColors.tagBorder,
    backgroundColor: FeedColors.tag,
    flexShrink: 1,
  },
  tagIcon: { width: 16, height: 16 },
  tagText: { fontFamily: FontFamily.regular, fontSize: 12, color: FeedColors.tagText, flexShrink: 1 },
  tagTextAccent: { color: FeedColors.tagTextAccent },
  pill: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.seven,
    borderRadius: 28,
    backgroundColor: FeedColors.pill,
    flexShrink: 1,
  },
  locationIconSlot: { width: 12, height: 16, justifyContent: 'center' },
  locationIcon: { width: 12, height: 14.4 },
  disasterIcon: { width: 12, height: 12 },
  pillText: { fontFamily: FontFamily.regular, fontSize: 12, color: FeedColors.pillText, flexShrink: 1 },
});
