import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isAllowedOrderDate, orderEstimate, PACKAGE_IDS } from "./order-packages";

const OrderInput = z.object({
  categorySlug: z.string().min(1).max(80),
  serviceSlug: z.string().min(1).max(120),
  pkg: z.enum(PACKAGE_IDS as [string, ...string[]]),
  street: z.string().trim().min(3, "Add your street address").max(200),
  unit: z.string().trim().max(60).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(30).optional(),
  zip: z.string().regex(/^\d{5}$/, "Enter a 5-digit US ZIP code"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  window: z.enum(["morning", "afternoon", "evening"]),
  details: z.string().trim().max(2000).optional(),
  phone: z.string().trim().max(30).optional(),
  idempotencyKey: z.string().min(8).max(80),
});

type Amounts = { subtotal_cents: number; service_fee_cents: number; total_cents: number };
type StartResult =
  | { ok: true; orderId: string; clientSecret: string; publishableKey: string; amounts: Amounts }
  | { ok: false; message: string };

/** Creates (or resumes) the customer's order at a server-computed price and opens Stripe card setup. */
export const startServiceOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => OrderInput.parse(d))
  .handler(async ({ data, context }): Promise<StartResult> => {
    try {
      const est = orderEstimate(data.categorySlug, data.serviceSlug, data.pkg as never);
      if (!est) return { ok: false, message: "We couldn't find that service. Please pick it again." };
      // 12 hours back so a customer's "tomorrow" in any US time zone is still accepted.
      const today = new Date(Date.now() - 12 * 3600 * 1000).toISOString().slice(0, 10);
      if (!isAllowedOrderDate(data.date, today)) return { ok: false, message: "Pick a day from tomorrow up to 30 days ahead." };

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: zone } = await supabaseAdmin.rpc("service_zone_for_zip", { _zip: data.zip });
      if (!zone) return { ok: false, message: "We need a valid US ZIP code for the service address." };
      const { data: me } = await supabaseAdmin.from("profiles").select("role").eq("id", context.userId).maybeSingle();
      if (me?.role === "provider") return { ok: false, message: "You're signed in with a Pro account. Use a customer account to book services." };
      const { isServiceAvailable } = await import("./launch.server");
      if (!(await isServiceAvailable(supabaseAdmin, est.hit.category.slug, data.zip, est.hit.service.slug))) {
        return { ok: false, message: "UNAVAILABLE" };
      }

      const cityLine = [data.city, [data.state, data.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      const address = [data.street, data.unit, cityLine].filter((s) => s && s.trim()).join(", ");

      let { data: order } = await supabaseAdmin
        .from("service_orders")
        .select("id, status, stripe_setup_intent_id, subtotal_cents, service_fee_cents, total_cents")
        .eq("customer_id", context.userId)
        .eq("idempotency_key", data.idempotencyKey)
        .maybeSingle();
      if (order && order.status !== "awaiting_payment") {
        return { ok: false, message: "This order is already placed. Check My bookings." };
      }
      if (!order) {
        const { data: created, error } = await supabaseAdmin
          .from("service_orders")
          .insert({
            customer_id: context.userId,
            category_slug: est.hit.category.slug,
            service_slug: est.hit.service.slug,
            service_name: est.hit.service.name,
            package: est.pkg.id,
            package_label: est.pkg.name,
            subtotal_cents: est.amounts.subtotal_cents,
            service_fee_cents: est.amounts.service_fee_cents,
            total_cents: est.amounts.total_cents,
            service_address: address,
            service_zip: data.zip,
            service_timezone: zone as string,
            preferred_date: data.date,
            preferred_window: data.window,
            details: data.details || null,
            contact_phone: data.phone || null,
            idempotency_key: data.idempotencyKey,
          })
          .select("id, status, stripe_setup_intent_id, subtotal_cents, service_fee_cents, total_cents")
          .single();
        if (error || !created) {
          console.error("[orders] insert failed:", error?.message);
          return { ok: false, message: "We couldn't save your order. Please try again." };
        }
        order = created;
      }

      const { getStripe, getPublishableKey } = await import("./stripe.server");
      const { ensureStripeCustomer } = await import("./payments.server");
      const publishableKey = getPublishableKey();
      const stripe = getStripe();
      let clientSecret: string | null = null;
      if (order.stripe_setup_intent_id) {
        const existing = await stripe.setupIntents.retrieve(order.stripe_setup_intent_id);
        if (existing.status !== "canceled" && existing.status !== "succeeded") clientSecret = existing.client_secret;
      }
      if (!clientSecret) {
        const email = (context.claims as { email?: string } | undefined)?.email;
        const customer = await ensureStripeCustomer(supabaseAdmin, context.userId, email);
        const si = await stripe.setupIntents.create(
          { customer, usage: "off_session", allowed_payment_method_types: ["card"], metadata: { order_id: order.id, kind: "service_order" } },
          { idempotencyKey: `order-si-card-${order.id}` },
        );
        clientSecret = si.client_secret;
        await supabaseAdmin.from("service_orders").update({ stripe_setup_intent_id: si.id }).eq("id", order.id);
      }
      if (!clientSecret) return { ok: false, message: "We couldn't open the card form right now. Please try again." };
      return {
        ok: true,
        orderId: order.id,
        clientSecret,
        publishableKey,
        amounts: { subtotal_cents: order.subtotal_cents, service_fee_cents: order.service_fee_cents, total_cents: order.total_cents },
      };
    } catch (err) {
      console.error("[orders] start failed:", err instanceof Error ? err.message : err);
      return { ok: false, message: "We couldn't open the card form right now. Please try again." };
    }
  });

export type PlacedOrder = {
  id: string; order_number: string; service_name: string; package_label: string;
  subtotal_cents: number; service_fee_cents: number; total_cents: number; currency: string;
  service_address: string; preferred_date: string; preferred_window: string; payment_status: string;
  status: string; created_at: string;
};

/** Confirms the saved card with Stripe and places the order. */
export const confirmServiceOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orderId: z.string().uuid(), setupIntentId: z.string().max(100) }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true; order: PlacedOrder } | { ok: false; message: string }> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: own } = await supabaseAdmin
        .from("service_orders").select("customer_id, stripe_setup_intent_id").eq("id", data.orderId).maybeSingle();
      if (!own || own.customer_id !== context.userId) return { ok: false, message: "We couldn't find that order." };
      if (!own.stripe_setup_intent_id || own.stripe_setup_intent_id !== data.setupIntentId) {
        return { ok: false, message: "Your card wasn't confirmed. Please try again." };
      }
      const { getStripe } = await import("./stripe.server");
      const si = await getStripe().setupIntents.retrieve(data.setupIntentId);
      const pm = typeof si.payment_method === "string" ? si.payment_method : si.payment_method?.id;
      if (si.metadata?.["order_id"] !== data.orderId || si.status !== "succeeded" || !pm) {
        return { ok: false, message: "Your card wasn't confirmed. Please try again." };
      }
      const { markOrderPlaced, ORDER_COLUMNS } = await import("./orders.server");
      if (!(await markOrderPlaced(supabaseAdmin, data.orderId, pm))) {
        return { ok: false, message: "We couldn't place this order. Please try again." };
      }
      const { data: order } = await supabaseAdmin.from("service_orders").select(ORDER_COLUMNS).eq("id", data.orderId).single();
      return { ok: true, order: order as unknown as PlacedOrder };
    } catch (err) {
      console.error("[orders] confirm failed:", err instanceof Error ? err.message : err);
      return { ok: false, message: "We couldn't confirm your card. Please try again." };
    }
  });

