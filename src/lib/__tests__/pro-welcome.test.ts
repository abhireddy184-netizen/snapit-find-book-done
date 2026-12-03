import { describe, expect, it } from "vitest";
import { PRO_WELCOME_DISMISSAL_MS, shouldShowProWelcome } from "../pro-welcome";

const NOW = Date.parse("2026-12-03T18:50:00Z");
const guest = { pathname: "/", isProvider: false, now: NOW, dismissedAt: null };

describe("Pro welcome eligibility", () => {
  it("allows a guest's first public homepage visit", () => {
    expect(shouldShowProWelcome(guest)).toBe(true);
  });

  it("never shows to an authenticated provider", () => {
    expect(shouldShowProWelcome({ ...guest, isProvider: true })).toBe(false);
  });

  it.each(["/register", "/admin", "/admin/providers", "/checkout", "/order", "/book"])("never shows on %s", (pathname) => {
    expect(shouldShowProWelcome({ ...guest, pathname })).toBe(false);
  });

  it("suppresses dismissal for 24 hours and allows the next visit afterward", () => {
    const dismissedAt = NOW - PRO_WELCOME_DISMISSAL_MS + 1;
    expect(shouldShowProWelcome({ ...guest, dismissedAt })).toBe(false);
    expect(shouldShowProWelcome({ ...guest, dismissedAt: NOW - PRO_WELCOME_DISMISSAL_MS })).toBe(true);
  });

  it("fails open to eligibility when a stored dismissal is invalid", () => {
    expect(shouldShowProWelcome({ ...guest, dismissedAt: Number.NaN })).toBe(true);
  });
});
