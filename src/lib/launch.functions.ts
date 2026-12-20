import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isLaunchMode, normalizeEmail, resolveLaunchService, type LaunchMode } from "./launch-eligibility";

const Zip = z.string().regex(/^\d{5}$/);
const Slug = z.string().regex(/^[a-z0-9-]+$/).min(1).max(80);
const ServiceSlug = z.string().regex(/^[a-z0-9-]+$/).min(1).max(120).optional();

/** Public: the global launch mode, never private settings or customer data. */
export const getLaunchMode = createServerFn({ method: "POST" }).handler(async (): Promise<{ mode: LaunchMode }> => {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getLaunchMode: readMode } = await import("./launch.server");
    return { mode: await readMode(supabaseAdmin) };
  } catch {
    return { mode: "prelaunch" };
  }
});

/**
 * Signed-in customers only: both launch activation and a real, payout-ready pro are required.
 * Guests learn nothing here; the order page shows them only the public launch mode.
 */
export const checkServiceAvailability = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ categorySlug: Slug, zip: Zip, serviceSlug: ServiceSlug }).parse(d))
  .handler(async ({ data, context }): Promise<{ available: boolean }> => {
    try {
      const { data: me } = await context.supabase.from("profiles").select("role,is_provider").eq("id", context.userId).maybeSingle();
      if (me?.role !== "customer" || me.is_provider) return { available: false };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { isServiceAvailable } = await import("./launch.server");
      return { available: await isServiceAvailable(supabaseAdmin, data.categorySlug, data.zip, data.serviceSlug) };
    } catch (err) {
      console.error("[launch] availability check failed:", err instanceof Error ? err.message : err);
      return { available: false };
    }
  });

/** Public: one consented entry per normalized email + ZIP + category + service. */
export const joinLaunchWaitlist = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      email: z.string().trim().email().max(254),
      zip: Zip,
      categorySlug: Slug,
      serviceSlug: ServiceSlug,
      serviceLabel: z.string().trim().max(160).optional(),
      consent: z.literal(true),
    }).parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: true; duplicate: boolean } | { ok: false; message: string }> => {
    const service = resolveLaunchService(data.categorySlug, data.serviceSlug, data.serviceLabel);
    if (!service) return { ok: false, message: "Choose a valid GetPros service." };
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { getRequestIP } = await import("@tanstack/react-start/server");
      const { createHmac } = await import("node:crypto");
      const secret = process.env["LOVABLE_API_KEY"] ?? process.env["CRON_SECRET"];
      if (!secret) return { ok: false, message: "We couldn't save that right now. Please try again later." };
      const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
      // A fixed one-minute window is deliberately approximate; only its HMAC is stored, never the IP.
      const windowStart = new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString();
      const key = createHmac("sha256", secret).update(`launch-waitlist:${ip}`).digest("hex");
      const { data: allowed, error: limitError } = await supabaseAdmin.rpc("consume_launch_waitlist_attempt", {
        _key: key, _window_start: windowStart, _limit: 5,
      });
      if (limitError) throw limitError;
      if (!allowed) return { ok: false, message: "Too many tries. Please wait a minute and try again." };

      const { lookupZip } = await import("./us-zip");
      const place = await lookupZip(data.zip);
      if (!place) return { ok: false, message: "Enter a valid 5-digit US ZIP code." };
      const { error } = await supabaseAdmin.from("launch_waitlist").insert({
        email: data.email.trim(),
        email_normalized: normalizeEmail(data.email),
        zip: data.zip,
        city: place.city,
        state: place.state,
        category_slug: service.categorySlug,
        service_slug: service.serviceSlug,
        service_label: service.serviceLabel,
        consent_at: new Date().toISOString(),
        source: "launch_modal",
      });
      // The response is identical for a new entry and an existing email/service/location.
      if (error?.code === "23505") return { ok: true, duplicate: false };
      if (error) throw error;
      return { ok: true, duplicate: false };
    } catch (err) {
      console.error("[launch] waitlist insert failed:", err instanceof Error ? err.message : err);
      return { ok: false, message: "We couldn't save that. Please try again." };
    }
  });