/** Admin: verified pros that can take an order (payout-ready first). */
export const listAssignablePros = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ id: string; name: string; payoutReady: boolean }[]> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return [];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pros } = await supabaseAdmin
      .from("provider_profiles").select("user_id, business_name").eq("verification_status", "verified").eq("accepting_bookings", true);
    const { data: pay } = await supabaseAdmin
      .from("provider_payout_accounts").select("provider_id").eq("charges_enabled", true).eq("payouts_enabled", true);
    const ready = new Set((pay ?? []).map((r) => r.provider_id));
    return (pros ?? [])
      .map((r) => ({ id: r.user_id, name: r.business_name, payoutReady: ready.has(r.user_id) }))
      .sort((a, b) => Number(b.payoutReady) - Number(a.payoutReady));
  });

/** Admin: assign a verified pro to a placed order. */
export const assignOrderPro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orderId: z.string().uuid(), providerId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: boolean; message?: string }> => {
    const { data: isAdmin } = await context.supabase.rpc("is_admin");
    if (isAdmin !== true) return { ok: false, message: "Only admins can assign pros." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: pro } = await supabaseAdmin
      .from("provider_profiles").select("user_id").eq("user_id", data.providerId).eq("verification_status", "verified").maybeSingle();
    if (!pro) return { ok: false, message: "Only verified pros can be assigned." };
    const { data: row } = await supabaseAdmin
      .from("service_orders").update({ matched_provider_id: data.providerId, status: "matched" })
      .eq("id", data.orderId).in("status", ["placed", "matched"]).select("id").maybeSingle();
    return row ? { ok: true } : { ok: false, message: "This order can't be reassigned now." };
  });

/** Admin: the job is done — charge the saved card and pay the pro. */
export const chargeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true } | { ok: false; message: string }> => {
    const { data: isSuper } = await context.supabase.rpc("is_super_admin");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { auditPaymentAction } = await import("./admin-audit.server");
    if (isSuper !== true) {
      await auditPaymentAction(supabaseAdmin, context.userId, "payment_action_denied", { kind: "card_charge", order_id: data.orderId });
      return { ok: false, message: "Only the Super Admin can charge cards." };
    }
    const { chargeCompletedOrder } = await import("./orders.server");
    const result = await chargeCompletedOrder(supabaseAdmin, data.orderId);
    await auditPaymentAction(supabaseAdmin, context.userId, result.ok ? "card_charged" : "card_charge_failed", { order_id: data.orderId });
    return result;
  });
