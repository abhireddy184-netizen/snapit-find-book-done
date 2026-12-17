import { describe, expect, it, vi } from "vitest";
import { homeLogoClick, isHomePath } from "../home-logo";

describe("home logo navigation", () => {
  it("treats only the site root as home", () => {
    expect(isHomePath("/")).toBe(true);
    expect(isHomePath("")).toBe(true);
    expect(isHomePath("/services")).toBe(false);
    expect(isHomePath("/pro/register")).toBe(false);
  });

  it("scrolls smoothly to the top when already home", () => {
    const event = { preventDefault: vi.fn() };
    const scroll = vi.fn();
    expect(homeLogoClick("/", event, scroll)).toBe(true);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "smooth" });
  });

  it("jumps to the top when motion is reduced", () => {
    const scroll = vi.fn();
    homeLogoClick("/", { preventDefault() {} }, scroll, true);
    expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "auto" });
  });

  it("lets the link navigate from any other page", () => {
    const event = { preventDefault: vi.fn() };
    const scroll = vi.fn();
    expect(homeLogoClick("/services", event, scroll)).toBe(false);
    expect(homeLogoClick("/pro/register", event, scroll)).toBe(false);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(scroll).not.toHaveBeenCalled();
  });
});
