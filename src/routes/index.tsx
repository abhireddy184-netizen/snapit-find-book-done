import { ORGANIZATION_JSONLD } from "@/lib/brand";
import { SITE_URL } from "@/lib/brand";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight, Camera, CheckCircle2, ShieldCheck, CreditCard, MessageCircle, Sparkles, User, CalendarDays,
  Heart, Star, Plus, Search, MapPin, Check,
} from "lucide-react";
import { AppShell } from "@/components/getpros/AppShell";
import { AutoRail } from "@/components/getpros/AutoRail";
import { HomeHeroCarousel } from "@/components/getpros/HomeHeroCarousel";
import { CategoryGrid } from "@/components/getpros/CategoryGrid";




import { catalog, formatPrice } from "@/lib/catalog";
import { serviceScene, categoryScene } from "@/lib/scenes";
import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GetPros.ai — Show, Say or Type the Service You Need" },
      { name: "description", content: "Show GP a photo, speak it in any language, or type it. We work out the service you need and find a local pro — home, cleaning, repairs, moving, errands and auto." },
      { property: "og:title", content: "GetPros.ai — Show, Say or Type the Service You Need" },
      { property: "og:site_name", content: "GetPros.ai" },
      { property: "og:image", content: SITE_URL + "/brand/og-getpros.jpg?v=gp7" },
      { name: "twitter:image", content: SITE_URL + "/brand/og-getpros.jpg?v=gp7" },
      { property: "og:description", content: "Show, say or type what you need. GetPros finds the right local pro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "GetPros.ai — Show, Say or Type the Service You Need" },
      { name: "twitter:description", content: "Show, say or type what you need. GetPros finds the right local pro." },
    ],
    scripts: [ORGANIZATION_JSONLD],
  }),
  component: Landing,
});


const CITIES = ["Austin, TX", "Dallas, TX", "Houston, TX", "San Antonio, TX", "Fort Worth, TX", "Phoenix, AZ", "Atlanta, GA", "Charlotte, NC"];

function LocationSelect() {
  const [city, setCity] = useState(CITIES[0]);
  useEffect(() => { try { const c = localStorage.getItem("gp-city"); if (c) setCity(c); } catch { /* ignore */ } }, []);
  return (
    <label className="relative inline-flex min-h-[44px] items-center gap-2 pr-1 text-sm">
      <MapPin className="h-4 w-4 text-secondary" />
      <span className="sr-only">Your location</span>
      <select value={city} onChange={(e) => { setCity(e.target.value); try { localStorage.setItem("gp-city", e.target.value); } catch { /* ignore */ } }}
        className="cursor-pointer appearance-none bg-transparent pr-5 font-semibold outline-none">
        {CITIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <span className="pointer-events-none absolute right-1 text-muted-foreground">▾</span>
    </label>
  );
}

function HeroSearch() {
  const [q, setQ] = useState("");
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); window.location.assign(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/services"); }}
      className="gp-glass flex min-h-[60px] items-center gap-3 rounded-full py-2 pl-5 pr-2 shadow-[0_20px_40px_-24px_rgba(18,44,107,.55)]">
      <Search className="h-5 w-5 shrink-0 text-secondary-strong" />
      <label htmlFor="home-q" className="sr-only">Search for a service</label>
      <input id="home-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for a service, e.g. leaking faucet" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
      <button type="submit" aria-label="Search" className="gp-btn gp-btn-cta h-11 w-11 shrink-0 !px-0 md:w-auto md:!px-6"><Search className="h-[18px] w-[18px]" /><span className="hidden md:inline">Search</span></button>
    </form>
  );
}

function SectionHead({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <p className="gp-eyebrow mb-1.5 flex items-center gap-2"><span className="gp-bg-brand h-1.5 w-5 rounded-full" />{eyebrow}</p>}
        <h2 className="gp-section-title">{title}</h2>
        {sub && <p className="mt-1.5 text-[14px] text-muted-foreground md:mt-2 md:text-[17px]">{sub}</p>}
      </div>
      {action && <div className="shrink-0 text-[14px] md:text-base">{action}</div>}
    </div>
  );
}

