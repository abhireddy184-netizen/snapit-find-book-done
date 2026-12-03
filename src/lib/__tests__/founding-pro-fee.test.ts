import { describe, expect, it } from "vitest";
import { computeBookingAmounts, isFoundingProFeeWaived } from "../pricing";

const dec = Date.parse("2026-12-15T12:00:00Z");
describe("Founding Pros: 100% of first 3 jobs, 85% after", () => {
  it("waives the fee on jobs 1 to 3", () => {
    expect([0, 1, 2].map((n) => isFoundingProFeeWaived(n, dec))).toEqual([true, true, true]);
  });
  it("charges 15% from job 4", () => {
    expect(isFoundingProFeeWaived(3, dec)).toBe(false);
  });
  it("ends after Dec 31, 2026 Chicago time", () => {
    expect(isFoundingProFeeWaived(0, Date.parse("2027-01-01T05:59:00Z"))).toBe(true);
    expect(isFoundingProFeeWaived(0, Date.parse("2027-01-01T06:00:00Z"))).toBe(false);
  });
  it("pro keeps 100% when waived and 85% otherwise", () => {
    expect(computeBookingAmounts(10000, { waivePlatformFee: true }).platform_fee_cents).toBe(0);
    expect(computeBookingAmounts(10000).platform_fee_cents).toBe(1500);
  });
});
