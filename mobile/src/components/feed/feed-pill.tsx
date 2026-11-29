import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FeedColors, FontFamily, Spacing } from '@/constants/theme';

/** Grey rounded pill next to the username, with an icon and a label. */
export function FeedPill({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <View style={styles.pill}>
      {icon}
      <Text style={styles.pillText} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
