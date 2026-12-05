import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { addDaysIso, LEAD_TIME_MINUTES, slotsForDate, todayInZone, zoneForPlace } from "./service-hours";

/** Only available starts are returned; private busy ranges never leave the server. */
export const getCustomerAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ providerId: z.string().uuid(), zip: z.string().regex(/^\d{5}$/), categorySlug: z.string().regex(/^[a-z0-9-]+$/).max(80) }).strict().parse(input))
  .handler(async ({ data, context }): Promise<{ iso: string; slots: number[] }[]> => {
    const { data: me } = await context.supabase.from("profiles").select("role,is_provider").eq("id", context.userId).maybeSingle();
    if (me?.role !== "customer" || me.is_provider) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { eligibleProviderIds, isServiceAvailable } = await import("./launch.server");
    if (!(await isServiceAvailable(supabaseAdmin, data.categorySlug, data.zip)) || !(await eligibleProviderIds(supabaseAdmin, data.categorySlug, data.zip)).includes(data.providerId)) return [];
    const { lookupZip } = await import("./us-zip");
    const place = await lookupZip(data.zip);
    const zone = place ? zoneForPlace(place) : null;
    if (!zone) return [];
    const { data: pro, error: profileError } = await supabaseAdmin.from("provider_profiles").select("default_duration_minutes,travel_buffer_minutes").eq("user_id", data.providerId).single();
    if (profileError || !pro) return [];
    const notBefore = new Date(Date.now() + LEAD_TIME_MINUTES * 60_000);
    const today = todayInZone(zone, notBefore);
    const [hours, busy] = await Promise.all([
      supabaseAdmin.from("provider_availability").select("weekday,start_minute,end_minute").eq("provider_id", data.providerId),
      supabaseAdmin.rpc("provider_busy_intervals", { _provider_id: data.providerId, _from: new Date().toISOString(), _to: new Date(Date.now() + 16 * 86400000).toISOString() }),
    ]);
    if (hours.error || busy.error) throw new Error("Could not load available times.");
    return Array.from({ length: 14 }, (_, i) => {
      const iso = addDaysIso(today, i);
      return { iso, slots: slotsForDate(iso, {
        durationMinutes: pro.default_duration_minutes, bufferMinutes: pro.travel_buffer_minutes, timeZone: zone, notBefore,
        hours: (hours.data ?? []).map((h) => ({ weekday: h.weekday, startMinute: h.start_minute, endMinute: h.end_minute })),
        busy: (busy.data ?? []).map((b) => ({ startAt: b.starts_at, endAt: b.ends_at })),
      }) };
    }).filter((day) => day.slots.length > 0);
  });