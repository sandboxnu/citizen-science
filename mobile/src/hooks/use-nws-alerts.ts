import { useEffect, useState } from 'react';

import { subscribeToNwsAlerts } from '@/api/nws-alerts';
import type { NwsAlert } from '@/lib/nws-alerts';

/** Live NWS alerts. `includeInactive` keeps ended and cancelled ones, for the notification history. */
export function useNwsAlerts({ includeInactive = false }: { includeInactive?: boolean } = {}) {
  const [alerts, setAlerts] = useState<NwsAlert[]>([]);
  const [error, setError] = useState(false);

  useEffect(
    () =>
      subscribeToNwsAlerts(
        (next) => {
          setAlerts(next);
          setError(false);
        },
        () => setError(true),
        { includeInactive }
      ),
    [includeInactive]
  );

  return { alerts, error };
}
