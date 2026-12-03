import { ORGANIZATION_JSONLD } from "@/lib/brand";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, ArrowRight, Camera, ShieldCheck, MapPin, X } from "lucide-react";
import { AppShell } from "@/components/getpros/AppShell";
import { catalog, searchServices, TOTAL_SERVICES, getMarket, serviceEligibility, formatPrice } from "@/lib/catalog";
import { categoryScene } from "@/lib/scenes";

const BRAND_GRAD = "linear-gradient(120deg, #2453c9 0%, #0a7fc0 50%, #00a8ad 100%)";

export const Route = createFileRoute("/services/")({
  head: () => ({
    meta: [
      { title: "All Services — GetPros.ai" },
      { name: "description", content: `Browse ${TOTAL_SERVICES}+ home, outdoor, auto and at-home beauty services across ${catalog.length} GetPros categories. Search a job, see typical pricing and get matched with a local professional.` },
      { property: "og:title", content: "All Services — GetPros.ai" },
      { property: "og:description", content: "Every GetPros service in one place — plumbing to at-home beauty, with typical price guidance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "All Services — GetPros.ai" },
      { name: "twitter:description", content: `Browse ${TOTAL_SERVICES}+ home, outdoor, auto and at-home beauty services across ${catalog.length} GetPros categories.` },
    ],
    scripts: [ORGANIZATION_JSONLD],
  }),
  component: AllServicesPage,
});

function AllServicesPage() {
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const market = getMarket();
  const results = useMemo(() => searchServices(q), [q]);
  const shown = active ? catalog.filter((c) => c.slug === active) : catalog;

  return (
    <AppShell>
      {/* Hero */}
      <section className="relative mt-4 overflow-hidden rounded-[24px] px-5 py-9 text-white shadow-[0_30px_60px_-30px_rgba(6,20,54,.6)] md:rounded-[28px] md:px-12 md:py-14"
        style={{ background: "radial-gradient(70% 120% at 100% 0%, rgba(0,168,173,.35) 0, transparent 60%), linear-gradient(135deg,#061436 0%,#1b387b 55%,#006199 100%)" }}>
        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur">
          <MapPin className="h-3.5 w-3.5" /> {market.name} · {market.currency}
        </div>
        <h1 className="mt-4 text-[clamp(28px,5vw,48px)] font-extrabold leading-[1.06] tracking-[-0.03em]">
          Every service, <span style={{ color: "#6ff2ea" }}>one place</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-white/80 md:text-base">
          {catalog.length} categories · {TOTAL_SERVICES} services from verified pros. Not sure what it's called? Show GP a photo instead.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label className="flex min-h-12 flex-1 items-center gap-2 rounded-full bg-white px-4 text-foreground shadow-elevated">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a job — TV mounting, leaky faucet, blowout…"
              className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500" />
            {q && <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="grid h-7 w-7 place-items-center rounded-full hover:bg-slate-100"><X className="h-4 w-4 text-slate-500" /></button>}
          </label>
          <Link to="/snap" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white shadow-elevated transition-transform hover:scale-[1.01]" style={{ background: BRAND_GRAD }}>
            <Camera className="h-4 w-4" /> Show GP the problem
          </Link>
        </div>
      </section>

      {/* Category filter chips */}
      {!q.trim() && (
        <div className="sticky top-16 z-20 -mx-4 mt-5 overflow-x-auto bg-background/85 px-4 py-2 backdrop-blur [scrollbar-width:none] md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-0">
          <div className="flex w-max gap-2 md:w-auto md:flex-wrap">
            <Chip on={!active} onClick={() => setActive(null)}>All</Chip>
            {catalog.map((c) => <Chip key={c.slug} on={active === c.slug} onClick={() => setActive(c.slug)}>{c.name}</Chip>)}
          </div>
        </div>
      )}

      {q.trim() && (
        <section className="mt-8">
          <h2 className="text-lg font-extrabold">{results.length} match{results.length === 1 ? "" : "es"} for “{q.trim()}”</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map(({ category, service }) => (
              <ServiceRow key={`${category.slug}/${service.slug}`} categorySlug={category.slug} categoryName={category.name} slug={service.slug} name={service.name} blurb={service.blurb} price={formatPrice(service.priceLow, service.priceHigh)} />
            ))}
            {results.length === 0 && (
              <div className="col-span-full rounded-2xl border border-dashed border-border p-6 text-center">
                <p className="text-sm text-muted-foreground">No exact match. Show GP a photo and it will find the right service.</p>
                <Link to="/snap" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold text-white" style={{ background: BRAND_GRAD }}><Camera className="h-4 w-4" /> Show GP</Link>
              </div>
            )}
          </div>
        </section>
      )}

      {!q.trim() && (
        <section className="mt-6 space-y-10 md:mt-8">
          {shown.map((cat) => {
            const Icon = cat.icon;
            const scene = categoryScene(cat.slug);
            const { licenseRequired } = serviceEligibility(cat.slug);
            return (
              <div key={cat.slug} id={cat.slug} className="scroll-mt-32">
                <Link to="/services/$category" params={{ category: cat.slug }} className="group relative block overflow-hidden rounded-[20px] shadow-[0_16px_36px_-22px_rgba(18,44,107,.55)]">
                  <div className="relative h-28 md:h-36" style={{ background: "#061436" }}>
                    {scene && <img src={scene} alt={`${cat.name} professional at work`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                    <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(4,14,40,.9) 0%, rgba(6,20,54,.65) 45%, rgba(6,20,54,.1) 100%)" }} />
                    <div className="absolute inset-0 flex items-center gap-3 p-4 md:gap-4 md:p-6">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white md:h-12 md:w-12" style={{ background: BRAND_GRAD }}><Icon className="h-5 w-5 md:h-6 md:w-6" /></span>
                      <div className="min-w-0 flex-1 text-white">
                        <h2 className="text-lg font-extrabold leading-tight md:text-2xl">{cat.name}</h2>
                        <p className="line-clamp-1 text-xs text-white/80 md:text-sm">{cat.tagline}</p>
                        {licenseRequired && <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6ff2ea]"><ShieldCheck className="h-3 w-3" /> License checks where required</span>}
                      </div>
                      <span className="hidden shrink-0 items-center gap-1 rounded-full border border-white/30 bg-white/15 px-4 py-2 text-sm font-bold text-white backdrop-blur sm:inline-flex">
                        {cat.services.length} services <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </Link>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {cat.services.map((sv) => (
                    <ServiceRow key={sv.slug} categorySlug={cat.slug} categoryName={cat.name} slug={sv.slug} name={sv.name} blurb={sv.blurb} price={formatPrice(sv.priceLow, sv.priceHigh)} />
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </AppShell>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`min-h-9 whitespace-nowrap rounded-full px-4 text-[13px] font-bold transition-colors ${on ? "text-white shadow-sm" : "border border-border bg-card text-foreground hover:bg-muted"}`}
      style={on ? { background: BRAND_GRAD } : undefined}>
      {children}
    </button>
  );
}

function ServiceRow({ categorySlug, categoryName, slug, name, blurb, price }: { categorySlug: string; categoryName: string; slug: string; name: string; blurb: string; price: string }) {
  return (
    <Link to="/services/$category/$service" params={{ category: categorySlug, service: slug }}
      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0a7fc0]/40 hover:shadow-elevated">
      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{categoryName}</div>
      <div className="mt-1 text-[15px] font-extrabold leading-snug">{name}</div>
      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{blurb}</p>
      <div className="mt-auto flex items-center justify-between pt-3 text-xs">
        <span className="rounded-full bg-[#0a7fc0]/10 px-2.5 py-1 font-bold text-[#0a7fc0] dark:text-[#6ff2ea]">{price}</span>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-muted transition-transform group-hover:translate-x-0.5"><ArrowRight className="h-4 w-4" /></span>
      </div>
    </Link>
  );
}
