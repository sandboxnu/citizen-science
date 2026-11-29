import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SEVERITY_LEVELS } from '@/components/report/severity-slider';
import { FeedColors, FontFamily, Spacing } from '@/constants/theme';
import { ConcernType, concernLabel, isConcernType, type CustomConcernType, type DisasterType } from '@/lib/reports';

/** Outlined tag under a post's photo: an icon and a label. `accent` makes the label orange. */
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

const EVIDENCE_ICONS: Record<ConcernType, ImageSource> = {
  [ConcernType.HighWaterline]: require('@/assets/images/feedIcons/high-waterline.svg'),
  [ConcernType.StandingWater]: require('@/assets/images/feedIcons/standing-water.svg'),
  [ConcernType.ImpassableRoadway]: require('@/assets/images/feedIcons/impassable-roadway.svg'),
  [ConcernType.BuildingWaterDamage]: require('@/assets/images/feedIcons/building-water-damage.svg'),
  [ConcernType.InfrastructureDamage]: require('@/assets/images/feedIcons/infrastructure-damage.svg'),
  [ConcernType.PowerUtilityDamage]: require('@/assets/images/feedIcons/power-utility-damage.svg'),
  [ConcernType.SubmergedVehicle]: require('@/assets/images/feedIcons/submerged-vehicle.svg'),
  [ConcernType.CropDamage]: require('@/assets/images/feedIcons/crop-damage.svg'),
};

/** Outlined evidence-type tag. Custom ("Other") evidence shows the user's text with the disaster-type icon. */
export function EvidenceTag({ type }: { type: ConcernType | CustomConcernType }) {
  return (
    <OutlinedTag
      icon={isConcernType(type) ? EVIDENCE_ICONS[type] : require('@/assets/images/feedIcons/other.svg')}
      label={concernLabel(type)}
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

/** Grey rounded pill next to the username, with an icon and a label. */
function FeedPill({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <View style={styles.pill}>
      {icon}
      <Text style={styles.pillText} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Where the report was made, as a neighborhood or city name. */
export function LocationPill({ name }: { name: string }) {
  return (
    <FeedPill
      label={name}
      icon={
        <View style={styles.locationIconSlot}>
          <Image source={require('@/assets/images/feedIcons/tag-location.svg')} style={styles.locationIcon} />
        </View>
      }
    />
  );
}

const DISASTER_LABELS: Record<DisasterType, string> = {
  flooding: 'Flooding',
  earthquake: 'Earthquake',
  forest_fire: 'Forest Fire',
};

export function DisasterPill({ type }: { type: DisasterType }) {
  return (
    <FeedPill
      label={DISASTER_LABELS[type]}
      icon={<Image source={require('@/assets/images/feedIcons/tag-flooding.svg')} style={styles.disasterIcon} />}
    />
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
  pillText: { fontFamily: FontFamily.regular, fontSize: 12, color: FeedColors.pillText, flexShrink: 1 },
  locationIconSlot: { width: 12, height: 16, justifyContent: 'center' },
  locationIcon: { width: 12, height: 14.4 },
  disasterIcon: { width: 12, height: 12 },
});
