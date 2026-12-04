import { getRequest } from "@tanstack/react-start/server";

/**
 * Per-IP sliding-window limiter for the public (no sign-in) AI endpoints, so
 * nobody can script the scanner, planner or voice transcription and run up the
 * AI bill. Best-effort: counts are per server instance.
 */
const LIMITS = {
  snap: { max: 30, windowMs: 10 * 60 * 1000 },
  plan: { max: 20, windowMs: 10 * 60 * 1000 },
  voice: { max: 30, windowMs: 10 * 60 * 1000 },
} as const;
export type AiBucket = keyof typeof LIMITS;

const hits = new Map<string, number[]>();

export function clientIp(): string {
  const req = getRequest();
  return (
    req?.headers.get("cf-connecting-ip") ??
    req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "anon"
  );
}

export function allowAi(bucket: AiBucket, ip = clientIp(), now = Date.now()): boolean {
  const { max, windowMs } = LIMITS[bucket];
  const key = `${bucket}:${ip}`;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10000) hits.clear();
  return true;
}

export const AI_LIMIT_MESSAGE = "You're going a little fast. Please wait a few minutes and try again.";

const SHARED_LIMITS = {
  snap: { max: 30, windowMs: 10 * 60 * 1000 },
  plan: { max: 20, windowMs: 10 * 60 * 1000 },
  voice: { max: 30, windowMs: 10 * 60 * 1000 },
  support: { max: 12, windowMs: 10 * 60 * 1000 },
  verify: { max: 20, windowMs: 10 * 60 * 1000 },
} as const;
export type SharedAiBucket = keyof typeof SHARED_LIMITS;

/**
 * Durable limit shared by every server instance, stored as an HMAC of the
 * caller (signed-in user id or IP) in launch_rate_limits — never the raw IP.
 * Runs after the in-memory check; a database hiccup falls back to that check
 * so AI diagnosis keeps working.
 */
export async function allowAiShared(bucket: SharedAiBucket, identity?: string): Promise<boolean> {
  if (bucket in LIMITS && !allowAi(bucket as AiBucket)) return false;
  const { max, windowMs } = SHARED_LIMITS[bucket];
  try {
    const secret = process.env["LOVABLE_API_KEY"] ?? process.env["CRON_SECRET"];
    if (!secret) return true;
    const { createHmac } = await import("node:crypto");
    const who = identity ? `user:${identity}` : `ip:${clientIp()}`;
    const key = createHmac("sha256", secret).update(`ai:${bucket}:${who}`).digest("hex");
    const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs).toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("consume_launch_waitlist_attempt", {
      _key: key, _window_start: windowStart, _limit: max,
    });
    if (error) throw error;
    return data !== false;
  } catch (err) {
    console.error("[ai-rate-limit] shared check failed:", err instanceof Error ? err.message : err);
    return true;
  }
}
