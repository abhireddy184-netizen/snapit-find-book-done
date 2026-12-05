import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// Disposable accounts created by lovable auth-session; never use real account sessions.
const folder = process.env["TEST_SECURITY_SESSION_DIR"];
const url = process.env["SUPABASE_URL"];
const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
type Session = { user_id: string; access_token: string };
type Actor = "customer-a" | "provider" | "admin";
const sessions = new Map<Actor, Session>();
let serviceId = "";
let jobId = "";
let quoteId = "";
async function request(actor: Actor | null, method: string, path: string, body?: unknown) {
  if (!url || !key) throw new Error("Test backend unavailable");
  const headers = new Headers({ apikey: key, "Content-Type": "application/json", Prefer: "return=representation" });
  if (path.startsWith("provider_profiles") && method !== "GET") headers.set("Prefer", "return=minimal");
  const session = actor ? sessions.get(actor) : null;
  if (session) headers.set("Authorization", `Bearer ${session.access_token}`);
  return fetch(`${url}/rest/v1/${path}`, { method, headers, ...(body == null ? {} : { body: JSON.stringify(body) }) });
}
describe.skipIf(!folder || !url || !key)("real disposable-account authorization", () => {
  beforeAll(async () => {
    if (!folder) throw new Error("Missing test sessions");
    for (const actor of ["customer-a", "provider", "admin"] as const) {
      const session = JSON.parse(readFileSync(`${folder}/${actor}-session.json`, "utf8")) as Session;
      sessions.set(actor, session);
    }
    const ids = JSON.parse(readFileSync(`${folder}/fixture-ids.json`, "utf8")) as { serviceId: string };
    serviceId = ids.serviceId;
    const customer = sessions.get("customer-a")?.user_id;
    const created = await request("customer-a", "POST", "service_requests", { customer_id: customer, category_slug: "cleaning", category_label: "Cleaning", problem_statement: "Synthetic security fixture", scope_of_work: ["Synthetic work"], safety_steps: [], urgency: "low", estimated_minutes: 60, expected_price_low: 0, expected_price_high: 0, customer_note: "", service_address: "Test location" });
    if (created.status !== 201) throw new Error(`Fixture job creation failed: ${created.status}`);
    const rows = await created.json() as { id: string }[];
    jobId = rows[0]?.id ?? "";
    const quote = await request("provider", "POST", "provider_quotes", { job_id: jobId, provider_id: sessions.get("provider")?.user_id, provider_name_snapshot: "Synthetic Pro", price: 75, earliest_availability: "Synthetic", included_work: ["Synthetic"], warranty: "None", status: "pending" });
    if (quote.status !== 201) throw new Error(`Fixture quote creation failed: ${quote.status}`);
    quoteId = ((await quote.json()) as { id: string }[])[0]?.id ?? "";
  });
  it("rejects a Pro inserting an approved profile and editing verification", async () => {
    const id = sessions.get("provider")?.user_id;
    expect((await request("provider", "POST", "provider_profiles", { user_id: id, business_name: "Synthetic", verification_status: "verified" })).status).toBe(403);
    expect((await request("provider", "PATCH", `provider_profiles?user_id=eq.${id}`, { verification_status: "verified" })).status).toBe(403);
  });
  it("rejects provider self-price approval and protected price edits", async () => {
    expect((await request("provider", "POST", "rpc/admin_review_provider_price", { _service_id: serviceId, _price_cents: 1_000 })).status).toBe(403);
    expect((await request("provider", "PATCH", `provider_services?id=eq.${serviceId}`, { approved_price_cents: 100 })).status).toBe(403);
  });
  it("preserves the admin-approved 8000 cents despite the proposed 100-cent edit", async () => {
    const response = await request("provider", "GET", `provider_services?select=price_cents,approved_price_cents&id=eq.${serviceId}`);
    expect(await response.json()).toEqual([{ price_cents: 100, approved_price_cents: 8000 }]);
  });
  it("rejects other-customer price edits without changing a row", async () => {
    const response = await request("customer-a", "PATCH", `provider_services?id=eq.${serviceId}`, { price_cents: 9999 });
    expect(await response.json()).toEqual([]);
  });
  it("prevents customer-forged completion on INSERT and UPDATE", async () => {
    const fake = await request("customer-a", "POST", "service_requests", { customer_id: sessions.get("customer-a")?.user_id, category_slug: "cleaning", category_label: "Cleaning", problem_statement: "Synthetic", scope_of_work: [], safety_steps: [], urgency: "low", estimated_minutes: 60, expected_price_low: 0, expected_price_high: 0, customer_note: "", service_address: "Test", status: "completed", verification_status: "appears_completed" });
    expect(fake.status).toBe(403);
    expect((await request("customer-a", "PATCH", `service_requests?id=eq.${jobId}`, { status: "completed", verification_status: "appears_completed" })).status).toBe(403);
  });
  it("lets only the customer accept a pending quote", async () => {
    expect((await request("provider", "PATCH", `provider_quotes?id=eq.${quoteId}`, { status: "accepted" })).status).toBe(403);
    expect((await request("customer-a", "PATCH", `provider_quotes?id=eq.${quoteId}`, { status: "accepted" })).status).toBe(200);
  });
  it("does not expose private tables to another customer or anonymous callers", async () => {
    for (const actor of ["customer-a", null] as const) {
      for (const table of ["provider_interest", "early_access", "subscribers", "provider_payout_accounts", "user_roles", "security_audit_events"]) {
        const r = await request(actor, "GET", `${table}?select=*&limit=1`);
        expect([200, 401, 403]).toContain(r.status);
        if (r.status === 200) expect(await r.json()).toEqual([]);
      }
    }
  });
  it("does not expose other users' busy intervals or staff-role membership", async () => {
    expect((await request("customer-a", "POST", "rpc/provider_busy_intervals", { _provider_id: sessions.get("provider")?.user_id, _from: "2026-12-06T00:00:00Z", _to: "2026-12-07T00:00:00Z" })).status).toBe(403);
    const r = await request("customer-a", "POST", "rpc/has_role", { _user_id: sessions.get("admin")?.user_id, _role: "admin" });
    expect(await r.json()).toBe(false);
  });
  it("keeps quota mutation server-only", async () => {
    const r = await request("customer-a", "POST", "rpc/consume_ai_request", { _reservations: [] });
    expect(r.status).toBe(403);
  });
});