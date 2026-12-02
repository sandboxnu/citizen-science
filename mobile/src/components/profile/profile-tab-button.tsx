import { Pressable, StyleSheet, Text } from 'react-native';

import { BorderWidth, FontFamily, ProfileColors, Spacing } from '@/constants/theme';

type TabButtonProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

export function TabButton({ label, active, onPress }: TabButtonProps) {
  return (
    <Pressable
      style={[styles.tab, active && styles.tabActive]}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: {
    paddingHorizontal: Spacing.ten,
    paddingVertical: Spacing.seven,
    borderBottomWidth: BorderWidth.default,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    backgroundColor: ProfileColors.tabActiveBackground,
    borderBottomColor: ProfileColors.tabIndicator,
  },
  tabText: { fontFamily: FontFamily.regular, fontSize: 14, color: ProfileColors.tabText },
  tabTextActive: { color: ProfileColors.tabActiveText },
});
