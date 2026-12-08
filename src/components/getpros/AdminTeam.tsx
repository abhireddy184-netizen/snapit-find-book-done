import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, ShieldCheck, UserPlus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useServerFn } from "@tanstack/react-start";
import { inviteAdmin, resendAdminInvite } from "@/lib/admin-invite.functions";

/** True only for the Super Admin; the backend re-checks on every privileged action. */
export function useIsSuperAdmin(): boolean {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ["is-super-admin", user?.id],
    enabled: !!user,
    queryFn: async () => (await supabase.rpc("is_super_admin")).data === true,
  });
  return q.data === true;
}

const EMAIL_STATUS: Record<string, string> = { not_sent: "email not sent", sending: "sending email…", sent: "email sent", failed: "email failed", suppressed: "email blocked by recipient" };

const ACTION_LABELS: Record<string, string> = {
  admin_invited: "Invited an admin",
  admin_invite_cancelled: "Cancelled an admin invite",
  admin_invite_accepted: "Accepted admin invite",
  staff_role_changed: "Admin access granted",
  staff_role_removed: "Admin access removed",
  provider_verification: "Changed Pro verification",
  service_price_approved: "Approved a Pro price",
  service_price_rejected: "Rejected a Pro price",
  provider_document_review: "Reviewed a Pro document",
  provider_document_access: "Opened a Pro document",
  refund_issued: "Issued a refund",
  refund_failed: "Refund failed",
  card_charged: "Charged a card",
  card_charge_failed: "Card charge failed",
  payment_action_denied: "Blocked payment attempt",
  admin_removed: "Removed an admin",
};

