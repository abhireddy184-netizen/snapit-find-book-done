// Server-only: Smart Launch Mode availability, waitlist and "now available" notices.
import { isProEligible, type ProCandidate } from "./launch-eligibility";
import { haversineMiles, lookupZip } from "./us-zip";

type Admin = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

/** IDs of approved, accepting, payout-ready pros with hours who serve this category at this ZIP. */
export async function eligibleProviderIds(admin: Admin, categorySlug: string, zip: string): Promise<string[]> {
  const place = await lookupZip(zip);
  if (!place) return [];
  const { data: pros, error } = await admin
    .from("provider_profiles")
    .select("user_id, service_zip, service_radius_miles, service_category, verification_status, accepting_bookings")
    .eq("verification_status", "verified")
    .eq("accepting_bookings", true);
  if (error) throw error;
  if (!pros?.length) return [];
  const ids = pros.map((p) => p.user_id);
  const [svc, pay, hrs] = await Promise.all([
    admin.from("provider_services").select("user_id, category_slug").in("user_id", ids),
    admin.from("provider_payout_accounts").select("provider_id").in("provider_id", ids).eq("charges_enabled", true).eq("payouts_enabled", true),
    admin.from("provider_availability").select("provider_id").in("provider_id", ids),
  ]);
  if (svc.error || pay.error || hrs.error) throw svc.error ?? pay.error ?? hrs.error;
  const ready = new Set((pay.data ?? []).map((r) => r.provider_id));
  const withHours = new Set((hrs.data ?? []).map((r) => r.provider_id));
  const out: string[] = [];
  for (const p of pros) {
    const base = p.service_zip ? await lookupZip(p.service_zip) : null;
    const cats = (svc.data ?? []).filter((s) => s.user_id === p.user_id).map((s) => s.category_slug);
    if (p.service_category) cats.push(p.service_category);
    const c: ProCandidate = {
      verified: true,
      acceptingBookings: true,
      payoutReady: ready.has(p.user_id),
      hasHours: withHours.has(p.user_id),
      categories: cats,
      distanceMiles: base ? haversineMiles(base, place) : null,
      radiusMiles: p.service_radius_miles,
    };
    if (isProEligible(c, categorySlug)) out.push(p.user_id);
  }
  return out;
}

export async function isServiceAvailable(admin: Admin, categorySlug: string, zip: string) {
  return (await eligibleProviderIds(admin, categorySlug, zip)).length > 0;
}

/** Sends one "now available" email per waitlist entry once a real pro can serve it. Off unless LAUNCH_NOTIFY_EMAIL_ENABLED === "true". */
export async function processLaunchWaitlist(admin: Admin) {
  if (process.env["LAUNCH_NOTIFY_EMAIL_ENABLED"] !== "true") return { skipped: "disabled" };
  const { data: rows } = await admin
    .from("launch_waitlist")
    .select("id, email, zip, category_slug, service_label, notify_attempts")
    .is("notified_at", null)
    .lt("notify_attempts", 5)
    .limit(200);
  const cache = new Map<string, boolean>();
  let sent = 0;
  for (const r of rows ?? []) {
    const key = `${r.category_slug}|${r.zip}`;
    if (!cache.has(key)) cache.set(key, await isServiceAvailable(admin, r.category_slug, r.zip));
    if (!cache.get(key)) continue;
    // Claim first so concurrent runs never double-send.
    const { data: claimed } = await admin
      .from("launch_waitlist")
      .update({ notify_attempts: r.notify_attempts + 1 })
      .eq("id", r.id).eq("notify_attempts", r.notify_attempts).is("notified_at", null)
      .select("id").maybeSingle();
    if (!claimed) continue;
    try {
      const { sendTemplateEmail } = await import("./email-templates/send-email");
      await sendTemplateEmail("launch-available", r.email, {
        templateData: { service: r.service_label ?? "your service", zip: r.zip, category: r.category_slug },
        idempotencyKey: `launch-available-${r.id}`,
      });
      await admin.from("launch_waitlist").update({ notified_at: new Date().toISOString() }).eq("id", r.id);
      sent++;
    } catch (err) {
      console.error("[launch] notify failed:", err instanceof Error ? err.message : err);
    }
  }
  return { sent };
}
