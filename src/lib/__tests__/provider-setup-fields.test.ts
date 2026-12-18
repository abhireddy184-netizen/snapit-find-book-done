import { describe, expect, it } from "vitest";
import { SETUP_FIELD_ERRORS, serviceRadiusError, serviceZipError } from "../provider-setup-fields";

describe("Pro setup service-area field checks", () => {
  it("ZIP must be exactly 5 digits", () => {
    expect(serviceZipError("60601")).toBeNull();
    expect(serviceZipError("123")).toBe("zipFormat");
    expect(serviceZipError("")).toBe("zipFormat");
    expect(serviceZipError("6060a")).toBe("zipFormat");
  });
  it("radius must be a whole number from 1 to 200", () => {
    expect(serviceRadiusError(1)).toBeNull();
    expect(serviceRadiusError(25)).toBeNull();
    expect(serviceRadiusError(200)).toBeNull();
    expect(serviceRadiusError(-5)).toBe("radiusRange");
    expect(serviceRadiusError(0)).toBe("radiusRange");
    expect(serviceRadiusError(201)).toBe("radiusRange");
    expect(serviceRadiusError(null)).toBe("radiusRange");
    expect(serviceRadiusError(Number.NaN)).toBe("radiusRange");
    expect(serviceRadiusError(2.5)).toBe("radiusWhole");
  });
  it("every error has English and Spanish copy", () => {
    for (const copy of Object.values(SETUP_FIELD_ERRORS)) {
      expect(copy.en.trim()).not.toBe("");
      expect(copy.es.trim()).not.toBe("");
    }
  });
});
