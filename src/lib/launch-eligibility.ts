import { getCategoryBySlug, getService } from "./catalog";

/** Early Access Launch Mode: pure rules shared by UI tests and server checks. */
export const DEFAULT_SERVICE_RADIUS_MILES = 25;

export type ProCandidate = {
  verified: boolean;
  acceptingBookings: boolean;
  payoutReady: boolean;
  hasHours: boolean;
  categories: string[];
  /** Distance in miles from the pro's base ZIP to the customer's ZIP, or null when unknown. */
  distanceMiles: number | null;
  radiusMiles: number | null;
};

export function isProEligible(p: ProCandidate, categorySlug: string): boolean {
  if (!p.verified || !p.acceptingBookings || !p.payoutReady || !p.hasHours) return false;
  if (!p.categories.includes(categorySlug)) return false;
  if (p.distanceMiles == null) return false;
  return p.distanceMiles <= (p.radiusMiles && p.radiusMiles > 0 ? p.radiusMiles : DEFAULT_SERVICE_RADIUS_MILES);
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export type LaunchMode = "prelaunch" | "selected" | "live";

export function isLaunchMode(value: unknown): value is LaunchMode {
  return value === "prelaunch" || value === "selected" || value === "live";
}

/** Missing settings and every unknown mode fail closed. */
export function launchModeAllows(mode: LaunchMode | null | undefined, matchingActiveArea: boolean): boolean {
  if (mode === "live") return true;
  if (mode === "selected") return matchingActiveArea;
  return false;
}

export type LaunchService = {
  categorySlug: string;
  serviceSlug: string | null;
  serviceLabel: string;
};

/** Never trust a browser-supplied catalog label; general search text is the one exception. */
export function resolveLaunchService(categorySlug: string, serviceSlug?: string, requestedLabel?: string): LaunchService | null {
  if (categorySlug === "general" && !serviceSlug) {
    return {
      categorySlug,
      serviceSlug: null,
      serviceLabel: requestedLabel?.trim().slice(0, 160) || "GetPros services",
    };
  }
  const category = getCategoryBySlug(categorySlug);
  if (!category) return null;
  if (serviceSlug) {
    const hit = getService(categorySlug, serviceSlug);
    if (!hit) return null;
    return { categorySlug, serviceSlug: hit.service.slug, serviceLabel: hit.service.name };
  }
  return { categorySlug, serviceSlug: null, serviceLabel: category.name };
}
