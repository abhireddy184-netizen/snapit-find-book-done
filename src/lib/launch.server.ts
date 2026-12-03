// Server-only: Early Access Launch Mode, provider eligibility and waitlist notices.
import { isProEligible, launchModeAllows, isLaunchMode, type LaunchMode, type ProCandidate } from "./launch-eligibility";
import { haversineMiles, lookupZip } from "./us-zip";

type Admin = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

/** Missing settings or a database failure always means prelaunch (default deny). */
export async function getLaunchMode(admin: Admin): Promise<LaunchMode> {
  try {
    const { data, error } = await admin.from("launch_settings").select("mode").eq("id", true).maybeSingle();
    if (error || !isLaunchMode(data?.mode)) return "prelaunch";
    return data.mode;
  } catch {
    return "prelaunch";
  }
}

async function hasActiveLaunchArea(admin: Admin, categorySlug: string, zip: string, serviceSlug?: string): Promise<boolean> {
  let query = admin
    .from("launch_areas")
    .select("id")
    .eq("active", true)
    .eq("zip", zip)
    .eq("category_slug", categorySlug)
    .limit(1);
  query = serviceSlug
    ? query.or(`service_slug.is.null,service_slug.eq.${serviceSlug}`)
    : query.is("service_slug", null);
  const { data, error } = await query;
  if (error) throw error;
  return Boolean(data?.length);
}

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

/** Prelaunch blocks everyone; selected/live areas still require a real eligible pro. */
export async function isServiceAvailable(admin: Admin, categorySlug: string, zip: string, serviceSlug?: string) {
  const mode = await getLaunchMode(admin);
  if (mode === "prelaunch") return false;
  const areaActive = mode === "selected" ? await hasActiveLaunchArea(admin, categorySlug, zip, serviceSlug) : false;
  if (!launchModeAllows(mode, areaActive)) return false;
  return (await eligibleProviderIds(admin, categorySlug, zip)).length > 0;
}

/** Sends one notice per waitlist entry only after its launch area and a real pro are both available. */
export async function processLaunchWaitlist(admin: Admin) {
  if (process.env["LAUNCH_NOTIFY_EMAIL_ENABLED"] !== "true") return { skipped: "disabled" };
  const { data: rows } = await admin
    .from("launch_waitlist")
    .select("id, email, zip, category_slug, service_slug, service_label, notify_attempts")
    .is("notified_at", null)
    .lt("notify_attempts", 5)
    .limit(200);
  const cache = new Map<string, boolean>();
  let sent = 0;
  for (const r of rows ?? []) {
    const key = `${r.category_slug}|${r.service_slug ?? ""}|${r.zip}`;
    if (!cache.has(key)) cache.set(key, await isServiceAvailable(admin, r.category_slug, r.zip, r.service_slug ?? undefined));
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
