import { z } from 'zod';

import { parsePolygons } from '@/lib/polygons';

const OptionalString = z
  .string()
  .nullish()
  .transform((value) => value ?? undefined);

export const NWS_ALERT_COLUMNS =
  'id, event, message_type, severity, sent, effective, onset, ends, expires, area_desc, description, instruction, references, geometry';

/** A row from `nws_alerts`, selected with NWS_ALERT_COLUMNS. */
export const NwsAlertRowSchema = z
  .object({
    id: z.string(),
    event: z.string(),
    message_type: z.string(),
    severity: z.string(),
    sent: z.string(),
    effective: OptionalString,
    onset: OptionalString,
    ends: OptionalString,
    expires: OptionalString,
    area_desc: OptionalString,
    description: OptionalString,
    instruction: OptionalString,
    references: z.array(z.object({ identifier: z.string() })).catch([]),
    geometry: z.unknown(),
  })
  .transform(({ message_type, area_desc, geometry, ...row }) => ({
    ...row,
    messageType: message_type,
    areaDesc: area_desc,
    polygons: parsePolygons(geometry),
  }));
export type NwsAlert = z.infer<typeof NwsAlertRowSchema>;

export const parseNwsAlertRows = (rows: unknown[]): NwsAlert[] =>
  rows.flatMap((row) => NwsAlertRowSchema.safeParse(row).data ?? []);

export function isActiveNwsAlert(alert: Pick<NwsAlert, 'messageType' | 'expires'>): boolean {
  if (alert.messageType === 'Cancel') {
    return false;
  }
  return !alert.expires || Date.parse(alert.expires) > Date.now();
}
