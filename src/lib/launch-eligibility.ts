/** Smart Launch Mode: pure rule for whether one pro can serve a service at a ZIP. Browser-safe. */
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
