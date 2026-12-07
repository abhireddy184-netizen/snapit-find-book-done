import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";
import { PRO_WELCOME_DELAY_MS, PRO_WELCOME_STORAGE_KEY, shouldShowProWelcome } from "@/lib/pro-welcome";
import christmasAsset from "@/assets/promo/christmas-pro-popup.webp.asset.json";

/** Owner-approved Christmas artwork, 970×1489; hotspots are placed over the baked-in X and CTA. */
const ART_W = 970;
const ART_H = 1489;

function seenThisSession(): boolean {
  try { return window.sessionStorage.getItem(PRO_WELCOME_STORAGE_KEY) !== null; } catch { return false; }
}
function markSeen() {
  try { window.sessionStorage.setItem(PRO_WELCOME_STORAGE_KEY, String(Date.now())); } catch { /* private mode */ }
}

/** Homepage-only Pro invitation (Christmas artwork), once per browsing session. */
export function ProWelcomeModal() {
  const { user, profile, loading } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (loading || (user && !profile)) { setOpen(false); return; }
    const eligible = shouldShowProWelcome({
      pathname: window.location.pathname,
      isProvider: Boolean(user && isProAccount(profile)),
      now: Date.now(),
      dismissedAt: null,
    });
    if (!eligible || seenThisSession()) { setOpen(false); return; }
    const timer = window.setTimeout(() => {
      // Never stack over a waitlist, location, navigation, or other dialog.
      if (!document.querySelector('[aria-modal="true"]')) { markSeen(); setOpen(true); }
    }, PRO_WELCOME_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [loading, user, profile]);

  const dismiss = () => { markSeen(); setOpen(false); };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) dismiss(); }}>
      <DialogContent
        aria-describedby="pro-welcome-description"
        className="block w-auto max-w-none gap-0 overflow-visible border-0 bg-transparent p-0 shadow-none motion-reduce:!animate-none [&>button:last-child]:hidden"
        style={{ width: `min(calc(100vw - 1.5rem), calc((100dvh - 2rem) * ${ART_W / ART_H}), 520px)` }}
      >
        <DialogTitle className="sr-only">Join GetPros.ai as a Pro</DialogTitle>
        <DialogDescription id="pro-welcome-description" className="sr-only">
          Your skills, your season to shine. Keep 100% of your first 3 jobs through December 31, 2026, then keep 85%. No lead fees.
        </DialogDescription>
        <div className="relative overflow-hidden rounded-[4.2%/2.7%]" style={{ aspectRatio: `${ART_W} / ${ART_H}` }}>
          <img src={christmasAsset.url} alt="" width={ART_W} height={ART_H} decoding="async" className="block h-full w-full select-none" draggable={false} />
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close"
            className="absolute rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ left: "91.3%", top: "0%", width: "8%", height: `${(8 * ART_W) / ART_H}%` }}
          >
            <X className="sr-only" aria-hidden />
          </button>
          <Link
            to="/pro/register"
            search={{ lang: "en" }}
            onClick={dismiss}
            data-analytics-id="provider_signup_cta"
            data-analytics-location="home_christmas_popup"
            aria-label="Join as a Pro"
            className="absolute rounded-full focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ left: "18%", top: "85.4%", width: "63.8%", height: "8.6%" }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
