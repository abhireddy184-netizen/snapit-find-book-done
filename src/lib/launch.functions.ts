import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeEmail } from "./launch-eligibility";

const Zip = z.string().regex(/^\d{5}$/);
const Slug = z.string().min(1).max(80);

/** Public: can a real, payout-ready pro serve this service at this ZIP right now? */
export const checkServiceAvailability = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ categorySlug: Slug, zip: Zip }).parse(d))
  .handler(async ({ data }): Promise<{ available: boolean }> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { isServiceAvailable } = await import("./launch.server");
      return { available: await isServiceAvailable(supabaseAdmin, data.categorySlug, data.zip) };
    } catch (err) {
      console.error("[launch] availability check failed:", err instanceof Error ? err.message : err);
      return { available: false };
    }
  });

const hits = new Map<string, number[]>();

/** Public: join the "notify me" list. Requires explicit consent; one entry per email + ZIP + service. */
export const joinLaunchWaitlist = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      email: z.string().trim().email().max(254),
      zip: Zip,
      categorySlug: Slug,
      serviceSlug: z.string().max(120).optional(),
      serviceLabel: z.string().trim().max(160).optional(),
      consent: z.literal(true),
    }).parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: boolean; message?: string }> => {
    const { getRequestIP } = await import("@tanstack/react-start/server");
    const ip = getRequestIP({ xForwardedFor: true }) ?? "unknown";
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
    if (recent.length >= 5) return { ok: false, message: "Too many tries. Please wait a minute." };
    hits.set(ip, [...recent, now]);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("launch_waitlist").upsert(
      {
        email: data.email,
        email_normalized: normalizeEmail(data.email),
        zip: data.zip,
        category_slug: data.categorySlug,
        service_slug: data.serviceSlug ?? null,
        service_label: data.serviceLabel ?? null,
        consent_at: new Date().toISOString(),
      },
      { onConflict: "email_normalized,zip,category_slug", ignoreDuplicates: true },
    );
    if (error) {
      console.error("[launch] waitlist insert failed:", error.message);
      return { ok: false, message: "We couldn't save that. Please try again." };
    }
    return { ok: true };
  });

/** Admin: demand by ZIP and service. */
export const listLaunchDemand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ zip: string; category: string; service: string | null; count: number; notified: number }[]> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return [];
    const { data } = await context.supabase.from("launch_waitlist").select("zip, category_slug, service_label, notified_at").limit(5000);
    const m = new Map<string, { zip: string; category: string; service: string | null; count: number; notified: number }>();
    for (const r of data ?? []) {
      const k = `${r.zip}|${r.category_slug}`;
      const e = m.get(k) ?? { zip: r.zip, category: r.category_slug, service: r.service_label, count: 0, notified: 0 };
      e.count++;
      if (r.notified_at) e.notified++;
      m.set(k, e);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
  });
