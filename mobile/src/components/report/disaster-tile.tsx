import { Image, type ImageSource } from 'expo-image';
import { Pressable, StyleSheet, Text } from 'react-native';

import { BorderWidth, FontFamily, Palette, ReportColors, Spacing } from '@/constants/theme';

type DisasterTileProps = {
  label: string;
  icon: ImageSource;
  selected: boolean;
  onPress: () => void;
};

export function DisasterTile({ label, icon, selected, onPress }: DisasterTileProps) {
  return (
    <Pressable
      style={[styles.tile, selected && styles.tileSelected]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}>
      <Image
        source={icon}
        style={styles.icon}
        contentFit="contain"
        tintColor={Palette.text.neutral.dark}
      />
      <Text style={styles.tileText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: { width: 36, height: 36 },
  tile: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderWidth: BorderWidth.default,
    borderRadius: 8,
    borderColor: ReportColors.tileBorder,
  },
  tileSelected: {
    borderColor: ReportColors.tileSelectedBorder,
    backgroundColor: ReportColors.tileSelectedBackground,
  },
  tileText: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    color: Palette.text.neutral.dark,
  },
});
