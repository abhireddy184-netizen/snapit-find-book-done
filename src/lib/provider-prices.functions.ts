import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const listProviderPrices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ providerId: z.string().uuid() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("is_admin");
    if (admin !== true) throw new Error("Admins only.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: prices, error } = await supabaseAdmin.from("provider_services")
      .select("id, category_label, price_cents, approved_price_cents, price_approved_at").eq("user_id", data.providerId);
    if (error) throw new Error("Could not load service prices.");
    return prices ?? [];
  });
export const reviewProviderPrice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    serviceId: z.string().uuid(), priceCents: z.number().int().min(100).max(100_000_000).optional(),
    approve: z.boolean(),
  }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("is_admin");
    if (admin !== true) throw new Error("Admins only.");
    if (data.approve && data.priceCents == null) throw new Error("Enter an approved price.");
    const result = data.approve && data.priceCents != null
      ? await context.supabase.rpc("admin_review_provider_price", { _service_id: data.serviceId, _price_cents: data.priceCents })
      : await context.supabase.rpc("admin_reject_provider_price", { _service_id: data.serviceId });
    if (result.error) throw new Error("Could not review this price.");
    return { ok: true };
  });