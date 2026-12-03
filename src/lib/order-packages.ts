/**
 * Order packages (Small / Standard / Large) and their estimated prices.
 * Browser-safe: the order page shows these and the server recomputes the
 * same numbers when an order is placed, never trusting the browser's total.
 */
import { getService } from "./catalog";
import { computeBookingAmounts } from "./pricing";

export type PackageId = "small" | "standard" | "large";
export const PACKAGE_IDS: PackageId[] = ["small", "standard", "large"];

export type OrderPackage = { id: PackageId; name: string; sub: string; multiplier: number };

const DEFAULT_PACKAGES: OrderPackage[] = [
  { id: "small", name: "Small job", sub: "Quick fix or a single item", multiplier: 1 },
  { id: "standard", name: "Standard job", sub: "Most common scope", multiplier: 1.45 },
  { id: "large", name: "Large job", sub: "More time, parts or rooms", multiplier: 2 },
];
const CLEANING_PACKAGES: OrderPackage[] = [
  { id: "small", name: "Studio / 1 bedroom", sub: "Up to 1 bed, 1 bath", multiplier: 1 },
  { id: "standard", name: "2–3 bedrooms", sub: "Most homes", multiplier: 1.6 },
  { id: "large", name: "4+ bedrooms", sub: "Large homes", multiplier: 2.3 },
];

export function packagesFor(categorySlug: string): OrderPackage[] {
  return categorySlug === "cleaning" ? CLEANING_PACKAGES : DEFAULT_PACKAGES;
}

export function isPackageId(v: unknown): v is PackageId {
  return v === "small" || v === "standard" || v === "large";
}

/** Package price in whole dollars, from the service's starting price. */
export function packagePriceDollars(priceLow: number, multiplier: number): number {
  return Math.round(priceLow * multiplier);
}

/** Estimated amounts (cents) for one service + package, or null if unknown. */
export function orderEstimate(categorySlug: string, serviceSlug: string, pkg: PackageId) {
  const hit = getService(categorySlug, serviceSlug);
  if (!hit) return null;
  const p = packagesFor(hit.category.slug).find((x) => x.id === pkg);
  if (!p) return null;
  const amounts = computeBookingAmounts(packagePriceDollars(hit.service.priceLow, p.multiplier) * 100);
  return { hit, pkg: p, amounts };
}

export type TimeWindow = "morning" | "afternoon" | "evening";
export const TIME_WINDOWS: Array<{ id: TimeWindow; label: string; hours: string }> = [
  { id: "morning", label: "Morning", hours: "8 AM – 12 PM" },
  { id: "afternoon", label: "Afternoon", hours: "12 – 4 PM" },
  { id: "evening", label: "Evening", hours: "4 – 8 PM" },
];

/** Customers can ask for any day from tomorrow up to 30 days out. */
export const ORDER_MAX_DAYS_AHEAD = 30;

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function orderDateRange(todayIso: string) {
  return { first: addDays(todayIso, 1), last: addDays(todayIso, ORDER_MAX_DAYS_AHEAD) };
}

export function isAllowedOrderDate(dateIso: string, todayIso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return false;
  const { first, last } = orderDateRange(todayIso);
  return dateIso >= first && dateIso <= last;
}

export function orderDates(todayIso: string): string[] {
  return Array.from({ length: ORDER_MAX_DAYS_AHEAD }, (_, i) => addDays(todayIso, i + 1));
}
