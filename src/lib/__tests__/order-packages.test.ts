import { describe, expect, it } from "vitest";
import { isAllowedOrderDate, orderEstimate, packagesFor } from "../order-packages";
import { catalog } from "../catalog";

describe("order packages", () => {
  it("offers exactly three sizes: small, standard and large", () => {
    expect(packagesFor("plumbing").map((p) => p.id)).toEqual(["small", "standard", "large"]);
    expect(packagesFor("cleaning").map((p) => p.id)).toEqual(["small", "standard", "large"]);
  });

  it("prices each size from the service's starting price and adds the 5% service fee", () => {
    const cat = catalog.find((c) => c.slug !== "cleaning")!;
    const sv = cat.services[0]!;
    const small = orderEstimate(cat.slug, sv.slug, "small")!;
    const large = orderEstimate(cat.slug, sv.slug, "large")!;
    expect(small.amounts.subtotal_cents).toBe(Math.round(sv.priceLow) * 100);
    expect(large.amounts.subtotal_cents).toBe(Math.round(sv.priceLow * 2) * 100);
    expect(small.amounts.total_cents).toBe(small.amounts.subtotal_cents + Math.round(small.amounts.subtotal_cents * 0.05));
  });

  it("refuses unknown services", () => {
    expect(orderEstimate("plumbing", "no-such-service", "small")).toBeNull();
  });

  it("allows dates from tomorrow up to 30 days ahead only", () => {
    expect(isAllowedOrderDate("2026-12-03", "2026-12-03")).toBe(false);
    expect(isAllowedOrderDate("2026-12-04", "2026-12-03")).toBe(true);
    expect(isAllowedOrderDate("2027-01-02", "2026-12-03")).toBe(true);
    expect(isAllowedOrderDate("2027-01-03", "2026-12-03")).toBe(false);
  });
});
