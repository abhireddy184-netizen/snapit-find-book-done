import { describe, expect, it } from "vitest";
import { isProEligible, normalizeEmail, type ProCandidate } from "../launch-eligibility";

const pro: ProCandidate = { verified: true, acceptingBookings: true, payoutReady: true, hasHours: true, categories: ["appliances"], distanceMiles: 10, radiusMiles: 25 };

describe("Smart Launch Mode eligibility", () => {
  it("allows an approved, accepting, payout-ready pro with hours in range for the service", () => {
    expect(isProEligible(pro, "appliances")).toBe(true);
  });
  it.each([
    ["not approved", { verified: false }],
    ["not accepting", { acceptingBookings: false }],
    ["no payouts", { payoutReady: false }],
    ["no working hours", { hasHours: false }],
    ["outside radius", { distanceMiles: 30 }],
    ["unknown base ZIP", { distanceMiles: null }],
  ])("blocks a pro that is %s", (_n, patch) => {
    expect(isProEligible({ ...pro, ...patch }, "appliances")).toBe(false);
  });
  it("blocks a different service", () => {
    expect(isProEligible(pro, "plumbing")).toBe(false);
  });
  it("uses 25 miles when the pro set no radius", () => {
    expect(isProEligible({ ...pro, radiusMiles: null, distanceMiles: 24 }, "appliances")).toBe(true);
    expect(isProEligible({ ...pro, radiusMiles: null, distanceMiles: 26 }, "appliances")).toBe(false);
  });
  it("dedupes emails regardless of case and spaces", () => {
    expect(normalizeEmail("  Jane@Example.COM ")).toBe("jane@example.com");
  });
});