/** Admin settings: team management (Super Admin only) and the shared activity log. */
export function AdminTeam({ isSuper }: { isSuper: boolean }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const admins = useQuery({
    queryKey: ["admin-team"],
    enabled: isSuper,
    queryFn: async () => {
      const [a, i] = await Promise.all([
        supabase.rpc("super_admin_list_admins"),
        supabase.from("admin_invitations").select("id, email_normalized, display_name, created_at, email_status, email_last_sent_at, email_send_count, email_last_error").is("accepted_at", null).is("revoked_at", null).order("created_at", { ascending: false }),
      ]);
      if (a.error) throw a.error;
      return { admins: a.data ?? [], invites: i.data ?? [] };
    },
  });

  const log = useQuery({
    queryKey: ["admin-activity"],
    queryFn: async () => {
      const { data } = await supabase.from("security_audit_events").select("id, action, actor_id, metadata, created_at").order("created_at", { ascending: false }).limit(25);
      return data ?? [];
    },
  });

  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-team"] }); qc.invalidateQueries({ queryKey: ["admin-activity"] }); };

  const inviteFn = useServerFn(inviteAdmin);
  const resendFn = useServerFn(resendAdminInvite);
  const invite = useMutation({
    mutationFn: async () => {
      const r = await inviteFn({ data: { email, name } });
      if (!r.ok) throw new Error(r.message);
      return r;
    },
    onSuccess: (r) => {
      const to = email.trim();
      setMsg(r.status === "sent"
        ? { ok: true, text: `Invitation emailed to ${to}. They'll create an account with this email, confirm it, then sign in at getpros.ai/admin/login.` }
        : { ok: false, text: `Invite saved, but the email wasn't sent: ${r.message ?? "unknown error"}` });
      setEmail(""); setName(""); refresh();
    },
    onError: (e: Error) => setMsg({ ok: false, text: e.message }),
  });
  const resend = useMutation({
    mutationFn: async (id: string) => resendFn({ data: { id } }),
    onSuccess: (r) => { setMsg(r.ok ? { ok: true, text: "Invitation email sent again." } : { ok: false, text: r.message ?? "We couldn't resend the invitation." }); refresh(); },
    onError: (e: Error) => setMsg({ ok: false, text: e.message }),
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc("super_admin_revoke_invitation", { _id: id }); if (error) throw error; },
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc("super_admin_remove_admin", { _user_id: id }); if (error) throw error; },
    onSuccess: refresh,
  });

  const names = new Map((admins.data?.admins ?? []).map((a) => [a.user_id, a.full_name || a.email]));

  return (
    <section className="surface-card p-4">
      <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Admin settings</h2>
      {isSuper ? (
        <>
          <form
            className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
            onSubmit={(e) => { e.preventDefault(); setMsg(null); invite.mutate(); }}
          >
            <input className="gp-input min-w-0" placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} aria-label="Admin name" />
            <input className="gp-input min-w-0" type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Admin email" />
            <button type="submit" disabled={invite.isPending} className="gp-btn gp-btn-brand gp-btn-sm">
              {invite.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Invite Admin
            </button>
          </form>
          <p className="mt-1 text-xs text-muted-foreground">Invited people join as Operations Admin: Pros, documents, approvals, customers, bookings, orders and stats. Refunds, card charges and admin management stay with you.</p>
          {msg && <p className={`mt-2 rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-primary/10" : "bg-destructive/10 text-destructive"}`}>{msg.text}</p>}

          <ul className="mt-4 space-y-2">
            {(admins.data?.admins ?? []).map((a) => (
              <li key={a.user_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                <span className="min-w-0 truncate"><strong>{a.full_name || a.email}</strong> <span className="text-muted-foreground">{a.email}</span></span>
                {a.is_super ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><ShieldCheck className="h-4 w-4" /> Super Admin</span>
                ) : (
                  <button type="button" className="text-xs font-semibold text-destructive" disabled={remove.isPending}
                    onClick={() => { if (confirm(`Remove admin access for ${a.email}?`)) remove.mutate(a.user_id); }}>Operations Admin · Remove</button>
                )}
              </li>
            ))}
            {(admins.data?.invites ?? []).map((i) => (
              <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
                <span className="min-w-0 truncate">{i.display_name ? <strong>{i.display_name} </strong> : null}<span className="text-muted-foreground">{i.email_normalized}</span>
                  <span className={`block text-xs ${i.email_status === "sent" ? "text-primary" : i.email_status === "not_sent" || i.email_status === "sending" ? "text-muted-foreground" : "text-destructive"}`}>
                    Invite pending · {EMAIL_STATUS[i.email_status] ?? i.email_status}
                    {i.email_last_sent_at && i.email_status !== "not_sent" ? ` · ${new Date(i.email_last_sent_at).toLocaleString()}` : ""}
                    {i.email_send_count > 1 ? ` · sent ${i.email_send_count}×` : ""}
                    {i.email_last_error && i.email_status !== "sent" ? ` · ${i.email_last_error}` : ""}
                  </span></span>
                <span className="flex shrink-0 items-center gap-2">
                  <button type="button" disabled={resend.isPending} onClick={() => resend.mutate(i.id)} className="text-xs font-semibold text-primary">
                    {resend.isPending && resend.variables === i.id ? "Sending…" : "Resend invitation"}
                  </button>
                  <button type="button" aria-label={`Cancel invite for ${i.email_normalized}`} onClick={() => cancel.mutate(i.id)} className="text-muted-foreground"><X className="h-4 w-4" /></button>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">You're an Operations Admin. Only the Super Admin can manage admins, refunds and card charges.</p>
      )}

      <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-muted-foreground">Admin activity</h3>
      <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto text-xs">
        {(log.data ?? []).map((e) => {
          const meta = (e.metadata ?? {}) as Record<string, unknown>;
          const detail = typeof meta["email"] === "string" ? ` · ${meta["email"]}` : typeof meta["to"] === "string" ? ` · ${meta["to"]}` : "";
          return (
            <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <span className="min-w-0 truncate">{ACTION_LABELS[e.action] ?? e.action}{detail}{e.actor_id && names.get(e.actor_id) ? ` — ${names.get(e.actor_id)}` : ""}</span>
              <time className="shrink-0 text-muted-foreground">{new Date(e.created_at).toLocaleString()}</time>
            </li>
          );
        })}
        {log.data?.length === 0 && <li className="text-muted-foreground">No activity yet.</li>}
      </ul>
    </section>
  );
}
