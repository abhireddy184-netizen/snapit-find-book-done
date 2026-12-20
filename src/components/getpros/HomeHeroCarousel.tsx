import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { GpaMark } from "./GpaMark";
import { LaunchModal } from "./LaunchModal";
import { PromoFade } from "./PromoFade";
import { catalog } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";
import { usePromoLanguage } from "./PromoLanguage";
import {
  HERO_CTA_COPY,
  HERO_OFFER_COPY,
  HERO_SLIDE_COPY,
  PROMO_UI_COPY,
} from "@/lib/home-hero-copy";

import cleaningAsset from "@/assets/scenes/hero-cleaning-hd.webp.asset.json";
import plumbingAsset from "@/assets/scenes/hero-plumbing-hd.webp.asset.json";
import electricalAsset from "@/assets/scenes/hero-electrical-hd.webp.asset.json";
import beautyAsset from "@/assets/scenes/hero-hair-hd.webp.asset.json";
import autoAsset from "@/assets/scenes/hero-auto-detailing-hd.webp.asset.json";
import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";
import teamSlide1Asset from "@/assets/founding-pros-team-slide1.jpg.asset.json";

type CtaKind = "cta" | "glass" | "accent";
type Cta = {
  copy: keyof typeof HERO_CTA_COPY;
  to: string;
  params?: Record<string, string>;
  search?: Record<string, unknown>;
  kind: CtaKind;
  icon?: "cam" | "arrow";
};
type Slide = {
  id: string;
  img: string;
  alt: string;
  focus: string;
  mobileFocusCls?: string;
  ctas: Cta[];
  offer?: boolean;
};

const PRO_CTA: Cta = { copy: "joinPro", to: "/pro/register", kind: "cta", icon: "arrow" };
const SLIDES: Slide[] = [
  { id: "welcome-pros", img: teamSlide1Asset.url, alt: "A team of skilled GetPros professionals", focus: "50% 35%", offer: true,
    ctas: [{ ...PRO_CTA, kind: "accent" }, { copy: "exploreServices", to: "/services", kind: "glass" }] },
  { id: "cleaning", img: cleaningAsset.url, alt: "A cleaner tidying a bright home", focus: "60% 40%",
    ctas: [PRO_CTA, { copy: "exploreCleaning", to: "/services/$category", params: { category: "cleaning" }, kind: "glass" }] },
  { id: "plumbing", img: plumbingAsset.url, alt: "A plumber repairing pipes under a sink", focus: "55% 45%",
    ctas: [PRO_CTA, { copy: "tryDemo", to: "/snap", kind: "glass", icon: "cam" }] },
  { id: "electrical", img: electricalAsset.url, alt: "An electrician installing a light fixture", focus: "60% 40%",
    ctas: [PRO_CTA, { copy: "exploreServices", to: "/services", kind: "glass" }] },
  { id: "beauty", img: beautyAsset.url, alt: "A stylist blow-drying a client's hair at home", focus: "40% 35%", mobileFocusCls: "[object-position:30%_35%] md:[object-position:var(--hero-focus)]",
    ctas: [PRO_CTA, { copy: "exploreBeauty", to: "/services/$category", params: { category: "beauty-at-home" }, kind: "glass" }] },
  { id: "auto", img: autoAsset.url, alt: "A detailer polishing a car in a driveway", focus: "55% 45%",
    ctas: [PRO_CTA, { copy: "exploreAuto", to: "/services/$category", params: { category: "auto-mobile" }, kind: "glass" }] },
  { id: "founding-pros", img: teamAsset.url, alt: "A team of GetPros professionals", focus: "50% 35%",
    ctas: [{ ...PRO_CTA, kind: "accent" }, { copy: "proSignupDetails", to: "/pro/register", kind: "glass" }] },
];

const ctaCls: Record<CtaKind, string> = {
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
        <PromoFade
          language={language}
          en={
            <>
              {HERO_OFFER_COPY.lead.en.before}
              <span style={{ color: "#6ff2ea" }}>{HERO_OFFER_COPY.lead.en.highlight}</span>
              {HERO_OFFER_COPY.lead.en.after}
            </>
          }
          es={
            <>
              {HERO_OFFER_COPY.lead.es.before}
              <span style={{ color: "#6ff2ea" }}>{HERO_OFFER_COPY.lead.es.highlight}</span>
              {HERO_OFFER_COPY.lead.es.after}
            </>
          }
        />
      </p>
      <p className="mt-1 text-[11.5px] leading-snug text-white/70">
        <PromoFade language={language} en={HERO_OFFER_COPY.note.en} es={HERO_OFFER_COPY.note.es} />
      </p>
    </div>
  );
}

