import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Toggle } from '@/components/ui/toggle';
import { FontFamily, MapOverlayColors, Spacing } from '@/constants/theme';

export type MapOverlayFilters = {
  flooding: boolean;
};

export const DEFAULT_MAP_OVERLAY_FILTERS: MapOverlayFilters = { flooding: true };

type MapOverlaySheetProps = {
  visible: boolean;
  filters: MapOverlayFilters;
  onSave: (filters: MapOverlayFilters) => void;
  onClose: () => void;
};

export function MapOverlaySheet({ visible, filters, onSave, onClose }: MapOverlaySheetProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(filters);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(filters);
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      accessibilityLabel="Close map overlay"
      style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 48) }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Map Overlay</Text>
        <Text style={styles.body}>Customize which disaster boundaries you would like to see on the map.</Text>
      </View>

      <FilterRow
        title="Flooding"
        description="NWS watch areas flooding & predicted flood boundaries"
        value={draft.flooding}
        onChange={(flooding) => setDraft((d) => ({ ...d, flooding }))}
      />

      <View style={styles.actions}>
        <Button label="Cancel" variant="secondary" onPress={onClose} style={styles.button} />
        <Button label="Save" onPress={() => onSave(draft)} style={styles.button} />
      </View>
    </BottomSheet>
  );
}

type FilterRowProps = {
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

function FilterRow({ title, description, value, onChange }: FilterRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.body}>{description}</Text>
      </View>
      <Toggle value={value} onChange={onChange} label={title} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.four,
  },
  header: { gap: Spacing.two },
  title: {
    fontFamily: FontFamily.semiBold,
    fontSize: 20,
    color: MapOverlayColors.title,
  },
  body: {
    fontFamily: FontFamily.regular,
    fontSize: 14,
    lineHeight: 14 * 1.2,
    color: MapOverlayColors.text,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  rowText: { flex: 1, gap: Spacing.one },
  rowTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 16 * 1.2,
    color: MapOverlayColors.title,
  },
  actions: { flexDirection: 'row', gap: Spacing.two },
  button: { flex: 1 },
});
