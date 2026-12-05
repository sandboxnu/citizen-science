import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BorderWidth, FontFamily, Palette, Spacing, Type } from '@/constants/theme';

export type AlertsTab = 'all' | 'unread';

type AlertsHeaderProps = {
  activeTab: AlertsTab;
  allCount: number;
  unreadCount: number;
  onTabChange?: (tab: AlertsTab) => void;
  onMarkAllRead?: () => void;
};

export function AlertsHeader({ activeTab, allCount, unreadCount, onTabChange, onMarkAllRead }: AlertsHeaderProps) {
  return (
    <View style={styles.header}>
      <Text style={styles.title} accessibilityRole="header">
        Your Notifications
      </Text>
      <View style={styles.row}>
        <View style={styles.tabs} accessibilityRole="tablist">
          <AlertsTabButton
            label={`All (${allCount})`}
            active={activeTab === 'all'}
            onPress={() => onTabChange?.('all')}
          />
          <AlertsTabButton
            label={`Unread (${unreadCount})`}
            active={activeTab === 'unread'}
            onPress={() => onTabChange?.('unread')}
          />
        </View>
        <Pressable onPress={onMarkAllRead} accessibilityRole="button" hitSlop={Spacing.two}>
          <Text style={styles.markAllRead}>Mark all as read</Text>
        </Pressable>
      </View>
    </View>
  );
}

type AlertsTabButtonProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function AlertsTabButton({ label, active, onPress }: AlertsTabButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={[styles.tab, active ? styles.tabActive : styles.tabInactive]}>
      <Text style={[styles.tabLabel, active ? styles.tabLabelActive : styles.tabLabelInactive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  title: {
    fontFamily: FontFamily.regular,
    fontSize: 20,
    color: Palette.brand.primary.default,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tabs: { flexDirection: 'row', alignItems: 'center' },
  tab: {
    padding: Spacing.ten,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: Palette.brand.secondary.accent,
    borderBottomWidth: BorderWidth.default,
    borderBottomColor: Palette.brand.primary.default,
  },
  tabInactive: { backgroundColor: Palette.background.neutral.primary },
  tabLabel: Type.body,
  tabLabelActive: { color: Palette.brand.primary.default },
  tabLabelInactive: { color: Palette.text.neutral.primary },
  markAllRead: { ...Type.body, color: Palette.brand.primary.default },
});