const sec = "py-9 md:py-16";
const Dot = ({ children }: { children: ReactNode }) => <span className="gp-bg-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white lg:h-10 lg:w-10">{children}</span>;

const FAQS: Array<[string, string]> = [
  ["Do I need to know which kind of pro I need?", "No. Show GP a photo, video or description and GP works out the service, the skills needed and the right verified pro for you."],
  ["Is the AI result an inspection?", "No. GP gives a first read based on what you share. It is not an onsite inspection; your pro confirms the cause and the final price on site."],
  ["How are pros verified?", "Pros apply, verify their identity and licences where required, and are reviewed by the GetPros team. Only approved, active pros can receive bookings."],
  ["When do I pay?", "You see the price breakdown before you book. Payment is taken securely through our payment provider; GetPros never stores your card details."],
  ["What happens to my photos and videos?", "They are stored privately, used only to understand your request, shared only with the pro you book, and you can delete them at any time."],
  ["Can I cancel or reschedule?", "Yes. Free cancellation more than 24 hours before your slot. Within 24 hours a pro's late fee may apply."],
];

const POPULAR: Array<[string, string]> = [
  ["plumbing", "leak-detection"], ["cleaning", "deep-cleaning"], ["electrical", "outlet-switch-repair"], ["hvac", "ac-repair"],
  ["mounting-installation", "tv-mounting"], ["handyman", "furniture-assembly"], ["pest-control", "general-pest-control"],
  ["appliances", "washer-repair"], ["painting", "interior-painting"], ["beauty-at-home", "haircut"],
];

function popularServices() {
  const out: Array<{ cat: (typeof catalog)[number]; sv: (typeof catalog)[number]["services"][number] }> = [];
  for (const [c, sv] of POPULAR) {
    const cat = catalog.find((x) => x.slug === c);
    const hit = cat?.services.find((x) => x.slug === sv) ?? cat?.services[0];
    if (cat && hit && !out.some((o) => o.sv.slug === hit.slug)) out.push({ cat, sv: hit });
  }
  return out;
}

