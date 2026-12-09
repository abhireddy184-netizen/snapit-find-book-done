import { afterEach, describe, expect, it, vi } from "vitest";
import { isPixelPage, META_PIXEL_ID } from "../meta-pixel";

describe("requested Meta measurement scope", () => {
  it("uses only the supplied pixel", () => expect(META_PIXEL_ID).toBe("3029834024039946"));
  it("allows the public signup page with language selection", () => expect(isPixelPage("/pro/register", "?lang=es")).toBe(true));
  it("does not expose auth tokens in page URLs", () => expect(isPixelPage("/pro/register", "?token=private")).toBe(false));
  it("does not expose admin or payment pages", () => {
    expect(isPixelPage("/admin/providers", "")).toBe(false);
    expect(isPixelPage("/order", "")).toBe(false);
  });
});

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

async function browser(choice: "granted" | "denied" | null, country = "US", gpc = false) {
  vi.resetModules();
  const storage = new Map<string, string>();
  if (choice) storage.set("cookie_consent_advertising", JSON.stringify({ choice, at: Date.now() }));
  const store = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) };
  const send = vi.fn();
  vi.stubGlobal("window", { fbq: Object.assign(send, { queue: [], loaded: true, version: "2.0" }) });
  vi.stubGlobal("document", { createElement: () => ({}), head: { appendChild: vi.fn() } });
  vi.stubGlobal("localStorage", store);
  vi.stubGlobal("sessionStorage", { getItem: () => null, setItem: vi.fn() });
  vi.stubGlobal("navigator", { globalPrivacyControl: gpc });
  vi.stubGlobal("location", { hostname: "getpros.ai", pathname: "/pro/register", search: "" });
  vi.stubGlobal("fetch", vi.fn(async () => new Response(`h=getpros.ai\nloc=${country}\n`)));
  return { send, pixel: await import("../meta-pixel") };
}

describe("consent and successful registration", () => {
  it("sends Lead exactly once for a verified Pro even with duplicate callbacks", async () => {
    const { send, pixel } = await browser("granted");
    await Promise.all([pixel.trackProRegistration("test-pro"), pixel.trackProRegistration("test-pro")]);
    expect(send.mock.calls.filter((args) => args[0] === "track" && args[1] === "Lead")).toHaveLength(1);
    expect(send).toHaveBeenCalledWith("init", "3029834024039946", {}, { agent: "lovable" });
  });
  it("does not send a registration after advertising refusal", async () => {
    const { send, pixel } = await browser("denied");
    await pixel.trackProRegistration("test-pro");
    expect(send).not.toHaveBeenCalled();
  });
  it("does not send before an answer in a consent region", async () => {
    const { send, pixel } = await browser(null, "GB");
    await pixel.trackProRegistration("test-pro");
    expect(send).not.toHaveBeenCalled();
  });
  it("GPC overrides stored advertising acceptance", async () => {
    const { send, pixel } = await browser("granted", "US", true);
    await pixel.trackProRegistration("test-pro");
    expect(send).not.toHaveBeenCalled();
  });
});