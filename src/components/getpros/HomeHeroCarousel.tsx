import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { GpaMark } from "./GpaMark";

import handymanAsset from "@/assets/scenes/handyman.webp.asset.json";
import cleaningAsset from "@/assets/scenes/cleaning.webp.asset.json";
import plumbingAsset from "@/assets/uploaded-services/plumbing-service.webp.asset.json";
import electricalAsset from "@/assets/uploaded-services/electrical-service.webp.asset.json";
import beautyAsset from "@/assets/scenes/hair.webp.asset.json";
import autoAsset from "@/assets/uploaded-services/auto-detailing.webp.asset.json";
import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";

type Cta = { label: string; to: string; params?: Record<string, string>; search?: Record<string, unknown>; kind: "cta" | "glass" | "accent"; icon?: "cam" | "arrow" };
type Slide = { img: string; alt: string; eyebrow: string; title: string; accent: string; body: string; focus: string; ctas: Cta[] };

const SLIDES: Slide[] = [
  { img: handymanAsset.url, alt: "A GetPros handyman at work", focus: "70% 30%", eyebrow: "AI-powered home services", title: "What can we help you", accent: "fix today?",
    body: "Show us the problem. GP understands it and connects you with the right verified pro.",
    ctas: [{ label: "Show GP the Problem", to: "/snap", kind: "cta", icon: "cam" }, { label: "Explore services", to: "/services", kind: "glass" }] },
  { img: cleaningAsset.url, alt: "A cleaner tidying a bright home", focus: "60% 40%", eyebrow: "Cleaning", title: "A spotless home,", accent: "ordered in minutes",
    body: "Standard, deep and move-out cleans from approved local pros.",
    ctas: [{ label: "Book Cleaning", to: "/services/$category", params: { category: "cleaning" }, kind: "cta", icon: "arrow" }, { label: "Explore services", to: "/services", kind: "glass" }] },
  { img: plumbingAsset.url, alt: "A plumber repairing pipes under a sink", focus: "55% 45%", eyebrow: "Plumbing", title: "Leaks and clogs,", accent: "fixed right",
    body: "Drains, faucets, water heaters and hidden leaks. See a typical price before you book.",
    ctas: [{ label: "Book a Plumber", to: "/services/$category", params: { category: "plumbing" }, kind: "cta", icon: "arrow" }, { label: "Show GP a photo", to: "/snap", kind: "glass" }] },
  { img: electricalAsset.url, alt: "An electrician installing a light fixture", focus: "60% 40%", eyebrow: "Electrical & HVAC", title: "Power and comfort,", accent: "handled by pros",
    body: "Outlets, lighting, panels, AC repair and tune-ups by qualified technicians.",
    ctas: [{ label: "Book Electrical", to: "/services/$category", params: { category: "electrical" }, kind: "cta", icon: "arrow" }, { label: "Heating & Cooling", to: "/services/$category", params: { category: "hvac" }, kind: "glass" }] },
  { img: beautyAsset.url, alt: "A stylist blow-drying a client's hair at home", focus: "40% 35%", eyebrow: "Beauty at home", title: "Salon services,", accent: "in your living room",
    body: "Haircuts, color, nails, makeup and massage from approved pros who come to you.",
    ctas: [{ label: "Book beauty", to: "/services/$category", params: { category: "beauty-at-home" }, kind: "cta", icon: "arrow" }, { label: "Explore services", to: "/services", kind: "glass" }] },
  { img: autoAsset.url, alt: "A detailer polishing a car in a driveway", focus: "55% 45%", eyebrow: "Auto & mobile", title: "Car care that", accent: "comes to you",
    body: "Detailing, oil changes, batteries and tires in your driveway.",
    ctas: [{ label: "Book auto", to: "/services/$category", params: { category: "auto-mobile" }, kind: "cta", icon: "arrow" }, { label: "Explore services", to: "/services", kind: "glass" }] },
  { img: teamAsset.url, alt: "A team of GetPros professionals", focus: "50% 35%", eyebrow: "Founding Pros offer", title: "Keep 100% of your", accent: "first 3 jobs",
    body: "Then keep 85%. No lead fees, free sign-up. Ends December 31, 2026.",
    ctas: [{ label: "Join as a Pro", to: "/register", search: { redirect: undefined, role: "provider" }, kind: "accent", icon: "arrow" }, { label: "Pro sign-up details", to: "/provider-interest", kind: "glass" }] },
];

const ctaCls: Record<Cta["kind"], string> = {
  cta: "text-white shadow-elevated",
  glass: "border border-white/40 bg-white/15 text-white backdrop-blur-md hover:bg-white/25",
  accent: "gp-cta-prism",
};

