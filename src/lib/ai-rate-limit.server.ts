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
