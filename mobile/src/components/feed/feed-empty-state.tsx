import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { FeedColors, FontFamily, Spacing } from '@/constants/theme';

export function FeedEmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <Image source={require('@/assets/images/feedIcons/circle-off.svg')} style={styles.emptyIcon} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { width: 197, alignItems: 'center', gap: Spacing.two },
  emptyIcon: { width: 48, height: 48 },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 19.2,
    color: FeedColors.emptyTitle,
    textAlign: 'center',
  },
  emptyBody: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 16.8,
    color: FeedColors.subtle,
    textAlign: 'center',
  },
});
