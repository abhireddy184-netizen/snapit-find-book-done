import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Wordmark } from "./Logo";
import { useAuth } from "@/lib/auth";
import { setPreferredLanguage } from "@/lib/language-preference";
import {
  PRO_WELCOME_DELAY_MS,
  PRO_WELCOME_STORAGE_KEY,
  shouldShowProWelcome,
} from "@/lib/pro-welcome";
import handymanAsset from "@/assets/scenes/handyman.webp.asset.json";
import cleaningAsset from "@/assets/scenes/cleaning.webp.asset.json";
import plumbingAsset from "@/assets/uploaded-services/plumbing-service.webp.asset.json";
import electricalAsset from "@/assets/uploaded-services/electrical-service.webp.asset.json";

const PROFESSIONALS = [
  { src: handymanAsset.url, alt: "Handyman installing a door", position: "70% 45%" },
  { src: cleaningAsset.url, alt: "Professional cleaner at work", position: "50% 35%" },
  { src: plumbingAsset.url, alt: "Plumber repairing a sink", position: "55% 40%" },
  { src: electricalAsset.url, alt: "Electrician installing a ceiling light", position: "50% 30%" },
];

function storedDismissal(): number | null {
  try {
    const value = window.localStorage.getItem(PRO_WELCOME_STORAGE_KEY);
    return value === null ? null : Number(value);
  } catch {
    return null;
  }
}

/** A homepage-only Pro invitation, separate from the customer Early Access waitlist. */
export function ProWelcomeModal() {
  const { user, profile, loading } = useAuth();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Never open while a signed-in account's role is still unresolved.
    if (loading || (user && !profile)) {
      setOpen(false);
      return;
    }
    const eligible = shouldShowProWelcome({
      pathname: window.location.pathname,
      isProvider: Boolean(user && profile?.role === "provider"),
      now: Date.now(),
      dismissedAt: storedDismissal(),
    });
    if (!eligible) {
      setOpen(false);
      return;
    }
    const timer = window.setTimeout(() => {
      // Do not stack the invitation over a waitlist, location, navigation, or other dialog.
      if (!document.querySelector('[aria-modal="true"]')) setOpen(true);
    }, PRO_WELCOME_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [loading, user, profile]);

  const dismiss = () => {
    try {
      window.localStorage.setItem(PRO_WELCOME_STORAGE_KEY, String(Date.now()));
    } catch {
      // Storage can be unavailable in private browsing; dismissal still works for this view.
    }
    setOpen(false);
  };

  const exploreServices = () => {
    dismiss();
    window.setTimeout(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("services")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }, 0);
  };

  const register = (language: "en" | "es") => {
    setPreferredLanguage(language);
    dismiss();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) dismiss(); }}>
      <DialogContent
        aria-describedby="pro-welcome-description"
        className="block max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-2xl gap-0 overflow-y-auto rounded-[26px] border-border bg-card p-0 motion-reduce:!animate-none sm:w-[calc(100vw-3rem)] [&>button:last-child]:z-10 [&>button:last-child]:grid [&>button:last-child]:h-9 [&>button:last-child]:w-9 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-card/90 [&>button:last-child]:text-foreground [&>button:last-child]:opacity-100"
      >
        <div className="relative grid h-[160px] grid-cols-4 gap-px overflow-hidden bg-secondary/20 sm:h-[180px] md:h-[200px]" aria-label="Skilled GetPros professionals">
          {PROFESSIONALS.map((photo) => (
            <img key={photo.src} src={photo.src} alt={photo.alt} loading="eager" decoding="async" className="h-full w-full min-w-0 object-cover" style={{ objectPosition: photo.position }} />
          ))}
          <div className="pointer-events-none absolute inset-0 bg-primary/10" aria-hidden />
        </div>

        <div className="p-5 sm:p-7">
          <div className="pr-8"><Wordmark size={25} /></div>
          <div className="mt-4" lang="en">
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-secondary-strong sm:text-xs">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden /> Now onboarding pros nationwide
            </p>
            <DialogTitle className="mt-2 text-[clamp(1.8rem,5vw,2.5rem)] font-extrabold leading-[1.05] tracking-[-0.035em] text-foreground">
              Your Talent Deserves More.
            </DialogTitle>
            <DialogDescription id="pro-welcome-description" className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Build your business around your skills, schedule, and service area with GetPros.ai.
            </DialogDescription>
            <div className="mt-4 rounded-[16px] border border-secondary/20 bg-secondary/10 px-4 py-3">
              <p className="flex items-start gap-2 text-sm font-extrabold text-secondary-strong">
                <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>Keep <span className="text-secondary-strong">100%</span> of your first 3 jobs · No lead fees</span>
              </p>
              <p className="mt-1 pl-6 text-[11.5px] leading-relaxed text-muted-foreground">then 85%, valid through Dec 31, 2026</p>
            </div>
            <Link
              to="/register"
              search={{ redirect: undefined, role: "provider", lang: "en" }}
              onClick={() => register("en")}
              data-analytics-id="provider_signup_cta"
              data-analytics-location="home_welcome_modal"
              className="gp-btn gp-btn-cta mt-4 min-h-12 w-full"
            >
              Join as a Pro <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>

          <div lang="es" className="mt-5 border-t border-border pt-4">
            <p className="text-base font-extrabold text-secondary-strong">¿Hablas español?</p>
            <div className="mt-3 rounded-[16px] border border-secondary/20 bg-secondary/10 px-4 py-3">
              <p className="text-sm font-extrabold leading-snug text-secondary-strong">
                Conserva el 100% de tus primeros 3 trabajos · Sin cargos por contactos
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">después 85%, válido hasta el 31 de dic. de 2026</p>
            </div>
            <Link
              to="/register"
              search={{ redirect: undefined, role: "provider", lang: "es" }}
              onClick={() => register("es")}
              data-analytics-id="provider_signup_cta"
              data-analytics-location="home_welcome_modal_spanish"
              className="gp-btn mt-3 min-h-12 w-full border border-secondary bg-transparent text-secondary-strong hover:bg-secondary/10"
            >
              Regístrate como profesional <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>

          <button type="button" onClick={exploreServices} className="gp-btn gp-btn-secondary mt-3 min-h-11 w-full text-sm">
            Explore Services / Explorar servicios
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
