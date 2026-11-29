import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { FeedPill } from '@/components/feed/feed-pill';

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

const styles = StyleSheet.create({
  locationIconSlot: { width: 12, height: 16, justifyContent: 'center' },
  locationIcon: { width: 12, height: 14.4 },
});
