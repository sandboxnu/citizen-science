import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { FeedPill } from '@/components/feed/feed-pill';
import type { DisasterType } from '@/lib/reports';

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
  disasterIcon: { width: 12, height: 12 },
});
