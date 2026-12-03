/** Marketplace money rules. Used on the server to compute every charged amount. */
export const PLATFORM_FEE_PERCENT = 15; // taken from the pro's share
export const CUSTOMER_SERVICE_FEE_PERCENT = 5; // added to the customer's total
export const LATE_CANCEL_FEE_CENTS = 2500;

/** Founding Pros: the pro keeps 100% of their first 3 jobs booked through Dec 31, 2026 (America/Chicago). */
export const FOUNDING_PRO_FREE_JOBS = 3;
export const FOUNDING_PRO_OFFER_ENDS_AT = Date.parse("2027-01-01T06:00:00Z"); // Jan 1 2027 00:00 Chicago

/** True when this booking's platform fee is waived. priorJobs = the pro's earlier paid or completed jobs. */
export function isFoundingProFeeWaived(priorJobs: number, bookedAt: number = Date.now()) {
  return bookedAt < FOUNDING_PRO_OFFER_ENDS_AT && priorJobs < FOUNDING_PRO_FREE_JOBS;
}

export function computeBookingAmounts(subtotalCents: number, opts: { waivePlatformFee?: boolean } = {}) {
  const subtotal = Math.round(subtotalCents);
  const serviceFee = Math.round((subtotal * CUSTOMER_SERVICE_FEE_PERCENT) / 100);
  const platformFee = opts.waivePlatformFee ? 0 : Math.round((subtotal * PLATFORM_FEE_PERCENT) / 100);
  return {
    subtotal_cents: subtotal,
    service_fee_cents: serviceFee,
    platform_fee_cents: platformFee,
    total_cents: subtotal + serviceFee,
    application_fee_cents: platformFee + serviceFee,
  };
}

export function formatCents(cents: number | null | undefined) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format((cents ?? 0) / 100);
}
