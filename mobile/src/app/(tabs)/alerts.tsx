import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AlertSheet } from '@/components/alert-sheet';
import { AlertItem } from '@/components/alerts/alert-item';
import { ThemedView } from '@/components/themed-view';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { MOCK_LOCATION_ACCURACY_METERS, MOCK_USER_LOCATION } from '@/constants/mock-location';
import { useNow } from '@/hooks/use-now';
import { useNwsAlerts } from '@/hooks/use-nws-alerts';
import { useReadAlerts } from '@/hooks/use-read-alerts';
import { getLocationAlerts, type LocationAlert } from '@/lib/location-alerts';
import type { NwsAlert } from '@/lib/nws-alerts';

const CLOCK_TICK_MS = 60 * 1000;

export default function AlertsScreen() {
  const { alerts: nwsAlerts } = useNwsAlerts({ includeInactive: true });
  const now = useNow(CLOCK_TICK_MS);
  const router = useRouter();
  const [selectedAlert, setSelectedAlert] = useState<NwsAlert | null>(null);
  const { readIds, markRead } = useReadAlerts();

  const alerts = useMemo(
    () =>
      getLocationAlerts(nwsAlerts, MOCK_USER_LOCATION, MOCK_LOCATION_ACCURACY_METERS, now).sort(
        (a, b) => Date.parse(b.startDate) - Date.parse(a.startDate)
      ),
    [nwsAlerts, now]
  );

  const onPressAlert = ({ id, type, alert }: LocationAlert) => {
    markRead(id);
    if (type === 'boundary') {
      router.navigate('/report');
    } else {
      setSelectedAlert(alert);
    }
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
                read={readIds.has(alert.id)}
                startDate={alert.startDate}
                endDate={alert.endDate}
                onPress={() => onPressAlert(alert)}
              />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
      <AlertSheet alert={selectedAlert} onClose={() => setSelectedAlert(null)} />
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
