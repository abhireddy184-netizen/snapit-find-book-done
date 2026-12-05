import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const requireCurrentUser = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    const { currentUserId } = await import("./current-user.server");
    const userId = await currentUserId();
    if (!userId || userId !== context.userId) throw new Error("Sign in to use AI analysis.");
    return next();
  });