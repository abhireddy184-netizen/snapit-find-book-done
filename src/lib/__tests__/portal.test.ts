import { describe, expect, it } from "vitest";
import { isProAccount } from "@/lib/portal";

describe("Pro portal account routing", () => {
  it("routes an approved provider to the Pro workspace", () => {
    expect(isProAccount({ role: "provider", is_provider: true })).toBe(true);
  });

  it("routes a customer with a Pro application to the Pro workspace before approval", () => {
    expect(isProAccount({ role: "customer", is_provider: true })).toBe(true);
  });

  it("keeps an ordinary customer in the customer portal", () => {
    expect(isProAccount({ role: "customer", is_provider: false })).toBe(false);
  });

  it("does not treat a missing profile as a Pro", () => {
    expect(isProAccount(null)).toBe(false);
    expect(isProAccount(undefined)).toBe(false);
  });
});
