import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BorderWidth, Palette, Spacing, Type } from '@/constants/theme';
import { formatDate, timeAgo } from '@/lib/format';

export type AlertItemType = 'flood' | 'boundary';

type AlertItemProps = {
  type: AlertItemType;
  read?: boolean;
  startDate: string;
  endDate: string;
  title?: string;
  message?: string;
  divider?: boolean;
  onPress?: () => void;
};

const VARIANTS = {
  flood: {
    icon: require('@/assets/images/alertIcons/waves-horizontal.svg'),
    title: 'Disaster warning',
    message: '',
    messageColor: Palette.text.neutral.primary,
  },
  boundary: {
    icon: require('@/assets/images/alertIcons/map-pin.svg'),
    title: 'Location detected near boundary',
    message: 'You are located near a flood boundary.\nSee damage? Start a report now.',
    messageColor: Palette.text.neutral.dark,
  },
} as const;

export function AlertItem({
  type,
  read = false,
  startDate,
  endDate,
  title,
  message,
  divider = true,
  onPress,
}: AlertItemProps) {
  const variant = VARIANTS[type];
  const start = formatDate(new Date(startDate));
  const end = formatDate(new Date(endDate));
  const suppliedTitle = title?.trim();
  const suppliedMessage = message?.trim();
  const displayTitle = suppliedTitle || variant.title;
  const displayMessage = suppliedMessage || (type === 'flood'
    ? `NWS issued a flooding alert from ${start} to ${end}`
    : variant.message);

  return (
    <Pressable
      onPress={onPress}
      style={[styles.row, divider && styles.divider, !read && styles.unread]}>
      <View style={styles.iconBox}>
        <Image source={variant.icon} style={styles.icon} />
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {displayTitle}
          </Text>
          <Text style={styles.timestamp}>{timeAgo(new Date(startDate))}</Text>
        </View>
        <Text style={[styles.message, { color: variant.messageColor }]}>{displayMessage}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.seven,
    paddingLeft: Spacing.eleven,
    paddingRight: Spacing.four,
    paddingVertical: Spacing.three,
    backgroundColor: Palette.background.neutral.primary,
  },
  divider: {
    borderBottomWidth: BorderWidth.default,
    borderBottomColor: Palette.background.neutral.disabled,
  },
  unread: { backgroundColor: Palette.brand.secondary.accent },
  iconBox: {
    width: 50,
    height: 50,
    borderRadius: Spacing.two,
    backgroundColor: Palette.brand.primary.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 24, height: 24 },
  content: { flex: 1, gap: Spacing.one },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: { ...Type.body, flexShrink: 1, color: Palette.brand.primary.active },
  timestamp: { ...Type.subtitle, color: Palette.text.neutral.verySubtle },
  message: { ...Type.subtitle, maxWidth: 251 },
});