function Landing() {
  const popular = popularServices();
  return (
    <AppShell>
      {/* HERO */}
      <section className="relative pb-2 pt-1 md:pt-2">
        <div className="mb-2.5 lg:hidden"><LocationSelect /></div>
        <HomeHeroCarousel />
        <div className="relative z-10 mx-auto -mt-7 max-w-3xl px-1 sm:px-4 md:-mt-9"><HeroSearch /></div>
        <ul className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-auto sm:max-w-3xl sm:flex-wrap sm:justify-center sm:overflow-visible md:mt-5 md:gap-3">
          {([[ShieldCheck, "Verified, approved pros"], [CreditCard, "Price before you book"], [MessageCircle, "English & Español"]] as const).map(([Ic, t]) => (
            <li key={t} className="gp-glass flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-semibold md:text-sm">
              <span className="gp-bg-brand flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white md:h-7 md:w-7"><Ic className="h-3.5 w-3.5" /></span>{t}
            </li>
          ))}
        </ul>
      </section>

      {/* CATEGORIES */}
      <CategoryGrid />

      {/* SHOW GP */}
      <section id="show-gp" className={`${sec} scroll-mt-20`}>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-10">
          <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-28">
            <div>
              <p className="gp-eyebrow mb-1.5">Show GP</p>
              <h2 className="gp-section-title">Show it. We’ll handle the rest.</h2>
              <p className="mt-2 text-[14.5px] text-muted-foreground md:text-[17px]">You don’t need to know which trade to call.</p>
            </div>
            <ol className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:px-0 lg:flex lg:flex-col">
              {([[Camera, "Show the problem", "Photo, short video, voice or text."], [Sparkles, "GP understands it", "Likely service, skills and urgency."], [User, "Meet the right pro", "Approved pros near you, with reasons."], [CalendarDays, "Book and track", "Clear price, then follow the job."]] as const).map(([Ic, t, b], i) => (
                <li key={t} className="flex w-[64%] shrink-0 flex-col gap-2 rounded-[16px] border border-border bg-card p-3.5 sm:w-[40%] md:w-auto lg:flex-row lg:gap-4 lg:p-4">
                  <Dot><Ic className="h-[17px] w-[17px]" /></Dot>
                  <div><b className="block text-[14.5px] md:text-base">{i + 1}. {t}</b><span className="text-[13px] text-muted-foreground md:text-sm">{b}</span></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="gp-panel overflow-hidden p-5 md:p-7">
            <div className="flex items-center gap-3">
              <span className="gp-bg-brand grid h-12 w-12 place-items-center rounded-full text-sm font-extrabold text-white shadow-[0_0_0_3px_var(--card),0_6px_16px_-6px_rgba(18,44,107,.6)]">GPA</span>
              <div><b className="block text-lg font-extrabold">Show GP the Problem</b><span className="text-[13.5px] text-muted-foreground">Photo, video, voice or text. No need to know the trade.</span></div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2.5">
              {([[Camera, "Photo"], [Sparkles, "Video"], [MessageCircle, "Describe"]] as const).map(([Ic, t]) => (
                <Link key={t} to="/snap" className="flex flex-col items-center gap-2 rounded-[16px] border border-border bg-muted/50 px-2 py-4 text-[13px] font-semibold transition-colors hover:border-secondary">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-card text-primary shadow-sm"><Ic className="h-5 w-5" /></span>{t}
                </Link>
              ))}
            </div>
            <Link to="/snap" className="gp-btn gp-btn-cta gp-btn-lg mt-5 w-full"><Camera className="h-[18px] w-[18px]" /> Show GP the Problem</Link>
            <p className="mt-3 text-center text-xs text-muted-foreground">GP gives a first read, not an inspection. Your pro confirms on site.</p>
          </div>
        </div>
      </section>

      {/* POPULAR */}
      <section className={sec}>
        <SectionHead eyebrow="Popular" title="Most booked services" sub="Swipe through what neighbours book most." action={<Link to="/services" className="gp-link inline-flex items-center gap-1">See all<ArrowRight className="h-4 w-4" /></Link>} />
        <AutoRail label="Most booked services" speed={30}>
          {popular.map(({ cat, sv }) => {
            const img = serviceScene(cat.slug, sv.slug) ?? categoryScene(cat.slug);
            return (
              <Link key={sv.slug} to="/services/$category/$service" params={{ category: cat.slug, service: sv.slug }}
                className="group relative flex w-[268px] shrink-0 flex-col overflow-hidden rounded-[20px] border border-border bg-card shadow-[var(--gp-shadow-soft)] transition-transform hover:-translate-y-1 sm:w-[300px] lg:w-[340px]">
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  {img && <img src={img} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.07]" />}
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11.5px] font-bold text-primary backdrop-blur">{cat.name}</span>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-4">
                  <b className="text-[15.5px] font-bold">{sv.name}</b>
                  <span className="line-clamp-2 text-[13px] text-muted-foreground">{sv.blurb}</span>
                  <span className="mt-auto pt-2 text-[14px] font-bold text-primary">{formatPrice(sv.priceLow, sv.priceHigh)}</span>
                </div>
              </Link>
            );
          })}
        </AutoRail>
        <p className="mb-2 mt-5 text-[13px] font-semibold text-muted-foreground md:mt-8">Quick picks</p>
        <AutoRail label="Quick picks" speed={22} gap={8}>
          {popular.slice(0, 6).map(({ cat, sv }) => (
            <Link key={sv.slug} to="/services/$category/$service" params={{ category: cat.slug, service: sv.slug }}
              className="flex items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3.5 py-2 text-[13.5px] font-semibold shadow-[0_1px_2px_rgba(25,35,53,.04),0_10px_28px_-16px_rgba(25,35,53,.16)] transition-colors hover:border-secondary hover:text-primary">
              {sv.name}<span className="text-muted-foreground">from {formatPrice(sv.priceLow, sv.priceLow).split(/[–-]/)[0]}</span>
            </Link>
          ))}
        </AutoRail>
        <p className="mt-3 text-xs text-muted-foreground">Typical price ranges. Your pro confirms the final price before work starts.</p>
      </section>

      {/* WHY GETPROS */}
      <section className={sec}>
        <div className="gp-panel grid gap-6 p-5 md:gap-8 md:p-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="gp-eyebrow mb-1.5">Why GetPros</p>
            <h2 className="gp-section-title">Built on trust, not guesswork</h2>
            <p className="mt-2 text-[14.5px] text-muted-foreground md:text-base">GetPros understands the problem first, then finds the pro.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            {([[ShieldCheck, "Verified pros", "Only approved pros get bookings."], [Sparkles, "Show, don’t explain", "GP works out the trade."], [CreditCard, "Clear pricing", "Full breakdown before you pay."], [Heart, "Protected bookings", "Report issues within 7 days."]] as const).map(([Ic, t, b]) => (
              <div key={t} className="flex flex-col gap-2 sm:flex-row sm:gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-muted text-secondary-strong"><Ic className="h-[19px] w-[19px]" /></span>
                <div><b className="block text-[14.5px] md:text-base">{t}</b><span className="text-[13px] text-muted-foreground md:text-sm">{b}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MATCHING */}
      <section id="how-it-works" className={`${sec} scroll-mt-20`}>
        <SectionHead eyebrow="Matching" title="How GP finds the right pro" sub="No random assignment. Every match is scored and explained." />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:gap-6">
          <div className="gp-panel p-5 md:p-8">
            <ul className="flex flex-col gap-3.5 md:gap-4">
              {([["Skills & category fit", 30], ["Distance & service radius", 20], ["Availability for your time", 20], ["Verified ratings", 15], ["Experience", 10], ["Price fit", 5]] as const).map(([label, w]) => (
                <li key={label}>
                  <div className="mb-1.5 flex justify-between text-[13.5px] font-semibold md:text-sm"><span>{label}</span><span className="text-muted-foreground">{w}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted md:h-2.5"><div className="gp-bg-brand h-full rounded-full" style={{ width: `${(w / 30) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">Default weights, tunable by the GetPros team. Only approved, active pros are considered.</p>
          </div>
          <div className="flex flex-col gap-3 md:gap-4">
            {[["Explained matches", "See why each pro was suggested."], ["Compare or rematch", "Accept, compare side by side, or ask GP to rematch."], ["Nobody free? Join the waitlist", "We tell you honestly and notify you when a pro is available."]].map(([t, b]) => (
              <div key={t} className="gp-panel flex gap-3 !rounded-[16px] p-4 md:p-5">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <div><b className="block text-[14.5px] md:text-base">{t}</b><span className="text-[13px] text-muted-foreground md:text-sm">{b}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TOP-RATED PROS */}
      <section className={sec}>
        <SectionHead eyebrow="Professionals" title="Top-rated pros" sub="Ratings come only from completed GetPros bookings." />
        <div className="gp-panel flex flex-col items-center gap-3 p-6 text-center md:gap-4 md:p-12">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-primary md:h-14 md:w-14"><Star className="h-6 w-6" /></span>
          <h3 className="text-lg font-extrabold md:text-xl">We’re verifying our first pros</h3>
          <p className="max-w-lg text-[14.5px] text-muted-foreground md:text-base">Top-rated pros appear here once they’re approved and have real reviews from completed jobs. We don’t show made-up ratings.</p>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:gap-3">
            <Link to="/snap" className="gp-btn gp-btn-brand">Show GP the Problem</Link>
            <Link to="/register" search={{ redirect: undefined, role: "provider" }} className="gp-btn gp-btn-secondary">Are you a pro? Apply</Link>
          </div>
        </div>
      </section>

      {/* BOOKING */}
      <section className={sec}>
        <SectionHead eyebrow="Booking" title="How booking works" />
        <ol className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:px-0 lg:grid-cols-4">
          {([[User, "Choose your pro", "Accept GP’s match or pick from the shortlist."], [CalendarDays, "Pick date & time", "Real openings, address, package and notes."], [CreditCard, "Review & pay securely", "Service, visit charge, extras, tax, coupon."], [CheckCircle2, "Track & review", "From confirmed to completed, then rate it."]] as const).map(([Ic, t, b], i) => (
            <li key={t} className="gp-panel flex w-[70%] shrink-0 flex-col gap-2.5 !rounded-[16px] p-4 sm:w-[44%] md:w-auto md:gap-3 md:p-5">
              <div className="flex items-center gap-3">
                <span className="gp-bg-brand flex h-10 w-10 items-center justify-center rounded-[12px] text-white"><Ic className="h-[19px] w-[19px]" /></span>
                <span className="text-sm font-extrabold text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="text-[15.5px] font-bold md:text-[17px]">{t}</h3>
              <p className="text-[13px] text-muted-foreground md:text-sm">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* TESTIMONIALS */}
      <section className={sec}>
        <SectionHead eyebrow="Customers" title="What customers say" action={<span className="rounded-full bg-[#f3ead2] px-2.5 py-1 text-[12.5px] font-semibold text-[#6b5520]">Examples</span>} />
        <AutoRail label="Customer examples" speed={26}>
          {[["I sent a video of a weird noise from my AC. GP knew it was a fan motor issue and the pro arrived with the part.", "Example · Austin, TX"], ["I had no idea who fixes a soft cabinet floor. One photo and it matched me with a plumber for a slow leak.", "Example · Dallas, TX"], ["Clear price before booking and I could see exactly why that pro was suggested. That’s what sold me.", "Example · Houston, TX"]].map(([q, who]) => (
            <figure key={who} className="gp-panel flex w-[280px] shrink-0 flex-col gap-3 !rounded-[16px] p-5 sm:w-[340px] md:gap-4 md:p-6 lg:w-[380px]">
              <MessageCircle className="h-5 w-5 text-secondary" />
              <blockquote className="text-[14.5px] leading-relaxed md:text-[15.5px]">“{q}”</blockquote>
              <figcaption className="mt-auto text-[13px] font-semibold text-muted-foreground">{who}</figcaption>
            </figure>
          ))}
        </AutoRail>
        <p className="mt-3 text-xs text-muted-foreground">Illustrative only. Verified reviews from completed bookings replace these at launch.</p>
      </section>

      {/* BECOME A PRO */}
      <section id="become-a-pro" className={`${sec} scroll-mt-20`}>
        <div className="relative grid items-center gap-6 overflow-hidden rounded-[20px] bg-[#061436] p-5 text-white md:grid-cols-[1.1fr_1fr] md:gap-8 md:p-12">
          <div className="flex flex-col gap-4 md:gap-5">
            <span className="self-start rounded-full bg-[#b8f84e] px-2.5 py-1 text-[12.5px] font-extrabold text-[#061436]">FOR PROS</span>
            <h2 className="gp-section-title text-white">Grow Your Business With <span className="text-[#b8f84e]">GetPros.ai</span></h2>
            <p className="text-[14.5px] text-white/80 md:text-base">Requests arrive with photos, scope and location attached. No lead fees. Your area, hours and prices.</p>
            <ul className="grid grid-cols-2 gap-2">
              {["Better-matched jobs", "No lead fees", "Your hours & radius", "Secure payouts"].map((t) => (
                <li key={t} className="flex items-center gap-2 rounded-[12px] bg-white/[.08] px-3 py-2.5 text-[13px] font-semibold md:px-4 md:py-3 md:text-sm"><Check className="h-4 w-4 shrink-0 text-[#b8f84e]" />{t}</li>
              ))}
            </ul>
            <Link to="/register" search={{ redirect: undefined, role: "provider" }} className="gp-btn gp-btn-lg w-full bg-[#b8f84e] text-[#061436] hover:brightness-105 sm:w-auto sm:self-start">Join as a Pro</Link>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] md:aspect-[4/3]">
            <img src={teamAsset.url} alt="GetPros professionals" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className={`${sec} scroll-mt-20`}>
        <SectionHead eyebrow="FAQ" title="Questions, answered" />
        <div className="gp-panel divide-y divide-border">
          {FAQS.map(([q, a]) => (
            <details key={q} className="group px-4 md:px-6">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 py-2 text-[14.5px] font-semibold md:text-base [&::-webkit-details-marker]:hidden">
                {q}<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted transition-transform group-open:rotate-45"><Plus className="h-4 w-4" /></span>
              </summary>
              <p className="pb-4 text-[14px] text-muted-foreground md:pb-5 md:text-base">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
