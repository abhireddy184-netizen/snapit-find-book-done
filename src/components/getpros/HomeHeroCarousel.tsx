import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { GpaMark } from "./GpaMark";
import { LaunchModal } from "./LaunchModal";
import { catalog } from "@/lib/catalog";
import { usePreferredLanguage } from "@/lib/language-preference";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";

import cleaningAsset from "@/assets/scenes/hero-cleaning-hd.webp.asset.json";
import plumbingAsset from "@/assets/scenes/hero-plumbing-hd.webp.asset.json";
import electricalAsset from "@/assets/scenes/hero-electrical-hd.webp.asset.json";
import beautyAsset from "@/assets/scenes/hero-hair-hd.webp.asset.json";
import autoAsset from "@/assets/scenes/hero-auto-detailing-hd.webp.asset.json";
import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";
import teamSlide1Asset from "@/assets/founding-pros-team-slide1.jpg.asset.json";

type Cta = { label: string; to: string; params?: Record<string, string>; search?: Record<string, unknown>; kind: "cta" | "glass" | "accent"; icon?: "cam" | "arrow" };
type Slide = { img: string; alt: string; eyebrow: string; title: string; accent: string; body: string; focus: string; mobileFocusCls?: string; ctas: Cta[]; offer?: boolean };

const PRO_CTA: Cta = { label: "Join as a Pro", to: "/pro/register", kind: "cta", icon: "arrow" };
const SLIDES: Slide[] = [
  { img: teamSlide1Asset.url, alt: "A team of skilled GetPros professionals", focus: "50% 35%", eyebrow: "Now welcoming pros across America", title: "Your Skills. Your Business.", accent: "Your Future.",
    body: "Set your services, hours and service area.", offer: true,
    ctas: [{ ...PRO_CTA, kind: "accent" }, { label: "Explore services", to: "/services", kind: "glass" }] },
  { img: cleaningAsset.url, alt: "A cleaner tidying a bright home", focus: "60% 40%", eyebrow: "Cleaning · Early access", title: "A spotless home,", accent: "starting with the right Pro",
    body: "Explore standard, deep and move-out cleaning services. Customer booking is not open yet.",
    ctas: [PRO_CTA, { label: "Explore cleaning", to: "/services/$category", params: { category: "cleaning" }, kind: "glass" }] },
  { img: plumbingAsset.url, alt: "A plumber repairing pipes under a sink", focus: "55% 45%", eyebrow: "Plumbing · Early access", title: "Leaks and clogs,", accent: "understood by GP",
    body: "Try the photo demo for drains, faucets, water heaters and hidden leaks. No booking or payment is collected.",
    ctas: [PRO_CTA, { label: "Try the GP demo", to: "/snap", kind: "glass", icon: "cam" }] },
  { img: electricalAsset.url, alt: "An electrician installing a light fixture", focus: "60% 40%", eyebrow: "Electrical & HVAC · Early access", title: "Power and comfort,", accent: "built with skilled Pros",
    body: "Explore outlets, lighting, panels, AC repair and tune-ups while we welcome qualified technicians.",
    ctas: [PRO_CTA, { label: "Explore services", to: "/services", kind: "glass" }] },
  { img: beautyAsset.url, alt: "A stylist blow-drying a client's hair at home", focus: "40% 35%", mobileFocusCls: "[object-position:30%_35%] md:[object-position:var(--hero-focus)]", eyebrow: "Beauty at home · Early access", title: "Salon services,", accent: "coming area by area",
    body: "Browse haircuts, color, nails, makeup and massage services. Join the Pro network or explore the GP demo.",
    ctas: [PRO_CTA, { label: "Explore beauty", to: "/services/$category", params: { category: "beauty-at-home" }, kind: "glass" }] },
  { img: autoAsset.url, alt: "A detailer polishing a car in a driveway", focus: "55% 45%", eyebrow: "Auto & mobile · Early access", title: "Car care that", accent: "starts with local Pros",
    body: "Explore detailing, oil changes, batteries and tires. Customer booking becomes available only after local activation.",
    ctas: [PRO_CTA, { label: "Explore auto", to: "/services/$category", params: { category: "auto-mobile" }, kind: "glass" }] },
  { img: teamAsset.url, alt: "A team of GetPros professionals", focus: "50% 35%", eyebrow: "Founding Pros offer", title: "Keep 100% of your", accent: "first 3 jobs",
    body: "Then keep 85%. No lead fees, free sign-up. Ends December 31, 2026.",
    ctas: [{ ...PRO_CTA, kind: "accent" }, { label: "Pro sign-up details", to: "/pro/register", kind: "glass" }] },
];

const HERO_COPY = {
  en: {
    eyebrow: "Now welcoming pros across America",
    titleLines: ["Your Skills.", "Your Business."],
    accent: "Your Future.",
    body: "Set your services, hours and service area.",
    customer: "I need a service",
    soon: "→ coming soon",
    service: "Plumbing",
  },
  es: {
    eyebrow: "Ahora aceptamos profesionales en EE. UU.",
    titleLines: ["Tus habilidades.", "Tu negocio."],
    accent: "Tu futuro.",
    body: "Define tus servicios, horarios y área de servicio.",
    customer: "Necesito un servicio",
    soon: "→ próximamente",
    service: "Plomería",
  },
} as const;