/** Home hero: full-photo slides with headline and actions; autoplays, pauses on hover/focus, swipeable. */
export function HomeHeroCarousel() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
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
    <section
      aria-roledescription="carousel"
      aria-label="Featured services"
      className="relative overflow-hidden rounded-[24px] shadow-[0_30px_60px_-30px_rgba(6,20,54,.6)] md:rounded-[28px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      <div className="relative h-[440px] sm:h-[460px] md:h-[500px] lg:h-[540px]" style={{ background: "#061436" }}>
        {SLIDES.map((s, k) => (
          <div
            key={s.title}
            role="group"
            aria-roledescription="slide"
            aria-label={`${k + 1} of ${n}`}
            aria-hidden={k !== i}
            className={`absolute inset-0 transition-opacity duration-700 ${k === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <img src={s.img} alt={s.alt} loading={k === 0 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: s.focus }} />
            <div className="absolute inset-0 md:hidden" style={{ background: "linear-gradient(180deg, rgba(6,20,54,.25) 0%, rgba(6,20,54,.35) 35%, rgba(4,12,34,.92) 100%)" }} />
            <div className="absolute inset-0 hidden md:block" style={{ background: "linear-gradient(90deg, rgba(4,14,40,.92) 0%, rgba(6,20,54,.72) 38%, rgba(6,20,54,.18) 70%, rgba(6,20,54,0) 100%)" }} />
            <div className="absolute inset-0 hidden md:block" style={{ background: "radial-gradient(60% 90% at 0% 100%, rgba(0,168,173,.28) 0, transparent 60%)" }} />

            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 pb-[84px] sm:p-8 sm:pb-[92px] md:inset-y-0 md:max-w-[620px] md:justify-center md:gap-5 md:p-12 lg:p-16">
              <span className="inline-flex items-center gap-2 self-start rounded-full border border-white/20 bg-black/25 py-1 pl-1 pr-3 text-[12.5px] font-semibold text-white backdrop-blur-md md:text-[13.5px]">
                {k === 0 ? (
                  <span className="grid h-[22px] w-[22px] place-items-center rounded-full" style={{ background: "linear-gradient(135deg,#1b387b,#006199 55%,#00959b)" }}><GpaMark className="w-[14px]" accent="#6ff2ea" /></span>
                ) : (
                  <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-white/20"><Sparkles className="h-3 w-3" /></span>
                )}
                {s.eyebrow}
              </span>
              {k === 0 ? (
                <h1 className="text-[clamp(30px,6.6vw,58px)] font-extrabold leading-[1.05] tracking-[-0.035em] text-white">
                  {s.title} <span style={{ color: "#6ff2ea" }}>{s.accent}</span>
                </h1>
              ) : (
                <h2 className="text-[clamp(28px,6.2vw,54px)] font-extrabold leading-[1.06] tracking-[-0.035em] text-white">
                  {s.title} <span style={{ color: "#6ff2ea" }}>{s.accent}</span>
                </h2>
              )}
              <p className="max-w-md text-[14.5px] leading-relaxed text-white/85 md:text-[17px]">{s.body}</p>
              <div className="mt-1 flex flex-wrap gap-2.5 md:gap-3">
                {s.ctas.map((c, j) => (
                  <Link
                    key={c.label}
                    to={c.to as "/"}
                    {...(c.params ? { params: c.params as never } : {})}
                    {...(c.search ? { search: c.search as never } : {})}
                    tabIndex={k === i ? 0 : -1}
                    className={`inline-flex min-h-12 items-center gap-2 rounded-full px-5 text-sm font-bold transition-transform hover:scale-[1.01] md:min-h-[52px] md:px-7 md:text-base ${ctaCls[c.kind]} ${j === 0 ? "" : "hidden min-[380px]:inline-flex"}`}
                    style={c.kind === "cta" ? { background: "linear-gradient(120deg, #2453c9 0%, #0a7fc0 50%, #00a8ad 100%)" } : undefined}
                  >
                    {c.icon === "cam" && <Camera className="h-[18px] w-[18px]" />}
                    {c.label}
                    {c.icon === "arrow" && <ArrowRight className="h-[17px] w-[17px]" />}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ))}

        <button type="button" aria-label="Previous slide" onClick={() => go(i - 1)} className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-md hover:bg-black/45 md:grid"><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" aria-label="Next slide" onClick={() => go(i + 1)} className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/30 text-white backdrop-blur-md hover:bg-black/45 md:grid"><ChevronRight className="h-5 w-5" /></button>
        <div className="absolute inset-x-0 bottom-[44px] flex items-center justify-center gap-1.5 md:bottom-12 md:justify-end md:pr-8 lg:pr-12">
          <button type="button" aria-label="Previous slide" onClick={() => go(i - 1)} className="grid h-7 w-7 place-items-center rounded-full text-white/80 md:hidden"><ChevronLeft className="h-4 w-4" /></button>
          {SLIDES.map((s, k) => (
            <button key={s.title} type="button" aria-label={`Go to slide ${k + 1}`} aria-current={k === i} onClick={() => go(k)}
              className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`} />
          ))}
          <button type="button" aria-label="Next slide" onClick={() => go(i + 1)} className="grid h-7 w-7 place-items-center rounded-full text-white/80 md:hidden"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
