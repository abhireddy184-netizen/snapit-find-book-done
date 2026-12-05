import { createHmac } from "node:crypto";
import { clientIp } from "./ai-rate-limit.server";

export async function allowPublicSubmission(kind: "early-access" | "provider-interest" | "subscribe", email: string): Promise<boolean> {
  const secret = process.env["LOVABLE_API_KEY"] ?? process.env["CRON_SECRET"];
  if (!secret) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  try {
    const reservations = [
      { scope: `public:${kind}:ip:${clientIp()}`, windowStart: new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString(), limit: 5 },
      { scope: `public:${kind}:email:${email.trim().toLowerCase()}`, windowStart: new Date(Math.floor(Date.now() / 3600_000) * 3600_000).toISOString(), limit: 3 },
    ].map((r) => ({ key: createHmac("sha256", secret).update(r.scope).digest("hex"), windowStart: r.windowStart, limit: r.limit }));
    const { data, error } = await supabaseAdmin.rpc("consume_ai_request", { _reservations: reservations });
    return !error && data === true;
  } catch { return false; }
}