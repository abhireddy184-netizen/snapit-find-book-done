import { canTrack, readChoice } from "./consent";

export const META_PIXEL_ID = "3029834024039946";
type Pixel = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: Pixel;
  loaded: boolean;
  version: string;
};
declare global {
  interface Window { fbq?: Pixel; _fbq?: Pixel }
}
let initialized = false;
const pages = new Set<string>();
const leads = new Set<string>();

// Do not expose account, job, payment, search or authentication URLs to Meta.
export function isPixelPage(path: string, search: string): boolean {
  return ["/", "/services", "/categories", "/pro/register"].includes(path) &&
    [...new URLSearchParams(search).keys()].every((key) => key === "lang");
}

function initialize() {
  if (initialized) { window.fbq?.("consent", "grant"); return; }
  if (!window.fbq) {
    const fbq: Pixel = Object.assign((...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, args);
      else fbq.queue.push(args);
    }, { queue: [] as unknown[][], loaded: true, version: "2.0" });
    fbq.push = fbq;
    window.fbq = fbq;
    window._fbq = fbq;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
  window.fbq("init", META_PIXEL_ID, {}, { agent: "lovable" });
  initialized = true;
}

export async function trackPageView(path: string, search: string) {
  if (!isPixelPage(path, search)) { window.fbq?.("consent", "revoke"); return; }
  if (!(await canTrack("advertising")) || readChoice("advertising") === "denied") {
    window.fbq?.("consent", "revoke"); return;
  }
  // Navigation may have changed while the regional lookup was pending.
  if (location.pathname !== path || location.search !== search) return;
  initialize();
  const key = path + search;
  if (pages.has(key)) return;
  pages.add(key);
  window.fbq?.("track", "PageView");
}

/** Only the form's successful email verification calls this, never OTP delivery. */
export async function trackProRegistration(userId: string) {
  if (leads.has(userId)) return;
  leads.add(userId); // Blocked outcomes are not replayed after later consent.
  if (!isPixelPage(location.pathname, location.search) || !(await canTrack("advertising"))) return;
  if (readChoice("advertising") === "denied" || !isPixelPage(location.pathname, location.search)) return;
  const key = `gp-pro-lead:${userId}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch { /* The in-memory guard still prevents duplicates. */ }
  initialize();
  window.fbq?.("track", "Lead", {}, { eventID: crypto.randomUUID() });
}