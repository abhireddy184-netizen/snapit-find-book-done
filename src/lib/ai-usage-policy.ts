export const AI_BUCKET_LIMITS = { snap: 30, plan: 20, voice: 30, support: 12, verify: 20 } as const;
export type SharedAiBucket = keyof typeof AI_BUCKET_LIMITS;
export type UsageReservation = { scope: string; windowStart: string; limit: number };

/** Conservative request ceilings, not a guarantee of a dollar-denominated spend cap. */
export function aiReservations(bucket: SharedAiBucket, userId: string, ip: string, now = new Date()): UsageReservation[] {
  const short = new Date(Math.floor(now.getTime() / 600_000) * 600_000).toISOString();
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  return [
    { scope: `user:${userId}:${bucket}:short`, windowStart: short, limit: AI_BUCKET_LIMITS[bucket] },
    { scope: `ip:${ip}:${bucket}:short`, windowStart: short, limit: AI_BUCKET_LIMITS[bucket] },
    { scope: `user:${userId}:day`, windowStart: day, limit: 60 },
    { scope: `user:${userId}:month`, windowStart: month, limit: 600 },
    { scope: `ip:${ip}:day`, windowStart: day, limit: 120 },
    { scope: `ip:${ip}:month`, windowStart: month, limit: 1200 },
    { scope: "global:day", windowStart: day, limit: 1000 },
    { scope: "global:month", windowStart: month, limit: 10000 },
  ];
}