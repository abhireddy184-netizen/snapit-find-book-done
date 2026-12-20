import { afterEach, describe, expect, it } from "vitest";
import {
  LANGUAGE_PREFERENCE_KEY,
  readPreferredLanguage,
  readStoredLanguagePreference,
  setPreferredLanguage,
} from "../language-preference";
import { HERO_CTA_COPY, HERO_OFFER_COPY, HERO_SLIDE_COPY, PROMO_UI_COPY } from "../home-hero-copy";
import {
  DEFAULT_PROMO_LANGUAGE,
  PROMO_FADE_MS,
  PROMO_ROTATION_MS,
  canRotatePromoLanguage,
  isHomePath,
  isPromoStablePath,
  isTextEntryElement,
  nextPromoLanguage,
  promoLanguageAt,
  resolvePromoLanguage,
  searchFieldHasText,
  shouldPausePromoRotation,
} from "../promo-language";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => (key in data ? data[key]! : null),
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
    removeItem: (key: string) => {
      delete data[key];
    },
  };
}

function installWindow(storage = memoryStorage()) {
  const listeners = new Map<string, Set<EventListener>>();
  const fakeWindow = {
    localStorage: storage,
    dispatchEvent: (event: Event) => {
      listeners.get(event.type)?.forEach((listener) => listener(event));
      return true;
    },
    addEventListener: (type: string, listener: EventListener) => {
      const set = listeners.get(type) ?? new Set();
      set.add(listener);
      listeners.set(type, set);
    },
  };
  Object.defineProperty(globalThis, "window", { value: fakeWindow, configurable: true });
  Object.defineProperty(globalThis, "CustomEvent", {
    value: class CustomEvent<T> extends Event {
      detail: T;
      constructor(type: string, init?: { detail: T }) {
        super(type);
        this.detail = init?.detail as T;
      }
    },
    configurable: true,
  });
  return storage;
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("promotional homepage language rotation", () => {
  it("defaults to English on first load", () => {
    installWindow();
    expect(DEFAULT_PROMO_LANGUAGE).toBe("en");
    expect(promoLanguageAt(0)).toBe("en");
    expect(readStoredLanguagePreference()).toBeNull();
    expect(readPreferredLanguage()).toBe("en");
  });

  it("alternates English and Spanish every 5 seconds", () => {
    expect(PROMO_ROTATION_MS).toBe(5000);
    expect(promoLanguageAt(0)).toBe("en");
    expect(promoLanguageAt(4999)).toBe("en");
    expect(promoLanguageAt(5000)).toBe("es");
    expect(promoLanguageAt(9999)).toBe("es");
    expect(promoLanguageAt(10000)).toBe("en");
    expect(promoLanguageAt(15000)).toBe("es");
    expect(nextPromoLanguage("en")).toBe("es");
    expect(nextPromoLanguage("es")).toBe("en");
  });

  it("uses a 300–500ms fade for language swaps", () => {
    expect(PROMO_FADE_MS).toBeGreaterThanOrEqual(300);
    expect(PROMO_FADE_MS).toBeLessThanOrEqual(500);
  });

  it("keeps header CTA, hero CTA, search placeholder, and carousel copy in the same language", () => {
    for (const language of ["en", "es"] as const) {
      const header = PROMO_UI_COPY.joinPro[language];
      const hero = HERO_CTA_COPY.joinPro[language];
      const search = PROMO_UI_COPY.searchPlaceholder[language];
      const founding = HERO_SLIDE_COPY.find((slide) => slide.id === "founding-pros")!;
      expect(header).toBe(hero);
      expect(header.length).toBeGreaterThan(0);
      expect(search.length).toBeGreaterThan(0);
      expect(founding.eyebrow[language].length).toBeGreaterThan(0);
      expect(founding.title[language].length).toBeGreaterThan(0);
      expect(founding.body[language].length).toBeGreaterThan(0);
    }
    expect(PROMO_UI_COPY.joinPro.en).toBe("Join as a Pro");
    expect(PROMO_UI_COPY.joinPro.es).toBe("Únete como Pro");
    expect(PROMO_UI_COPY.searchPlaceholder.en).toBe("Search for a service");
    expect(PROMO_UI_COPY.searchPlaceholder.es).toBe("Buscar un servicio");
  });

  it("has Spanish copy for every promotional carousel string", () => {
    expect(HERO_SLIDE_COPY).toHaveLength(7);
    for (const slide of HERO_SLIDE_COPY) {
      for (const key of ["eyebrow", "title", "accent", "body"] as const) {
        expect(slide[key].en.length).toBeGreaterThan(0);
        expect(slide[key].es.length).toBeGreaterThan(0);
        expect(slide[key].es).not.toBe(slide[key].en);
      }
    }
    expect(HERO_OFFER_COPY.note.es).not.toBe(HERO_OFFER_COPY.note.en);
    for (const copy of Object.values(HERO_CTA_COPY)) {
      expect(copy.es).not.toBe(copy.en);
    }
  });

  it("pauses while a search or form field is focused or the search box has text", () => {
    const input = { tagName: "INPUT", type: "search" } as unknown as Element;
    expect(isTextEntryElement(input)).toBe(true);
    expect(
      shouldPausePromoRotation({
        pathname: "/",
        activeElement: input,
        searchHasText: false,
        modalOpen: false,
      }),
    ).toBe(true);
    expect(
      shouldPausePromoRotation({
        pathname: "/",
        activeElement: null,
        searchHasText: true,
        modalOpen: false,
      }),
    ).toBe(true);
    expect(
      shouldPausePromoRotation({
        pathname: "/",
        activeElement: null,
        searchHasText: false,
        modalOpen: true,
      }),
    ).toBe(true);
    expect(
      shouldPausePromoRotation({
        pathname: "/",
        activeElement: null,
        searchHasText: false,
        modalOpen: false,
      }),
    ).toBe(false);
    expect(
      searchFieldHasText({
        getElementById: (id: string) => (id === "home-q" ? ({ value: "plumber" } as HTMLInputElement) : null),
      }),
    ).toBe(true);
  });

  it("stops rotation after a manual language choice and remembers it", () => {
    const storage = installWindow();
    expect(readStoredLanguagePreference()).toBeNull();
    expect(canRotatePromoLanguage({ stored: null, pathname: "/", paused: false })).toBe(true);

    setPreferredLanguage("es");
    expect(storage.getItem(LANGUAGE_PREFERENCE_KEY)).toBe("es");
    expect(readStoredLanguagePreference()).toBe("es");
    expect(readPreferredLanguage()).toBe("es");
    expect(canRotatePromoLanguage({ stored: "es", pathname: "/", paused: false })).toBe(false);
    expect(
      resolvePromoLanguage({
        stored: "es",
        rotatingLanguage: "en",
        pathname: "/",
        siteLanguage: "es",
      }),
    ).toBe("es");

    setPreferredLanguage("en");
    expect(readStoredLanguagePreference()).toBe("en");
    expect(canRotatePromoLanguage({ stored: "en", pathname: "/", paused: false })).toBe(false);
  });

  it("keeps navigation and transactional pages on the stable site language", () => {
    expect(isHomePath("/")).toBe(true);
    expect(isPromoStablePath("/login")).toBe(true);
    expect(isPromoStablePath("/pro/register")).toBe(true);
    expect(isPromoStablePath("/book")).toBe(true);
    expect(isPromoStablePath("/order")).toBe(true);
    expect(isPromoStablePath("/checkout")).toBe(true);
    expect(canRotatePromoLanguage({ stored: null, pathname: "/services", paused: false })).toBe(false);
    expect(canRotatePromoLanguage({ stored: null, pathname: "/login", paused: false })).toBe(false);
    expect(
      resolvePromoLanguage({
        stored: null,
        rotatingLanguage: "es",
        pathname: "/services",
        siteLanguage: "en",
      }),
    ).toBe("en");
    expect(
      resolvePromoLanguage({
        stored: null,
        rotatingLanguage: "es",
        pathname: "/",
        siteLanguage: "en",
      }),
    ).toBe("es");
    expect(
      shouldPausePromoRotation({
        pathname: "/pro/register",
        activeElement: null,
        searchHasText: false,
        modalOpen: false,
      }),
    ).toBe(true);
  });
});