export type LaunchDemandRow = {
  zip: string;
  city: string | null;
  state: string | null;
  category: string;
  serviceSlug: string | null;
  service: string | null;
  count: number;
  notified: number;
};

/** Admin: filtered demand by ZIP and service, without exposing email addresses. */
export const listLaunchDemand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    zip: Zip.optional(), categorySlug: Slug.optional(), serviceSlug: ServiceSlug,
  }).parse(d))
  .handler(async ({ data: filters, context }): Promise<LaunchDemandRow[]> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return [];
    let query = context.supabase
      .from("launch_waitlist")
      .select("zip, city, state, category_slug, service_slug, service_label, notified_at")
      .order("created_at", { ascending: false })
      .limit(10000);
    if (filters.zip) query = query.eq("zip", filters.zip);
    if (filters.categorySlug) query = query.eq("category_slug", filters.categorySlug);
    if (filters.serviceSlug) query = query.eq("service_slug", filters.serviceSlug);
    const { data, error } = await query;
    if (error) throw error;
    const m = new Map<string, LaunchDemandRow>();
    for (const r of data ?? []) {
      const k = `${r.zip}|${r.category_slug}|${r.service_slug ?? ""}`;
      const e = m.get(k) ?? {
        zip: r.zip, city: r.city, state: r.state, category: r.category_slug,
        serviceSlug: r.service_slug, service: r.service_label, count: 0, notified: 0,
      };
      e.count++;
      if (r.notified_at) e.notified++;
      m.set(k, e);
    }
    return [...m.values()].sort((a, b) => b.count - a.count || a.zip.localeCompare(b.zip));
  });

export type LaunchArea = {
  id: string;
  zip: string;
  city: string | null;
  state: string | null;
  category_slug: string;
  service_slug: string | null;
  active: boolean;
};

/** Admin: current global mode and future activation areas. */
export const getLaunchAdminState = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ mode: LaunchMode; areas: LaunchArea[] }> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return { mode: "prelaunch", areas: [] };
    const [settings, areas] = await Promise.all([
      context.supabase.from("launch_settings").select("mode").eq("id", true).maybeSingle(),
      context.supabase.from("launch_areas").select("id, zip, city, state, category_slug, service_slug, active").order("created_at", { ascending: false }),
    ]);
    if (settings.error || areas.error) throw settings.error ?? areas.error;
    return { mode: isLaunchMode(settings.data?.mode) ? settings.data.mode : "prelaunch", areas: areas.data ?? [] };
  });

export const setLaunchMode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ mode: z.enum(["prelaunch", "selected", "live"]) }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return { ok: false, message: "Admins only." };
    const { error } = await context.supabase.from("launch_settings").upsert({
      id: true, mode: data.mode, updated_at: new Date().toISOString(), updated_by: context.userId,
    });
    if (error) return { ok: false, message: "Launch mode could not be saved." };
    return { ok: true };
  });

export const addLaunchArea = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ zip: Zip, categorySlug: Slug, serviceSlug: ServiceSlug }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return { ok: false, message: "Admins only." };
    const service = resolveLaunchService(data.categorySlug, data.serviceSlug);
    if (!service || service.categorySlug === "general") return { ok: false, message: "Choose a valid category and service." };
    const { lookupZip } = await import("./us-zip");
    const place = await lookupZip(data.zip);
    if (!place) return { ok: false, message: "Enter a valid US ZIP code." };
    const { error } = await context.supabase.from("launch_areas").insert({
      zip: data.zip, city: place.city, state: place.state,
      category_slug: service.categorySlug, service_slug: service.serviceSlug,
      active: true, created_by: context.userId,
    });
    if (error?.code === "23505") return { ok: false, message: "That ZIP/service launch rule already exists." };
    if (error) return { ok: false, message: "Launch area could not be added." };
    return { ok: true };
  });

export const setLaunchAreaActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return { ok: false, message: "Admins only." };
    const { error } = await context.supabase.from("launch_areas").update({ active: data.active }).eq("id", data.id);
    if (error) return { ok: false, message: "Launch area could not be updated." };
    return { ok: true };
  });
