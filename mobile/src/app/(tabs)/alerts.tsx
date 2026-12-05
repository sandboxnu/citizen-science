import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { AlertSheet } from '@/components/alert-sheet';
import { AlertItem } from '@/components/alerts/alert-item';
import { AlertSection } from '@/components/alerts/alert-section';
import { AlertsHeader, type AlertsTab } from '@/components/alerts/alerts-header';
import { ThemedView } from '@/components/themed-view';
import { EmptyState } from '@/components/ui/empty-state';
import { Palette, Spacing } from '@/constants/theme';
import { MOCK_LOCATION_ACCURACY_METERS, MOCK_USER_LOCATION } from '@/constants/mock-location';
import { useNow } from '@/hooks/use-now';
import { useNwsAlerts } from '@/hooks/use-nws-alerts';
import { useReadAlerts } from '@/hooks/use-read-alerts';
import { ALERT_SECTION_LABELS, groupAlertsBySection } from '@/lib/alert-sections';
import { getLocationAlerts, type LocationAlert } from '@/lib/location-alerts';
import type { NwsAlert } from '@/lib/nws-alerts';

const CLOCK_TICK_MS = 60 * 1000;

export default function AlertsScreen() {
  const { alerts: nwsAlerts } = useNwsAlerts({ includeInactive: true });
  const now = useNow(CLOCK_TICK_MS);
  const router = useRouter();
  const [selectedAlert, setSelectedAlert] = useState<NwsAlert | null>(null);
  const { readIds, markRead } = useReadAlerts();
  const [activeTab, setActiveTab] = useState<AlertsTab>('all');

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

  const onTabChange = () => {
    if (activeTab === 'all'){
      setActiveTab('unread');

    } else {
      setActiveTab('all');
    }
  };

  const markAllRead = () => {
    alerts.forEach((alert) => markRead(alert.id));
  }

  const unreadAlerts = useMemo(() => alerts.filter((alert) => !readIds.has(alert.id)), [alerts, readIds]);
  const visibleAlerts = activeTab === 'all' ? alerts : unreadAlerts;
  const sections = useMemo(() => groupAlertsBySection(visibleAlerts, now), [visibleAlerts, now]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <AlertsHeader
            activeTab={activeTab}
            onTabChange={onTabChange}
            allCount={alerts.length}
            unreadCount={unreadAlerts.length}
            onMarkAllRead={markAllRead}
          />
          {visibleAlerts.length === 0 ? (
            <View style={styles.empty}>
              {activeTab === 'all' ? (
                <EmptyState title="There are no alerts yet." body="Alerts will show up here." />
              ) : (
                <EmptyState title="You’re all caught!" body="New alerts will appear here." />
              )}
            </View>
          ) : (
            <View style={styles.sections}>
              {sections.map((section) => (
                <AlertSection key={section.key} title={ALERT_SECTION_LABELS[section.key]}>
                  {section.items.map((alert, index) => (
                    <AlertItem
                      key={alert.id}
                      type={alert.type}
                      read={readIds.has(alert.id)}
                      startDate={alert.startDate}
                      endDate={alert.endDate}
                      divider={index < section.items.length - 1}
                      onPress={() => onPressAlert(alert)}
                    />
                  ))}
                </AlertSection>
              ))}
            </View>
          )}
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
    flexGrow: 1,
    paddingTop: Spacing.ten,
    paddingBottom: Spacing.three,
    gap: Spacing.four,
  },
  sections: { width: '100%', gap: Spacing.two },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
