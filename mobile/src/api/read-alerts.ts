import { z } from 'zod';

import { supabase } from '@/api/supabase';

const ReadAlertSchema = z.object({ alert_id: z.string() });

export function subscribeToReadAlerts(
  userId: string,
  onChange: (ids: ReadonlySet<string>) => void,
  onError: (error: Error) => void
): () => void {
  let unsubscribed = false;
  const ids = new Set<string>();
  const emit = () => !unsubscribed && onChange(new Set(ids));

  const load = async () => {
    const { data, error } = await supabase.from('read_alerts').select('alert_id');
    if (unsubscribed) return;
    if (error) return onError(error);
    for (const row of data) {
      const parsed = ReadAlertSchema.safeParse(row);
      if (parsed.success) ids.add(parsed.data.alert_id);
    }
    emit();
  };

  const channel = supabase
    .channel(`read-alerts-${userId}-${Math.random().toString(36).slice(2)}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'read_alerts', filter: `user_id=eq.${userId}` },
      ({ new: row }) => {
        const parsed = ReadAlertSchema.safeParse(row);
        if (!parsed.success) return;
        ids.add(parsed.data.alert_id);
        emit();
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') load();
    });

  load();

  return () => {
    unsubscribed = true;
    supabase.removeChannel(channel);
  };
}

export async function markAlertRead(alertId: string): Promise<void> {
  const { error } = await supabase
    .from('read_alerts')
    .upsert({ alert_id: alertId }, { onConflict: 'user_id,alert_id', ignoreDuplicates: true });
  if (error) throw error;
}
