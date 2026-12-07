import { SITE_URL } from "@/lib/brand";
// Server-only: subscription persistence + welcome email delivery.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { sendTemplateEmail } from "@/lib/email-templates/send-email";
import { notifyNewLead } from "@/lib/lead-notify.server";

export type SubscribeOutcome = {
  status: "subscribed" | "already_subscribed" | "resubscribed";
  emailDelivery: "sent" | "skipped" | "suppressed" | "failed";
};

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}


export async function subscribeEmail(rawEmail: string, source: string, verifiedEmail?: string): Promise<SubscribeOutcome> {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) throw new Error("Please enter a valid email address.");

  const verified = normalizeEmail(verifiedEmail ?? "") === email;
  const { data: rows, error } = await supabaseAdmin.rpc("submit_subscriber", { _email: email, _source: source, _verified: verified });
  if (error) throw new Error("We couldn't save your subscription. Please try again.");
  const row = rows?.[0];
  if (row && row.subscriber_id && (row.outcome === "subscribed" || row.outcome === "resubscribed")) {
    await sendWelcomeEmail(email, row.outcome === "resubscribed" ? row.subscriber_id : email);
    await notifyNewLead({ leadType: "subscriber", leadId: row.subscriber_id, email, source, reactivated: row.outcome === "resubscribed" });
  }

  // Public callers must not distinguish new, existing or previously opted-out addresses.
  return { status: "subscribed", emailDelivery: "skipped" };
}

export async function unsubscribeByToken(token: string): Promise<"unsubscribed" | "not_found"> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return "not_found";
  const { data, error } = await supabaseAdmin
    .from("subscribers")
    .update({ status: "unsubscribed" })
    .eq("unsubscribe_token", token)
    .select("id");
  if (error) throw new Error("We couldn't update your preferences. Please try again.");
  return data && data.length > 0 ? "unsubscribed" : "not_found";
}

async function sendWelcomeEmail(
  email: string,
  subscriberId: string,
): Promise<"sent" | "suppressed" | "failed"> {
  try {
    const result = await sendTemplateEmail("welcome", email, {
      templateData: { siteUrl: SITE_URL },
      idempotencyKey: `welcome-${subscriberId}`,
    });
    return result.sent ? "sent" : "suppressed";
  } catch (error) {
    console.error("[subscribe] Welcome email failed:", error);
    return "failed";
  }
}
