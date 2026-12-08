// Server-only: sends an admin invitation email and records its delivery status.
import { SITE_URL } from "@/lib/brand";

export type InviteSendStatus = "sent" | "failed" | "suppressed";

export async function sendAdminInvitationEmail(inviteId: string): Promise<{ status: InviteSendStatus; message?: string }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: inv } = await supabaseAdmin
    .from("admin_invitations")
    .select("id, email_normalized, display_name, email_send_count, email_status, email_last_sent_at")
    .eq("id", inviteId).is("accepted_at", null).is("revoked_at", null).maybeSingle();
  if (!inv) return { status: "failed", message: "That invitation is no longer pending." };
  if (inv.email_status === "sending" && inv.email_last_sent_at && Date.now() - new Date(inv.email_last_sent_at).getTime() < 60_000) {
    return { status: "failed", message: "This invitation is already being sent." };
  }
  const attempt = (inv.email_send_count ?? 0) + 1;
  await supabaseAdmin.from("admin_invitations").update({ email_status: "sending", email_last_sent_at: new Date().toISOString() }).eq("id", inv.id);
  const acceptUrl = `${SITE_URL}/admin/register?email=${encodeURIComponent(inv.email_normalized)}`;
  let status: InviteSendStatus = "failed";
  let error: string | null = null;
  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const r = await sendTemplateEmail("admin-invitation", inv.email_normalized, {
      templateData: { name: inv.display_name ?? undefined, email: inv.email_normalized, acceptUrl },
      idempotencyKey: `admin-invitation-${inv.id}-${attempt}`,
    });
    status = r.sent ? "sent" : "suppressed";
    if (!r.sent) error = "This address has blocked emails from GetPros (unsubscribed, bounced or marked as spam).";
  } catch (e) {
    console.error("[admin-invite] send failed:", e);
    error = "The email service didn't accept the message. Try Resend in a few minutes.";
  }
  await supabaseAdmin.from("admin_invitations").update({
    email_status: status, email_send_count: attempt, email_last_error: error, email_last_sent_at: new Date().toISOString(),
  }).eq("id", inv.id);
  return error ? { status, message: error } : { status };
}
