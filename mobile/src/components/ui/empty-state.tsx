import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { FontFamily, Palette, Spacing, Type } from '@/constants/theme';

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.empty}>
      <Image source={require('@/assets/images/feedIcons/circle-off.svg')} style={styles.icon} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { width: 197, alignItems: 'center', gap: Spacing.two },
  icon: { width: 48, height: 48 },
  title: {
    ...Type.heading,
    fontFamily: FontFamily.semiBold,
    color: Palette.brand.primary.default,
    textAlign: 'center',
  },
  body: { ...Type.body, color: Palette.text.neutral.verySubtle, textAlign: 'center' },
});
