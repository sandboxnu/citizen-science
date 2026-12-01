import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

export function FeedSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  separator: { height: Spacing.three },
});
