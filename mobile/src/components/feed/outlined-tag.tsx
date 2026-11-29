import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { FeedColors, FontFamily, Spacing } from '@/constants/theme';

/** Outlined tag under a post's photo: an icon and a label. `accent` makes the label orange. */
export function OutlinedTag({ icon, label, accent }: { icon: ImageSource; label: string; accent?: boolean }) {
  return (
    <View style={styles.tag}>
      <Image source={icon} style={styles.tagIcon} />
      <Text style={[styles.tagText, accent && styles.tagTextAccent]} numberOfLines={1}>
        {label}
      </Text>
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
});
