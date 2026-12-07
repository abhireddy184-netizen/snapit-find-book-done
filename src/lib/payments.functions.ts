import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { computeBookingAmounts } from "./pricing";

type Amounts = ReturnType<typeof computeBookingAmounts>;

/** Price + whether this pro can take paid bookings right now. */
export const getBookingQuote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ providerId: z.string().uuid(), categorySlug: z.string().max(80).optional() }).parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: true; amounts: Amounts } | { ok: false; message: string }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getPayoutAccount, getProPriceCents } = await import("./payments.server");
    const { data: provider } = await supabaseAdmin.from("provider_profiles").select("verification_status, accepting_bookings").eq("user_id", data.providerId).maybeSingle();
    if (provider?.verification_status !== "verified" || !provider.accepting_bookings || !(await getPayoutAccount(supabaseAdmin, data.providerId))) {
      return { ok: false, message: "This pro isn't available for booking right now." };
    }
    const price = await getProPriceCents(supabaseAdmin, data.providerId, data.categorySlug);
    if (!price) return { ok: false, message: "An approved price isn't available for this service yet." };
    return { ok: true, amounts: computeBookingAmounts(price) };
  });

/** Locks the price on the customer's pending booking and opens card setup. */
export const startBookingPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ bookingId: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }): Promise<{ clientSecret: string; publishableKey: string; amounts: Amounts } | { error: string }> => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const p = await import("./payments.server");
      const b = await p.loadBooking(supabaseAdmin, data.bookingId);
      if (!b || b.customer_id !== context.userId) return { error: "We couldn't find that booking." };
      const { data: me } = await supabaseAdmin.from("profiles").select("role").eq("id", context.userId).maybeSingle();
      if (me?.role === "provider") return { error: "You're signed in with a Pro account. Use a customer account to book services." };
      const { extractZip } = await import("./us-zip");
      const zip = extractZip(b.service_address ?? "");
      const { isServiceAvailable } = await import("./launch.server");
      if (!b.category_slug || !zip || !(await isServiceAvailable(supabaseAdmin, b.category_slug, zip, b.service_slug ?? undefined))) {
        return { error: "Customer booking is currently in early access. Join the availability list instead." };
      }
      if (!p.canSaveCard(b.status, b.payment_status)) {
        return { error: "This booking's payment is already set up." };
      }
      if (!b.provider_id || !(await p.getPayoutAccount(supabaseAdmin, b.provider_id))) {
        return { error: "This pro can't take paid bookings right now." };
      }
      const { data: provider } = await supabaseAdmin.from("provider_profiles").select("verification_status, accepting_bookings").eq("user_id", b.provider_id).maybeSingle();
      if (provider?.verification_status !== "verified" || !provider.accepting_bookings) return { error: "This pro isn't available for booking right now." };
      let amounts: Amounts;
      if (b.total_cents != null && b.payment_status !== "unpaid") {
        // A card was saved before: keep the locked price.
        const sub = (b.total_cents ?? 0) - (b.service_fee_cents ?? 0);
        amounts = { ...computeBookingAmounts(sub), platform_fee_cents: b.platform_fee_cents ?? 0 };
        amounts.application_fee_cents = amounts.platform_fee_cents + amounts.service_fee_cents;
      } else {
        // Priced from the category stored on the booking, never from the browser.
        const price = await p.getProPriceCents(supabaseAdmin, b.provider_id, b.category_slug);
        if (!price) return { error: "This pro hasn't set a price yet." };
        const { isFoundingProFeeWaived } = await import("./pricing");
        const priorJobs = await p.countProPaidJobs(supabaseAdmin, b.provider_id, b.id);
        amounts = computeBookingAmounts(price, { waivePlatformFee: isFoundingProFeeWaived(priorJobs) });
        await supabaseAdmin
          .from("bookings")
          .update({
            subtotal_cents: amounts.subtotal_cents,
            service_fee_cents: amounts.service_fee_cents,
            platform_fee_cents: amounts.platform_fee_cents,
            total_cents: amounts.total_cents,
            currency: "usd",
          })
          .eq("id", b.id)
          .eq("payment_status", "unpaid");
      }
      const email = (context.claims as { email?: string } | undefined)?.email;
      const customer = await p.ensureStripeCustomer(supabaseAdmin, context.userId, email);
      const { getStripe, getPublishableKey } = await import("./stripe.server");
      const publishableKey = getPublishableKey();
      const si = await getStripe().setupIntents.create({
        customer,
        usage: "off_session",
        metadata: { booking_id: b.id },
      });
      if (!si.client_secret) return { error: "We couldn't open the card form. Please try again." };
      return { clientSecret: si.client_secret, publishableKey, amounts };
    } catch (err) {
      console.error("[payments] start failed:", err instanceof Error ? err.message : err);
      return { error: "We couldn't open the card form right now. Please try again." };
    }
  });

