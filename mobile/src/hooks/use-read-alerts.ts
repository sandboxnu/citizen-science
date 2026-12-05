import { useCallback, useEffect, useState } from 'react';

import { markAlertRead, subscribeToReadAlerts } from '@/api/read-alerts';
import { useAuth } from '@/hooks/use-auth';

export function useReadAlerts() {
  const { user } = useAuth();
  const userId = user?.uid;
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (!userId) return;
    return subscribeToReadAlerts(userId, setReadIds, (error) =>
      console.error('Failed to load read alerts', error)
    );
  }, [userId]);

  const markRead = useCallback(
    (alertId: string) => {
      if (!userId || readIds.has(alertId)) return;
      setReadIds((prev) => new Set(prev).add(alertId));
      markAlertRead(userId, alertId).catch((error) => console.error('Failed to mark alert read', error));
    },
    [userId, readIds]
  );

  return { readIds, markRead };
}
