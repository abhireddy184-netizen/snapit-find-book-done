import { describe, expect, it } from "vitest";
import { resolveBookingCategory } from "@/lib/booking-category";

describe("booking category resolution", () => {
  it("uses the selected pro's category when a direct booking link has no category", () => {
    expect(resolveBookingCategory("Appliance Service")?.slug).toBe("appliances");
    expect(resolveBookingCategory("appliance-repair")?.slug).toBe("appliances");
  });

  it("preserves an explicit valid category", () => {
    expect(resolveBookingCategory("Appliance Service", "plumbing")?.slug).toBe("plumbing");
  });

  it("returns null when neither the link nor the pro identifies a category", () => {
    expect(resolveBookingCategory(null)).toBeNull();
    expect(resolveBookingCategory("Unmapped service")).toBeNull();
  });
});
