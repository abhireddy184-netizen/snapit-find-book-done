import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { providerSetupSchema } from "./provider-setup-schema";

export const getMyProviderSetup = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: profile, error } = await context.supabase
      .from("profiles")
      .select("full_name, phone, role, is_provider")
      .eq("id", context.userId)
      .single();
    if (error || !profile) throw new Error("We could not load your account. Please try again.");
    const { data: authUser } = await context.supabase.auth.getUser();
    if (!(profile.is_provider || profile.role === "provider")) {
      // Customer account: offer an explicit application instead of a dead end.
      return {
        needsApplication: true as const,
        setup: null,
        profile,
        provider: null,
        email: authUser.user?.email || "",
        userId: context.userId,
      };
    }
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: auth } = await context.supabase.auth.getUser();
    const [{ data: pp, error: providerError }, { data: existing, error: existingError }] =
      await Promise.all([
        db.from("provider_profiles").select("*").eq("user_id", context.userId).maybeSingle(),
        context.supabase
          .from("provider_setup")
          .select("*")
          .eq("user_id", context.userId)
          .maybeSingle(),
      ]);
    if (providerError || existingError)
      throw new Error("We could not load your saved setup. Please try again.");
    // Explicit setup entry, never backfill existing profiles or change their ownership/status.
    if (
      !existing &&
      pp?.verification_status !== "verified" &&
      pp?.verification_status !== "pending"
    ) {
      const { error: createError } = await db.from("provider_setup").upsert(
        {
          user_id: context.userId,
          full_name: profile.full_name,
          phone: profile.phone || String(auth.user?.user_metadata["phone"] || ""),
        },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
      if (createError) throw new Error("We could not start your setup. Please try again.");
    }
    const { data: setup, error: setupError } = await context.supabase
      .from("provider_setup")
      .select("*")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (setupError) throw new Error("We could not load your saved setup.");
    return { needsApplication: false as const, setup, profile, provider: pp, email: auth.user?.email || "", userId: context.userId };
  });

export const saveMyProviderSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => providerSetupSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { saveBoundProviderSetup } = await import("./provider-setup-save.server");
    return saveBoundProviderSetup(context, data);
  });

export const submitMyProviderSetup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ submitted: boolean; missing: string[] }> => {
    const { data, error } = await context.supabase.rpc("submit_my_provider_setup");
    if (error) throw new Error("We could not submit your setup. Please try again.");
    const result = z.object({ submitted: z.boolean(), missing: z.array(z.string()) }).parse(data);
    if (result.submitted) {
      // The transaction queued the email before returning; fast path plus existing hourly retry.
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      const { processUnifiedSubmissionEmails } = await import("./provider-onboarding.server");
      await processUnifiedSubmissionEmails(db, context.userId);
    }
    return result;
  });

/**
 * A signed-in customer explicitly applies to become a Pro with the same account.
 * Only flags the account as a Pro applicant; role stays as-is (customer features kept)
 * and verification is never touched, so nothing becomes listed or bookable.
 */
export const startMyProApplication = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ started: boolean }> => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { error } = await db
      .from("profiles")
      .update({ is_provider: true, provider_since: new Date().toISOString() })
      .eq("id", context.userId)
      .eq("is_provider", false);
    if (error) throw new Error("We could not start your Pro application. Please try again.");
    return { started: true };
  });
