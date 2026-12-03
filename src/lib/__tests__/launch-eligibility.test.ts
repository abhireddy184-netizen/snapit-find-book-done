import { describe, expect, it } from "vitest";
import { isProEligible, launchModeAllows, normalizeEmail, resolveLaunchService, type ProCandidate } from "../launch-eligibility";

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

describe("Early Access launch policy", () => {
  it("denies new customer bookings by default in prelaunch", () => {
    expect(launchModeAllows("prelaunch", true)).toBe(false);
    expect(launchModeAllows(null, true)).toBe(false);
    expect(launchModeAllows(undefined, false)).toBe(false);
  });
  it("allows selected mode only with a matching active area", () => {
    expect(launchModeAllows("selected", false)).toBe(false);
    expect(launchModeAllows("selected", true)).toBe(true);
  });
  it("allows live mode to proceed to real-pro eligibility checks", () => {
    expect(launchModeAllows("live", false)).toBe(true);
  });
  it("derives a known service label from the catalog", () => {
    expect(resolveLaunchService("plumbing", "leak-detection", "Fake label")).toEqual({
      categorySlug: "plumbing", serviceSlug: "leak-detection", serviceLabel: "Leak Detection",
    });
  });
  it("rejects unknown categories and services", () => {
    expect(resolveLaunchService("not-real")).toBeNull();
    expect(resolveLaunchService("plumbing", "not-real")).toBeNull();
  });
  it("keeps general searches service-neutral without requiring personal details", () => {
    expect(resolveLaunchService("general", undefined, "Leaking faucet")).toEqual({
      categorySlug: "general", serviceSlug: null, serviceLabel: "Leaking faucet",
    });
  });
});
