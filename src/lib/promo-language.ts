/**
 * Homepage promotional language rotation. Site language stays on the visitor's
 * saved preference (English by default). This module only decides the shared
 * EN/ES display language for homepage promotional copy.
 */
import type { PreferredLanguage } from "./language-preference";

export const PROMO_ROTATION_MS = 5000;
export const PROMO_FADE_MS = 400;
export const DEFAULT_PROMO_LANGUAGE: PreferredLanguage = "en";

/** Paths where language must stay stable: auth, booking, checkout, account. */
export const PROMO_STABLE_PREFIXES = [
  "/login",
  "/register",
  "/pro",
  "/reset-password",
  "/auth",
  "/book",
  "/order",
  "/checkout",
  "/provider-setup",
  "/provider-dashboard",
  "/dashboard",
  "/admin",
  "/job",
  "/tracking",
  "/bookings",
  "/profile",
] as const;

export function isHomePath(pathname: string): boolean {
  return pathname === "/" || pathname === "";
}

export function isPromoStablePath(pathname: string): boolean {
  return PROMO_STABLE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function nextPromoLanguage(current: PreferredLanguage): PreferredLanguage {
  return current === "en" ? "es" : "en";
}

/** Language shown at elapsed rotation time, starting in English. */
export function promoLanguageAt(elapsedMs: number): PreferredLanguage {
  if (elapsedMs < PROMO_ROTATION_MS) return "en";
  return Math.floor(elapsedMs / PROMO_ROTATION_MS) % 2 === 0 ? "en" : "es";
}

const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "submit",
  "reset",
  "checkbox",
  "radio",
  "file",
  "hidden",
  "range",
  "color",
  "image",
]);

export function isTextEntryElement(el: Element | null): boolean {
  if (!el) return false;
  if ((el as HTMLElement).isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = ((el as HTMLInputElement).type || "text").toLowerCase();
  return !NON_TEXT_INPUT_TYPES.has(type);
}

export function searchFieldHasText(doc: Pick<Document, "getElementById">): boolean {
  for (const id of ["home-q", "hdr-q"]) {
    const field = doc.getElementById(id) as HTMLInputElement | null;
    if (field?.value.trim()) return true;
  }
  return false;
}

export function documentHasOpenModal(doc: Pick<Document, "querySelector">): boolean {
  return Boolean(doc.querySelector('[aria-modal="true"]'));
}

export type PromoPauseInput = {
  pathname: string;
  activeElement: Element | null;
  searchHasText: boolean;
  modalOpen: boolean;
};

/** Pause auto-rotation while the visitor is typing, filling a form, or in a modal. */
export function shouldPausePromoRotation(input: PromoPauseInput): boolean {
  if (!isHomePath(input.pathname) || isPromoStablePath(input.pathname)) return true;
  if (isTextEntryElement(input.activeElement)) return true;
  if (input.searchHasText) return true;
  if (input.modalOpen) return true;
  return false;
}

export function canRotatePromoLanguage(opts: {
  stored: PreferredLanguage | null;
  pathname: string;
  paused: boolean;
}): boolean {
  if (opts.stored) return false;
  if (!isHomePath(opts.pathname) || isPromoStablePath(opts.pathname)) return false;
  if (opts.paused) return false;
  return true;
}

/**
 * Promotional display language. Manual preference always wins. Off the homepage,
 * promotional chrome follows the stable site language (English unless chosen).
 */
export function resolvePromoLanguage(opts: {
  stored: PreferredLanguage | null;
  rotatingLanguage: PreferredLanguage;
  pathname: string;
  siteLanguage: PreferredLanguage;
}): PreferredLanguage {
  if (opts.stored) return opts.stored;
  if (isHomePath(opts.pathname)) return opts.rotatingLanguage;
  return opts.siteLanguage;
}
