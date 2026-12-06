import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Palette, Spacing, Type } from '@/constants/theme';

export function AlertSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.seven },
  title: { ...Type.body, paddingLeft: Spacing.eleven, color: Palette.text.neutral.verySubtle },
});