const ctaCls: Record<Cta["kind"], string> = {
  cta: "text-white shadow-elevated",
  glass: "border border-white/40 bg-white/15 text-white backdrop-blur-md hover:bg-white/25",
  accent: "gp-cta-prism",
};

function OfferHighlight({ language }: { language: "en" | "es" }) {
  return (
    <div
      className="max-w-md rounded-[12px] px-3 py-2 backdrop-blur-sm"
      style={{ background: "rgba(111,242,234,.12)", border: "1px solid rgba(111,242,234,.22)" }}
    >
      <p className="text-[12.5px] font-bold leading-snug text-white md:text-[13.5px]">
        {language === "en" ? (
          <>Keep <span style={{ color: "#6ff2ea" }}>100%</span> of your first 3 jobs · No lead fees</>
        ) : (
          <>Conserva el <span style={{ color: "#6ff2ea" }}>100%</span> de tus primeros 3 trabajos · Sin cargos por contactos</>
        )}
      </p>
      <p className="mt-1 text-[11.5px] leading-snug text-white/70">
        {language === "en" ? "then 85%, valid through Dec 31, 2026" : "después 85%, válido hasta el 31 de dic. de 2026"}
      </p>
    </div>
  );
}

/** Home hero: full-photo slides with headline and actions; autoplays, pauses on hover/focus, swipeable. */
export function HomeHeroCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const { language } = usePreferredLanguage();
  const { user, profile } = useAuth();
  const isPro = Boolean(user && isProAccount(profile));
  const copy = HERO_COPY[language];
  const touch = useRef<number | null>(null);
  const n = SLIDES.length;
  const go = (k: number) => setI(((k % n) + n) % n);

  useEffect(() => {
    if (paused) return;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(t);
  }, [paused, n]);

  return (
    <>
      <section
        aria-roledescription="carousel"
        aria-label="Featured services"
        className="relative overflow-hidden rounded-[24px] shadow-[0_30px_60px_-30px_rgba(6,20,54,.6)] md:rounded-[28px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={(e) => { touch.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          if (touch.current == null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touch.current) - touch.current;
          if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
          touch.current = null;
        }}
      >
        <div className="relative h-[540px] sm:h-[500px] lg:h-[540px]" style={{ background: "#061436" }}>
          {SLIDES.map((s, k) => {
            const isFirst = k === 0;
            const imgCls = isFirst
              ? "absolute inset-0 h-full w-full object-cover [object-position:45%_6%] md:[object-position:var(--hero-focus)]"
              : s.mobileFocusCls
                ? `absolute inset-0 h-full w-full object-cover ${s.mobileFocusCls}`
                : "absolute inset-0 h-full w-full object-cover [object-position:var(--hero-focus)]";
            return (
              <div
                key={s.title}
                role="group"
                aria-roledescription="slide"
                aria-label={`${k + 1} of ${n}`}
                aria-hidden={k !== i}
                className={`absolute inset-0 transition-opacity duration-700 ${k === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
              >
                <img
                  src={s.img}
                  alt={s.alt}
                  loading={k === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className={imgCls}
                  style={{ "--hero-focus": s.focus } as CSSProperties}
                />
                <div
                  className="absolute inset-0 md:hidden"
                  style={{ background: isFirst
                    ? "linear-gradient(180deg, rgba(6,20,54,0) 0%, rgba(6,20,54,0) 34%, rgba(6,20,54,.2) 44%, rgba(6,20,54,.68) 52%, rgba(4,12,34,.88) 66%, rgba(3,10,28,.96) 100%)"
                    : "linear-gradient(180deg, rgba(6,20,54,.25) 0%, rgba(6,20,54,.35) 35%, rgba(4,12,34,.92) 100%)" }}
                />
                <div className="absolute inset-0 hidden md:block" style={{ background: "linear-gradient(90deg, rgba(4,14,40,.92) 0%, rgba(6,20,54,.72) 38%, rgba(6,20,54,.18) 70%, rgba(6,20,54,0) 100%)" }} />
                <div className="absolute inset-0 hidden md:block" style={{ background: "radial-gradient(60% 90% at 0% 100%, rgba(0,168,173,.28) 0, transparent 60%)" }} />

                <div className={`absolute inset-x-0 bottom-0 flex flex-col sm:p-8 sm:pb-[92px] md:inset-y-0 md:max-w-[620px] md:justify-center md:gap-5 md:p-12 lg:p-16 ${isFirst ? "gap-2 p-4 pb-[88px]" : "gap-2.5 p-5 pb-[84px]"}`}>
                  <span className="inline-flex items-center gap-2 self-start whitespace-nowrap rounded-full border border-white/20 bg-black/25 py-1 pl-1 pr-3 text-[11px] font-semibold text-white backdrop-blur-md sm:text-[12.5px] md:text-[13.5px]">
                    {isFirst ? (
                      <span className="grid h-[22px] w-[22px] place-items-center rounded-full" style={{ background: "linear-gradient(135deg,#1b387b,#006199 55%,#00959b)" }}><GpaMark className="w-[14px]" accent="#6ff2ea" /></span>
                    ) : (
                      <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-white/20"><Sparkles className="h-3 w-3" /></span>
                    )}
                    {isFirst ? copy.eyebrow : s.eyebrow}
                  </span>
                  {isFirst ? (
                    <h1 lang={language} className="text-[32px] font-extrabold leading-[1.03] tracking-[-0.035em] text-white [text-shadow:0_2px_12px_rgba(0,0,0,.28)] md:text-[clamp(30px,6.6vw,58px)] md:leading-[1.05]">
                      <span className="block md:inline">{copy.titleLines[0]}</span>{" "}
                      <span className="block md:inline">{copy.titleLines[1]}</span>{" "}
                      <span className="block md:inline" style={{ color: "#6ff2ea" }}>{copy.accent}</span>
                    </h1>
                  ) : (
                    <h2 className="text-[clamp(28px,6.2vw,54px)] font-extrabold leading-[1.06] tracking-[-0.035em] text-white">
                      {s.title} <span style={{ color: "#6ff2ea" }}>{s.accent}</span>
                    </h2>
                  )}
                  <p className={`max-w-md text-white/85 ${isFirst ? "text-[13.5px] leading-snug md:text-[17px] md:leading-relaxed" : "text-[14.5px] leading-relaxed md:text-[17px]"}`}>
                    {isFirst ? copy.body : s.body}
                  </p>
                  {s.offer && <OfferHighlight language={language} />}
                  <div className="mt-1 flex flex-wrap gap-2.5 md:gap-3">
                    {s.ctas.map((c, j) => {
                      const isProEntry = c.to === "/pro/register";
                      if (isPro && isProEntry && c.label !== PRO_CTA.label) return null;
                      const destination = isPro && isProEntry ? "/provider-dashboard" : c.to;
                      const label = isPro && isProEntry ? (language === "es" ? "Panel Pro" : "Pro dashboard") : c.label;
                      return (
                      <Link
                        key={c.label}
                        to={destination as "/"}
                        {...(isPro && isProEntry ? { search: { tab: undefined } } : c.search ? { search: c.search as never } : {})}
                        {...(c.params ? { params: c.params as never } : {})}
                        tabIndex={k === i ? 0 : -1}
                        className={`${j === 0 ? "inline-flex" : "hidden sm:inline-flex"} ${c.label === PRO_CTA.label ? "min-h-[52px] px-6 text-[15.5px]" : "min-h-12 px-5 text-sm"} items-center gap-2 rounded-full font-bold transition-transform hover:scale-[1.01] md:min-h-[52px] md:px-7 md:text-base ${ctaCls[c.kind]}`}
                        style={c.kind === "cta" ? { background: "linear-gradient(120deg, #2453c9 0%, #0a7fc0 50%, #00a8ad 100%)" } : undefined}
                      >
                        {c.icon === "cam" && <Camera className="h-[18px] w-[18px]" />}
                        {isPro && isProEntry ? label : c.label === PRO_CTA.label && language === "es" ? "Únete como Pro" : label}
                        {c.icon === "arrow" && <ArrowRight className="h-[17px] w-[17px]" />}
                      </Link>
                      );
                    })}
                  </div>
                  {isFirst && !isPro && (
                    <button
                      type="button"
                      lang={language}
                      tabIndex={k === i ? 0 : -1}
                      onClick={() => setLaunchOpen(true)}
                      className="inline-flex min-h-8 items-center self-start text-left text-[12.5px] font-semibold text-white/85 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ff2ea]"
                    >
                      {copy.customer} <span className="ml-1.5" style={{ color: "#6ff2ea" }}>{copy.soon}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <button type="button" aria-label="Previous slide" onClick={() => go(i - 1)} className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-md hover:bg-black/45 md:grid"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" aria-label="Next slide" onClick={() => go(i + 1)} className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-md hover:bg-black/45 md:grid"><ChevronRight className="h-5 w-5" /></button>
          <div className="absolute inset-x-0 bottom-[36px] flex items-center justify-center gap-1.5 md:bottom-12 md:justify-end md:pr-8 lg:pr-12">
            <button type="button" aria-label="Previous slide" onClick={() => go(i - 1)} className="grid h-7 w-7 place-items-center rounded-full text-white/80 md:hidden"><ChevronLeft className="h-4 w-4" /></button>
            {SLIDES.map((s, k) => (
              <button key={s.title} type="button" aria-label={`Go to slide ${k + 1}`} aria-current={k === i} onClick={() => go(k)}
                className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`} />
            ))}
            <button type="button" aria-label="Next slide" onClick={() => go(i + 1)} className="grid h-7 w-7 place-items-center rounded-full text-white/80 md:hidden"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </section>
      <LaunchModal
        open={launchOpen}
        onOpenChange={setLaunchOpen}
        categorySlug={catalog[0]?.slug ?? "plumbing"}
        serviceLabel={copy.service}
      />
    </>
  );
}
