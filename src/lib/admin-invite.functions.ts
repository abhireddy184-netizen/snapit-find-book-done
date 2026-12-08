import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sendAdminInvitationEmail } from "./admin-invite.server";

/** Super Admin only: saves the invitation (checked in the database) and emails it. */
export const inviteAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ email: z.string().trim().email().max(254), name: z.string().max(120).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("super_admin_invite_admin", { _email: data.email, _name: data.name ?? "" });
    if (error || !id) return { ok: false as const, message: error?.message ?? "We couldn't save the invitation." };
    const r = await sendAdminInvitationEmail(id as string);
    return { ok: true as const, status: r.status, message: r.message };
  });

/** Super Admin only: sends a pending invitation's email again. */
export const resendAdminInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isSuper } = await context.supabase.rpc("is_super_admin");
    if (isSuper !== true) return { ok: false as const, message: "Only the Super Admin can resend invitations." };
    const r = await sendAdminInvitationEmail(data.id);
    return { ok: r.status !== "failed", status: r.status, message: r.message };
  });
