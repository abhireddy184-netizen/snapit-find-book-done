import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/** Audit access only after the caller can read the current private document row. */
export const recordProviderDocumentAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ documentId: z.string().uuid() }).strict().parse(input))
  .handler(async ({ data, context }) => {
    const { data: doc, error } = await context.supabase.from("provider_documents").select("id,user_id").eq("id", data.documentId).maybeSingle();
    if (error || !doc) throw new Error("Document access denied.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: auditError } = await supabaseAdmin.from("security_audit_events").insert({
      actor_id: context.userId, subject_id: doc.user_id, action: "provider_document_access", metadata: { document_id: doc.id },
    });
    if (auditError) throw new Error("Could not open this document.");
    return { ok: true };
  });