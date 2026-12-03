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
