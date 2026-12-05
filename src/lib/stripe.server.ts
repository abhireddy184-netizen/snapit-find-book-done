import Stripe from "stripe";
import { SITE_URL } from "./brand";

let client: Stripe | null = null;

/** Test-mode Stripe client. Refuses to run with a live key. */
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env["STRIPE_SECRET_KEY"];
  if (!key) throw new Error("Payments are not configured yet.");
  if (!key.startsWith("sk_test_")) throw new Error("Only Stripe test mode is enabled for GetPros.");
  client = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
  return client;
}

/** Test-mode publishable key from STRIPE_PUBLISHABLE_KEY. Refuses anything but pk_test_. */
export function getPublishableKey(): string {
  const key = process.env["STRIPE_PUBLISHABLE_KEY"] ?? "";
  if (!key.startsWith("pk_test_")) throw new Error("Only a Stripe test publishable key is allowed.");
  return key;
}

export function siteOrigin(request?: Request | null): string {
  try {
    if (request) {
      const origin = new URL(request.url).origin;
      if (origin === SITE_URL || origin === "https://www.getpros.ai") return origin;
      if (import.meta.env.DEV && origin === "http://localhost:8080") return origin;
    }
  } catch {
    /* ignore */
  }
  return SITE_URL;
}
