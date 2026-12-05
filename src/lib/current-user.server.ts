import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";

/** Revalidate with the auth service: expired/revoked sessions cannot spend credits. */
export async function currentUserId(): Promise<string | null> {
  const header = getRequest().headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  if (token.length > 8192 || token.split(".").length !== 3) return null;
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  try {
    const { data, error } = await client.auth.getUser(token);
    return error ? null : data.user?.id ?? null;
  } catch { return null; }
}