/** Home hero: full-photo slides with headline and actions; autoplays, pauses on hover/focus, swipeable. */
export function HomeHeroCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const { language } = usePromoLanguage();
  const { user, profile } = useAuth();
  const isPro = Boolean(user && isProAccount(profile));
  const welcome = HERO_SLIDE_COPY[0]!;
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
            const copy = HERO_SLIDE_COPY[k]!;
            const isFirst = k === 0;
            const imgCls = isFirst
              ? "absolute inset-0 h-full w-full object-cover [object-position:45%_6%] md:[object-position:var(--hero-focus)]"
              : s.mobileFocusCls
                ? `absolute inset-0 h-full w-full object-cover ${s.mobileFocusCls}`
                : "absolute inset-0 h-full w-full object-cover [object-position:var(--hero-focus)]";
            return (
              <div
                key={s.id}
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
                    <PromoFade language={language} en={copy.eyebrow.en} es={copy.eyebrow.es} inline />
                  </span>
                  {isFirst ? (
                    <h1 lang={language} className="text-[32px] font-extrabold leading-[1.03] tracking-[-0.035em] text-white [text-shadow:0_2px_12px_rgba(0,0,0,.28)] md:text-[clamp(30px,6.6vw,58px)] md:leading-[1.05]">
                      <PromoFade
                        language={language}
                        en={
                          <>
                            <span className="block md:inline">{copy.titleLines!.en[0]}</span>{" "}
                            <span className="block md:inline">{copy.titleLines!.en[1]}</span>{" "}
                            <span className="block md:inline" style={{ color: "#6ff2ea" }}>{copy.accent.en}</span>
                          </>
                        }
                        es={
                          <>
                            <span className="block md:inline">{copy.titleLines!.es[0]}</span>{" "}
                            <span className="block md:inline">{copy.titleLines!.es[1]}</span>{" "}
                            <span className="block md:inline" style={{ color: "#6ff2ea" }}>{copy.accent.es}</span>
                          </>
                        }
                      />
                    </h1>
                  ) : (
                    <h2 className="text-[clamp(28px,6.2vw,54px)] font-extrabold leading-[1.06] tracking-[-0.035em] text-white">
                      <PromoFade
                        language={language}
                        en={<>{copy.title.en} <span style={{ color: "#6ff2ea" }}>{copy.accent.en}</span></>}
                        es={<>{copy.title.es} <span style={{ color: "#6ff2ea" }}>{copy.accent.es}</span></>}
                      />
                    </h2>
                  )}
                  <p className={`max-w-md text-white/85 ${isFirst ? "text-[13.5px] leading-snug md:text-[17px] md:leading-relaxed" : "text-[14.5px] leading-relaxed md:text-[17px]"}`}>
                    <PromoFade language={language} en={copy.body.en} es={copy.body.es} />
                  </p>
                  {s.offer && <OfferHighlight language={language} />}
                  <div className="mt-1 flex flex-wrap gap-2.5 md:gap-3">
                    {s.ctas.map((c, j) => {
                      const isProEntry = c.to === "/pro/register";
                      if (isPro && isProEntry && c.copy !== PRO_CTA.copy) return null;
                      const destination = isPro && isProEntry ? "/provider-dashboard" : c.to;
                      const labels = isPro && isProEntry ? PROMO_UI_COPY.proDashboard : HERO_CTA_COPY[c.copy];
                      return (
                      <Link
                        key={c.copy}
                        to={destination as "/"}
                        {...(isPro && isProEntry ? { search: { tab: undefined } } : c.search ? { search: c.search as never } : isProEntry ? { search: { lang: language } } : {})}
                        {...(c.params ? { params: c.params as never } : {})}
                        tabIndex={k === i ? 0 : -1}
                        className={`${j === 0 ? "inline-flex" : "hidden sm:inline-flex"} ${c.copy === PRO_CTA.copy ? "min-h-[52px] px-6 text-[15.5px]" : "min-h-12 px-5 text-sm"} items-center gap-2 rounded-full font-bold transition-transform hover:scale-[1.01] md:min-h-[52px] md:px-7 md:text-base ${ctaCls[c.kind]}`}
                        style={c.kind === "cta" ? { background: "linear-gradient(120deg, #2453c9 0%, #0a7fc0 50%, #00a8ad 100%)" } : undefined}
                      >
                        {c.icon === "cam" && <Camera className="h-[18px] w-[18px]" />}
                        <PromoFade language={language} en={labels.en} es={labels.es} inline />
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
                      <PromoFade language={language} en={welcome.customer!.en} es={welcome.customer!.es} inline />
                      <span className="ml-1.5" style={{ color: "#6ff2ea" }}>
                        <PromoFade language={language} en={welcome.soon!.en} es={welcome.soon!.es} inline />
                      </span>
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
              <button key={s.id} type="button" aria-label={`Go to slide ${k + 1}`} aria-current={k === i} onClick={() => go(k)}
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
        serviceLabel={welcome.service![language]}
      />
    </>
  );
}
