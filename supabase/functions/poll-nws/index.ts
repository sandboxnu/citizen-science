import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

import { fetchNwsAlerts, fetchNwsZones, zonesCoveredBy } from "../_shared/nws.ts";

const DEFAULT_AREA = Deno.env.get("NWS_AREA") ?? "MA";

export default {
  fetch: withSupabase({ auth: ["secret"] }, async (req, ctx) => {
    const body = await req.json().catch(() => ({}));
    const area = typeof body?.area === "string" && /^[A-Z]{2}$/.test(body.area) ? body.area : DEFAULT_AREA;
    const db = ctx.supabaseAdmin;

    try {
      const features = await fetchNwsAlerts(area);

      const covered = zonesCoveredBy(features);
      const { data: cached, error: cacheError } = await db.from("nws_zones").select("id").in("id", [...covered.keys()]);
      if (cacheError) throw cacheError;
      const have = new Set(cached.map(({ id }) => id));
      const { zones, failed } = await fetchNwsZones([...covered].filter(([id]) => !have.has(id)));
      if (zones.length > 0) {
        const { error } = await db.from("nws_zones").upsert(zones);
        if (error) throw error;
      }

      const { data: sync, error: syncError } = await db.rpc("sync_nws_alerts", { features, poll_area: area });
      if (syncError) throw syncError;

      const result = { area, zones_downloaded: zones.length, zones_failed: failed, ...sync };
      console.log(JSON.stringify(result));
      return Response.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : JSON.stringify(err);
      console.error(`poll-nws failed for ${area}: ${message}`);
      return Response.json({ area, error: message }, { status: 502 });
    }
  }),
};
