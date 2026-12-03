// Server-only: marks a service order as placed once its card is saved in Stripe.
// Shared by the order page's confirm call and the Stripe webhook (backup).
type Admin = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

export const ORDER_COLUMNS =
  "id, order_number, category_slug, service_slug, service_name, package, package_label, subtotal_cents, service_fee_cents, total_cents, currency, service_address, service_zip, preferred_date, preferred_window, details, status, payment_status, placed_at, created_at";

/** Idempotent: only an order still awaiting payment moves to placed. Returns true when it is placed. */
export async function markOrderPlaced(admin: Admin, orderId: string, paymentMethodId: string): Promise<boolean> {
  const { data: updated } = await admin
    .from("service_orders")
    .update({ status: "placed", payment_status: "method_saved", payment_method_id: paymentMethodId, placed_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "awaiting_payment")
    .select("id, order_number, customer_id, service_name, package_label, service_address, service_zip, preferred_date, preferred_window, contact_phone, details, total_cents")
    .maybeSingle();
  if (updated) {
    try {
      const { sendOwnerAlert } = await import("./owner-notify.server");
      const { data: res } = await admin.auth.admin.getUserById(updated.customer_id);
      await sendOwnerAlert(`order-${updated.id}`, "order", {
        leadType: "order",
        name: (res?.user?.user_metadata?.["full_name"] as string | undefined) ?? null,
        email: res?.user?.email ?? null,
        phone: updated.contact_phone,
        service: `${updated.service_name} — ${updated.package_label}`,
        zip: updated.service_zip,
        location: updated.service_address,
        source: `Order ${updated.order_number}`,
        note: `Preferred ${updated.preferred_date} (${updated.preferred_window}). Est. total $${(updated.total_cents / 100).toFixed(2)}. Card saved, not charged.${updated.details ? ` Notes: ${updated.details}` : ""}`,
        submittedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error("[orders] owner alert failed:", err instanceof Error ? err.message : err);
    }
    return true;
  }
  const { data: row } = await admin.from("service_orders").select("status").eq("id", orderId).maybeSingle();
  return !!row && row.status !== "awaiting_payment" && row.status !== "cancelled";
}

/** Charges the saved card for a finished order, paid to the assigned pro (Founding Pros fee waiver applied). */
export async function chargeCompletedOrder(admin: Admin, orderId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const { data: o } = await admin
    .from("service_orders")
    .select("id, customer_id, matched_provider_id, subtotal_cents, service_fee_cents, total_cents, payment_method_id, payment_status, status")
    .eq("id", orderId)
    .maybeSingle();
  if (!o) return { ok: false, message: "Order not found." };
  if (o.payment_status === "captured") return { ok: true };
  if (!o.matched_provider_id || o.status !== "matched") return { ok: false, message: "Assign a pro before charging." };
  if (!o.payment_method_id) return { ok: false, message: "This order has no saved card." };
  const p = await import("./payments.server");
  const acct = await p.getPayoutAccount(admin, o.matched_provider_id);
  if (!acct) return { ok: false, message: "This pro hasn't finished payout setup in Stripe yet." };
  const { isFoundingProFeeWaived, computeBookingAmounts } = await import("./pricing");
  const { count: priorOrders } = await admin
    .from("service_orders").select("id", { count: "exact", head: true })
    .eq("matched_provider_id", o.matched_provider_id).eq("payment_status", "captured");
  const priorBookings = await p.countProPaidJobs(admin, o.matched_provider_id, "00000000-0000-0000-0000-000000000000");
  const waived = isFoundingProFeeWaived((priorOrders ?? 0) + priorBookings);
  const fee = computeBookingAmounts(o.subtotal_cents, { waivePlatformFee: waived }).platform_fee_cents + o.service_fee_cents;
  try {
    const { getStripe } = await import("./stripe.server");
    const stripe = getStripe();
    const platformCustomer = await p.ensureStripeCustomer(admin, o.customer_id);
    const connCus = await p.ensureConnectedCustomer(admin, o.customer_id, platformCustomer, acct);
    const cloned = await stripe.paymentMethods.create({ customer: platformCustomer, payment_method: o.payment_method_id }, { stripeAccount: acct });
    await stripe.paymentMethods.attach(cloned.id, { customer: connCus }, { stripeAccount: acct });
    const pi = await stripe.paymentIntents.create(
      {
        amount: o.total_cents, currency: "usd", customer: connCus, payment_method: cloned.id,
        off_session: true, confirm: true, application_fee_amount: fee, metadata: { order_id: o.id },
      },
      { stripeAccount: acct, idempotencyKey: `order-charge-${o.id}` },
    );
    if (pi.status !== "succeeded") {
      await admin.from("service_orders").update({ payment_status: "failed" }).eq("id", o.id);
      return { ok: false, message: "The card was declined. Ask the customer to update their card." };
    }
    await admin.from("service_orders").update({ status: "completed", payment_status: "captured" }).eq("id", o.id);
    return { ok: true };
  } catch (err) {
    console.error("[orders] charge failed:", err instanceof Error ? err.message : err);
    await admin.from("service_orders").update({ payment_status: "failed" }).eq("id", o.id);
    return { ok: false, message: "The charge didn't go through. Please try again." };
  }
}
