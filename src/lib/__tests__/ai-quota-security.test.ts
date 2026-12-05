import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => new Request("http://localhost", { headers: { "cf-connecting-ip": "test-network" } }) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.rpc } }));
import { allowAiShared } from "../ai-rate-limit.server";
describe("fail-closed AI quotas", () => {
  beforeEach(() => { vi.stubEnv("LOVABLE_API_KEY", "synthetic-test-key"); mocks.rpc.mockReset(); });
  it("does not reserve or spend for a missing caller", async () => {
    expect(await allowAiShared("snap")).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("denies database failures and ambiguous results", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "Unavailable" } });
    expect(await allowAiShared("voice", "fixture")).toBe(false);
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    expect(await allowAiShared("voice", "fixture")).toBe(false);
  });
  it("sends all hashed quota reservations through one atomic server-only operation", async () => {
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    expect(await allowAiShared("snap", "fixture")).toBe(true);
    const call = mocks.rpc.mock.calls[0];
    expect(call?.[0]).toBe("consume_ai_request");
    const rows = call?.[1]?._reservations as { key: string }[];
    expect(rows).toHaveLength(8);
    expect(rows.every((row) => /^[a-f0-9]{64}$/.test(row.key))).toBe(true);
  });
});