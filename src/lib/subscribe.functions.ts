import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const subscribeToUpdates = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    email: z.string().trim().email().max(254),
    source: z.string().max(64).default("website_footer"),
  }).strict().parse(input))
  .handler(async ({ data }) => {
    const { allowPublicSubmission } = await import("./public-submission-limit.server");
    if (!(await allowPublicSubmission("subscribe", data.email))) throw new Error("Please wait a moment and try again.");
    const { currentUserId } = await import("./current-user.server");
    const userId = await currentUserId();
    let verifiedEmail: string | undefined;
    if (userId) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: account } = await supabaseAdmin.auth.admin.getUserById(userId);
      if (account.user?.email_confirmed_at) verifiedEmail = account.user.email;
    }
    const { subscribeEmail } = await import("./subscribe.server");
    return subscribeEmail(data.email, data.source, verifiedEmail);
  });

export const unsubscribeFromUpdates = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ token: z.string().uuid() }).strict().parse(input))
  .handler(async ({ data }) => {
    const { unsubscribeByToken } = await import("./subscribe.server");
    return { result: await unsubscribeByToken(data.token) };
  });
