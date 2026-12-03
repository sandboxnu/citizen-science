import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AlertItem, type AlertItemType } from '@/components/alerts/alert-item';
import { ThemedView } from '@/components/themed-view';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { MOCK_LOCATION_ACCURACY_METERS, MOCK_USER_LOCATION } from '@/constants/mock-location';
import { useNow } from '@/hooks/use-now';
import { useNwsAlerts } from '@/hooks/use-nws-alerts';
import { getLocationAlerts } from '@/lib/location-alerts';

const CLOCK_TICK_MS = 60 * 1000;

const activeFloodingAlerts = [
  {
    type: 'flood',
    read: false,
    startDate: '2026-11-15T20:30:33.196Z',
    endDate: '2026-11-15T20:30:33.196Z',
    title: '',
    message: '',
  },
  {
    type: 'flood',
    read: false,
    startDate: '2026-11-04T20:30:33.196Z',
    endDate: '2026-11-15T20:30:33.196Z',
    title: '',
    message: '',
  },
] as const;

const activeBoundaryAlert = {
  type: 'boundary',
  read: false,
  startDate: '2026-11-15T20:30:33.196Z',
  endDate: '2026-11-15T20:30:33.196Z',
  title: '',
  message: '',
} as const;

export default function AlertsScreen() {
  const { alerts: nwsAlerts } = useNwsAlerts({ includeInactive: true });
  const now = useNow(CLOCK_TICK_MS);
  const router = useRouter();
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());

  const alerts = useMemo(
    () => [
      ...activeFloodingAlerts.map((alert) => ({ ...alert, id: `mock-${alert.startDate}` })),
      ...getLocationAlerts(nwsAlerts, MOCK_USER_LOCATION, MOCK_LOCATION_ACCURACY_METERS, now).map(
        ({ id, type, startDate, endDate }) => ({ id, type, startDate, endDate, read: false, title: '', message: '' })
      ),
    ].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()),
    [nwsAlerts, now]
  );

  const onPressAlert = (id: string, type: AlertItemType) => {
    setReadIds((prev) => new Set(prev).add(id));
    router.navigate(type === 'boundary' ? '/report' : '/');
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Your Notifications</Text>
          <View style={styles.list}>
            {alerts.map((alert) => (
              <AlertItem
                key={alert.id}
                type={alert.type}
                read={alert.read || readIds.has(alert.id)}
                startDate={alert.startDate}
                endDate={alert.endDate}
                title={alert.title}
                message={alert.message}
                onPress={() => onPressAlert(alert.id, alert.type)}
              />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Palette.background.neutral.primary },
  safeArea: { flex: 1 },
  content: {
    paddingTop: Spacing.ten,
    paddingBottom: Spacing.three,
    gap: Spacing.four,
  },
  title: {
    paddingHorizontal: Spacing.four,
    fontFamily: FontFamily.regular,
    fontSize: 20,
    color: Palette.brand.primary.default,
  },
  list: { width: '100%' },
});
