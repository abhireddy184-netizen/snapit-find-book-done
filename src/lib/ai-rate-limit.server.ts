import { getRequest } from "@tanstack/react-start/server";
import { aiReservations, type SharedAiBucket } from "./ai-usage-policy";
export type { SharedAiBucket } from "./ai-usage-policy";

export function clientIp(): string {
  const req = getRequest();
  return (
    req?.headers.get("cf-connecting-ip") ??
    // The edge supplies cf-connecting-ip. Never trust client forwarding headers in production.
    (import.meta.env.DEV ? req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() : null) ??
    "anon"
  );
}

export const AI_LIMIT_MESSAGE = "AI is temporarily unavailable or your usage limit has been reached. Please try again later.";

/**
 * Atomic reservation across user, IP and shared short/day/month ceilings.
 * Raw IPs and identifiers are never persisted. Failures always deny paid inference.
 */
export async function allowAiShared(bucket: SharedAiBucket, identity?: string): Promise<boolean> {
  if (!identity) return false;
  try {
    const secret = process.env["LOVABLE_API_KEY"] ?? process.env["CRON_SECRET"];
    if (!secret) return false;
    const { createHmac } = await import("node:crypto");
    const reservations = aiReservations(bucket, identity, clientIp()).map((r) => ({
      key: createHmac("sha256", secret).update(`ai:${r.scope}`).digest("hex"),
      windowStart: r.windowStart, limit: r.limit,
    }));
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("consume_ai_request", { _reservations: reservations });
    if (error) throw error;
    if (data !== true) console.warn("[security] ai_quota_denied", { bucket });
    return data === true;
  } catch (err) {
    console.error("[security] ai_quota_unavailable", { bucket });
    return false;
  }
}
