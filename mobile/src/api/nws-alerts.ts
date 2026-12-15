import { supabase } from '@/api/supabase';
import { INACTIVE_DISASTER_WINDOW_MS } from '@/lib/location-alerts';
import { NWS_ALERT_COLUMNS, isActiveNwsAlert, parseNwsAlertRows, type NwsAlert } from '@/lib/nws-alerts';

// The poller writes a burst of rows every few minutes; refetch once it settles.
const REFETCH_DELAY_MS = 1500;

async function fetchNwsAlerts(includeInactive: boolean): Promise<NwsAlert[]> {
  const query = supabase.from('nws_alerts').select(NWS_ALERT_COLUMNS);
  const since = new Date(Date.now() - INACTIVE_DISASTER_WINDOW_MS).toISOString();
  const { data, error } = await (includeInactive
    ? query.or(`active.eq.true,sent.gte.${since}`)
    : query.eq('active', true));
  if (error) throw error;
  const alerts = parseNwsAlertRows(data);
  return includeInactive ? alerts : alerts.filter(isActiveNwsAlert);
}

export function subscribeToNwsAlerts(
  onChange: (alerts: NwsAlert[]) => void,
  onError: (error: Error) => void,
  { includeInactive = false }: { includeInactive?: boolean } = {}
): () => void {
  let latest = 0;
  let unsubscribed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const load = async () => {
    const run = ++latest;
    try {
      const alerts = await fetchNwsAlerts(includeInactive);
      if (!unsubscribed && run === latest) onChange(alerts);
    } catch (error) {
      if (!unsubscribed && run === latest) onError(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const channel = supabase
    .channel(`nws-alerts-${includeInactive ? 'all' : 'active'}-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'nws_alerts' }, () => {
      clearTimeout(timer);
      timer = setTimeout(load, REFETCH_DELAY_MS);
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') load();
    });

  load();

  return () => {
    unsubscribed = true;
    clearTimeout(timer);
    supabase.removeChannel(channel);
  };
}
