import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AlertItem } from '@/components/alert-item';
import { ThemedView } from '@/components/themed-view';
import { AlertItemColors, FontFamily, Spacing } from '@/constants/theme';
import { MOCK_LOCATION_ACCURACY_METERS, MOCK_USER_LOCATION } from '@/constants/mock-location';
import { getLocationAlerts } from '@/lib/location-alerts';
import { subscribeToNwsAlerts, type NwsAlert } from '@/lib/nws-alerts';

const CLOCK_TICK_MS = 60 * 1000;

const activeFloodingAlerts = [
  {
    type: 'flood',
    read: true,
    startDate: '2026-11-15T20:30:33.196Z',
    endDate: '2026-11-15T20:30:33.196Z',
    title: '',
    message: '',
  },
  {
    type: 'flood',
    read: true,
    startDate: '2026-11-04T20:30:33.196Z',
    endDate: '2026-11-15T20:30:33.196Z',
    title: '',
    message: '',
  },
] as const;

export default function AlertsScreen() {
  const [nwsAlerts, setNwsAlerts] = useState<NwsAlert[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(
    () => subscribeToNwsAlerts(setNwsAlerts, () => {}, { includeInactive: true }),
    []
  );

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const alerts = useMemo(
    () => [
      ...activeFloodingAlerts.map((alert) => ({ ...alert, id: `mock-${alert.startDate}` })),
      ...getLocationAlerts(nwsAlerts, MOCK_USER_LOCATION, MOCK_LOCATION_ACCURACY_METERS, now).map(
        ({ id, type, startDate, endDate }) => ({ id, type, startDate, endDate, read: false, title: '', message: '' })
      ),
    ].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()),
    [nwsAlerts, now]
  );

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
                read={alert.read}
                startDate={alert.startDate}
                endDate={alert.endDate}
                title={alert.title}
                message={alert.message}
              />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: AlertItemColors.background },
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
    color: AlertItemColors.screenTitle,
  },
  list: { width: '100%' },
});
