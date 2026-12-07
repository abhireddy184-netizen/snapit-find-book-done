import type { SupabaseClient } from "@supabase/supabase-js";

/** Records a payment action in the admin activity log. Never store Stripe IDs or card details here. */
export async function auditPaymentAction(
  admin: SupabaseClient,
  actorId: string,
  action: "refund_issued" | "refund_failed" | "card_charged" | "card_charge_failed" | "payment_action_denied",
  metadata: Record<string, string | number | null>,
): Promise<void> {
  const { error } = await admin.from("security_audit_events").insert({ actor_id: actorId, subject_id: null, action, metadata });
  if (error) console.error("[audit] could not record", action, error.message);
}
