import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { BottomSheet, BottomSheetHeader } from '@/components/ui/bottom-sheet';
import { AlertSheetColors, FontFamily, SeverityColors, Spacing } from '@/constants/theme';
import { toAlertDetails } from '@/lib/alert-details';
import type { NwsAlert } from '@/lib/nws-alerts';

type AlertSheetProps = {
  alert: NwsAlert | null;
  onClose: () => void;
};

// Bottom sheet with an NWS alert's details, shown when its shape is tapped on the map.
export function AlertSheet({ alert, onClose }: AlertSheetProps) {
  const insets = useSafeAreaInsets();

  // Keep rendering the last alert while the sheet animates out.
  const [lastAlert, setLastAlert] = useState(alert);
  if (alert && alert !== lastAlert) setLastAlert(alert);
  const shown = alert ?? lastAlert;

  if (!shown) return null;
  const details = toAlertDetails(shown);
  const severityColors = SeverityColors[details.severity] ?? SeverityColors.Unknown;

  return (
    <BottomSheet
      visible={alert !== null}
      onClose={onClose}
      accessibilityLabel="Close alert"
      style={styles.sheet}>
      <BottomSheetHeader>
        <View style={styles.header}>
          <Text style={styles.title}>{details.title}</Text>

          <View style={styles.chips}>
            <View style={[styles.chip, details.isActive ? styles.activeChip : styles.inactiveChip]}>
              <Text style={[styles.chipText, styles.statusChipText]}>
                {details.isActive ? 'Active Disaster' : 'Inactive'}
              </Text>
            </View>
            <View style={[styles.chip, { backgroundColor: severityColors.background }]}>
              <Text style={[styles.chipText, { color: severityColors.text }]}>{details.severity}</Text>
            </View>
          </View>

          {details.lastUpdated ? (
            <View style={styles.lastUpdated}>
              <View style={styles.dot} />
              <Text style={styles.secondaryText}>Last Update at {details.lastUpdated}</Text>
            </View>
          ) : null}

          {details.startDate || details.endDate ? (
            <View style={styles.dates}>
              {details.startDate && <DatePill label="Start Date" value={details.startDate} />}
              {details.endDate && <DatePill label="End Date" value={details.endDate} />}
            </View>
          ) : null}
        </View>
      </BottomSheetHeader>
      <View style={styles.divider} />

      <ScrollView contentContainerStyle={styles.body}>
        {details.impacts && <Section title="Impacts" text={details.impacts} />}
        {details.instruction && <Section title="Instruction" text={details.instruction} />}
        {details.additionalDetails && <Section title="Additional Details" text={details.additionalDetails} />}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
        <Pressable style={styles.button} onPress={onClose} accessibilityRole="button">
          <Text style={styles.buttonText}>Understood</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

function DatePill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillText}>
        {label}: {value}
      </Text>
    </View>
  );
}

function Section({ title, text }: { title: string; text: string }) {
  return (
    <Card style={styles.section}>
      <View style={styles.sectionHeader}>
        <Image source={require('@/assets/images/alertIcons/radar.svg')} style={styles.sectionIcon} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <Text style={styles.sectionText}>{text}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  // The footer pads for the home indicator itself.
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingBottom: 0 },
  header: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
    gap: Spacing.two,
  },
  title: {
    fontSize: 28,
    fontFamily: FontFamily.semiBold,
    color: AlertSheetColors.text,
  },
  chips: { flexDirection: 'row', gap: Spacing.one },
  chip: {
    paddingVertical: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.seven + Spacing.half,
    borderRadius: 4,
  },
  activeChip: { backgroundColor: AlertSheetColors.primary },
  inactiveChip: { backgroundColor: AlertSheetColors.inactive },
  chipText: { fontSize: 14, fontFamily: FontFamily.medium },
  statusChipText: { color: AlertSheetColors.onPrimary },
  lastUpdated: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: AlertSheetColors.lastUpdatedDot,
  },
  secondaryText: { fontFamily: FontFamily.regular, fontSize: 13, color: AlertSheetColors.textSecondary },
  dates: { alignItems: 'flex-start', gap: Spacing.two, marginTop: Spacing.three },
  pill: {
    backgroundColor: AlertSheetColors.pill,
    borderRadius: 4,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
  },
  pillText: { fontFamily: FontFamily.regular, fontSize: 13, color: AlertSheetColors.text },
  divider: {
    height: 1,
    backgroundColor: AlertSheetColors.border,
    marginHorizontal: Spacing.four,
  },
  body: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    gap: Spacing.three,
  },
  section: { padding: Spacing.three, gap: Spacing.one },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sectionIcon: { width: 22, height: 22 },
  sectionTitle: { fontSize: 18, fontFamily: FontFamily.medium, color: AlertSheetColors.text },
  sectionText: { fontFamily: FontFamily.regular, fontSize: 15, lineHeight: 21, color: AlertSheetColors.text },
  footer: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
  },
  button: {
    backgroundColor: AlertSheetColors.primary,
    borderRadius: 8,
    paddingVertical: Spacing.seven,
    alignItems: 'center',
  },
  buttonText: { fontFamily: FontFamily.regular, fontSize: 16, color: AlertSheetColors.onPrimary },
});