/** Records the saved card right away (the webhook does the same, as a backup). */
export const confirmCardSaved = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ bookingId: z.string().uuid(), setupIntentId: z.string().max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getStripe } = await import("./stripe.server");
    const { data: b } = await supabaseAdmin.from("bookings").select("customer_id").eq("id", data.bookingId).maybeSingle();
    if (!b || b.customer_id !== context.userId) return { ok: false };
    // Only look at setup intents that belong to this customer's own saved Stripe customer.
    const { data: billing } = await supabaseAdmin.from("customer_billing").select("stripe_customer_id").eq("user_id", context.userId).maybeSingle();
    if (!billing?.stripe_customer_id) return { ok: false };
    const list = await getStripe().setupIntents.list({ customer: billing.stripe_customer_id, limit: 20 });
    const si = list.data.find((x) => x.id === data.setupIntentId);
    if (!si) return { ok: false };
    if (si.metadata?.["booking_id"] !== data.bookingId || si.status !== "succeeded") {
      return { ok: false };
    }
    const pm = typeof si.payment_method === "string" ? si.payment_method : si.payment_method?.id;
    if (!pm) return { ok: false };
    const { recordSavedCard } = await import("./payments.server");
    return { ok: await recordSavedCard(supabaseAdmin, data.bookingId, pm, true) };
  });

/** Customer approves finished work: charge the held amount now. */
export const approveAndPay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ bookingId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const p = await import("./payments.server");
    const b = await p.loadBooking(supabaseAdmin, data.bookingId);
    if (!b || b.customer_id !== context.userId) return { ok: false as const, message: "We couldn't find that booking." };
    if (b.status !== "completed" || b.payment_status !== "authorized") {
      return { ok: false as const, message: "This job isn't ready for payment." };
    }
    return p.captureBooking(supabaseAdmin, b.id, true);
  });

/** Runs any due holds/captures for the signed-in user's bookings. */
export const syncMyPayments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { processDuePayments } = await import("./payments.server");
      return await processDuePayments(supabaseAdmin, { userId: context.userId });
    } catch (err) {
      console.error("[payments] sync failed:", err instanceof Error ? err.message : err);
      return { holds: 0, captures: 0 };
    }
  });

/** Admin-only refund (full by default). Reverses the pro transfer and GetPros fee proportionally. */
export const adminRefundBooking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        bookingId: z.string().uuid(),
        amountCents: z.number().int().positive().optional(),
        reason: z.string().max(300).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: true; refunded: number } | { ok: false; message: string }> => {
    const { data: isSuper } = await context.supabase.rpc("is_super_admin");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { auditPaymentAction } = await import("./admin-audit.server");
    if (isSuper !== true) {
      await auditPaymentAction(supabaseAdmin, context.userId, "payment_action_denied", { kind: "refund", booking_id: data.bookingId });
      return { ok: false, message: "Only the Super Admin can issue refunds." };
    }
    const { data: pay } = await supabaseAdmin
      .from("payments")
      .select("id, payment_intent_id, amount_cents, connected_account_id")
      .eq("booking_id", data.bookingId)
      .eq("status", "succeeded")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!pay?.payment_intent_id) return { ok: false, message: "No completed payment found for that booking." };
    const amount = Math.min(data.amountCents ?? pay.amount_cents, pay.amount_cents);
    try {
      const { getStripe } = await import("./stripe.server");
      const r = await getStripe().refunds.create(
        {
          payment_intent: pay.payment_intent_id,
          amount,
          refund_application_fee: true,
          metadata: { booking_id: data.bookingId },
        },
        pay.connected_account_id ? { stripeAccount: pay.connected_account_id } : undefined,
      );
      await supabaseAdmin.from("refunds").insert({
        payment_id: pay.id,
        booking_id: data.bookingId,
        stripe_refund_id: r.id,
        amount_cents: amount,
        reason: data.reason ?? null,
        status: r.status ?? "pending",
        created_by: context.userId,
      });
      await supabaseAdmin
        .from("bookings")
        .update({ payment_status: amount >= pay.amount_cents ? "refunded" : "partially_refunded" })
        .eq("id", data.bookingId);
      await auditPaymentAction(supabaseAdmin, context.userId, "refund_issued", { booking_id: data.bookingId, amount_cents: amount });
      return { ok: true, refunded: amount };
    } catch (err) {
      console.error("[payments] refund failed:", err instanceof Error ? err.message : err);
      await auditPaymentAction(supabaseAdmin, context.userId, "refund_failed", { booking_id: data.bookingId });
      return { ok: false, message: "Stripe couldn't process that refund." };
    }
  });
