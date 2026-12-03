import { ORGANIZATION_JSONLD } from "@/lib/brand";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, X, Camera, ArrowRight, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/getpros/AppShell";
import { catalog, TOTAL_SERVICES, type MasterCategory, type SubService } from "@/lib/catalog";
import { ServiceCard, PriceNote } from "@/components/getpros/ServiceCards";

export const Route = createFileRoute("/services/")({
  head: () => ({
    meta: [
      { title: "All Services — GetPros.ai" },
      { name: "description", content: `Browse ${TOTAL_SERVICES}+ home, outdoor, auto and at-home beauty services across ${catalog.length} GetPros categories.` },
      { property: "og:title", content: "All Services — GetPros.ai" },
      { property: "og:description", content: "Every GetPros service in one place, with typical price guidance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "All Services — GetPros.ai" },
    ],
    scripts: [ORGANIZATION_JSONLD],
  }),
  component: AllServicesPage,
});

type Band = "any" | "u100" | "100-250" | "250-500" | "500p";
const BANDS: Array<{ id: Band; label: string; test: (s: SubService) => boolean }> = [
  { id: "any", label: "Any price", test: () => true },
  { id: "u100", label: "Under $100", test: (s) => s.priceLow < 100 },
  { id: "100-250", label: "$100 – $250", test: (s) => s.priceLow >= 100 && s.priceLow <= 250 },
  { id: "250-500", label: "$250 – $500", test: (s) => s.priceLow > 250 && s.priceLow <= 500 },
  { id: "500p", label: "$500+", test: (s) => s.priceLow > 500 },
];
type Sort = "recommended" | "price-asc" | "price-desc" | "name";
const SORTS: Array<{ id: Sort; label: string }> = [
  { id: "recommended", label: "Recommended" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name A–Z" },
];
type Row = { cat: MasterCategory; sv: SubService };
const ALL: Row[] = catalog.flatMap((cat) => cat.services.map((sv) => ({ cat, sv })));

function AllServicesPage() {
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("recommended");
  const [price, setPrice] = useState<Band>("any");
  const [find, setFind] = useState("");

  const band = BANDS.find((b) => b.id === price)!;
  const base = useMemo(() => {
    const words = find.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return ALL.filter(({ cat: c, sv }) => {
      if (!band.test(sv)) return false;
      const hay = `${sv.name} ${sv.blurb} ${c.name} ${(sv.cues ?? []).join(" ")}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [band, find]);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of base) m.set(r.cat.slug, (m.get(r.cat.slug) ?? 0) + 1);
    return m;
  }, [base]);
  const list = useMemo(() => {
    const l = cat === "all" ? [...base] : base.filter((r) => r.cat.slug === cat);
    if (sort === "price-asc") l.sort((a, b) => a.sv.priceLow - b.sv.priceLow);
    if (sort === "price-desc") l.sort((a, b) => b.sv.priceLow - a.sv.priceLow);
    if (sort === "name") l.sort((a, b) => a.sv.name.localeCompare(b.sv.name));
    return l;
  }, [base, cat, sort]);

  const filtering = cat !== "all" || price !== "any" || !!find.trim() || sort !== "recommended";
  const reset = () => { setCat("all"); setSort("recommended"); setPrice("any"); setFind(""); };
  const sections = catalog.map((c) => ({ c, items: list.filter((r) => r.cat.slug === c.slug) })).filter((g) => g.items.length);
  const selCls = "min-h-[40px] w-full cursor-pointer appearance-none rounded-full border border-border bg-card bg-[length:14px] bg-[right_12px_center] bg-no-repeat py-0 pl-3.5 pr-9 text-sm font-semibold shadow-[0_1px_2px_rgba(25,35,53,.04),0_10px_28px_-16px_rgba(25,35,53,.16)] outline-none hover:border-secondary focus:border-secondary";
  const chev = { backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%235c6a7b' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" };

  const controls = (
    <>
      <label className="min-w-0 flex-1 md:flex-none">
        <span className="sr-only">Price</span>
        <select value={price} onChange={(e) => setPrice(e.target.value as Band)} className={selCls} style={chev}>
          {BANDS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
      </label>
      <label className="min-w-0 flex-1 md:flex-none">
        <span className="sr-only">Sort services</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={selCls} style={chev}>
          {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
    </>
  );

  return (
    <AppShell>
      <header className="pb-5 pt-2 md:pb-8 md:pt-6">
        <nav aria-label="Breadcrumb" className="mb-3 hidden text-sm text-muted-foreground sm:block"><Link to="/" className="hover:text-primary">Home</Link> / <span>All services</span></nav>
        <div className="grid items-end gap-5 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
          <div>
            <p className="gp-eyebrow mb-1.5 flex items-center gap-2"><span className="gp-bg-brand h-1.5 w-5 rounded-full" />Browse services</p>
            <h1 className="text-[clamp(28px,4.4vw,48px)] font-extrabold leading-[1.08] tracking-[-0.035em]">
              Every service, <span className="bg-[linear-gradient(135deg,#1b387b_0%,#006199_55%,#00959b_100%)] bg-clip-text text-transparent">one trusted place</span>
            </h1>
            <p className="mt-2 max-w-xl text-[14.5px] text-muted-foreground md:text-[17px]">{TOTAL_SERVICES} services across {catalog.length} categories, delivered by verified local pros.</p>
          </div>
          <div className="gp-glass flex items-center gap-2.5 rounded-full p-1.5 pl-5">
            <Search className="h-[19px] w-[19px] shrink-0 text-secondary-strong" />
            <label htmlFor="browse-find" className="sr-only">Filter services</label>
            <input id="browse-find" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Filter services, e.g. fan, drain, paint" className="min-h-[44px] min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
            {find && <button type="button" onClick={() => setFind("")} aria-label="Clear filter text" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>}
            <Link to="/search" search={{ q: find.trim() } as never} className="gp-btn gp-btn-cta hidden shrink-0 sm:inline-flex">Smart search</Link>
          </div>
        </div>
      </header>

      <div className="gpb-bleed sticky top-16 z-30 border-y border-white/70 bg-[color-mix(in_srgb,var(--background)_78%,transparent)] backdrop-blur-xl lg:top-[72px]">
        <div className="gp-wrap flex items-center gap-3 py-2.5">
          <div role="group" aria-label="Filter by category" className="-mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] md:-ml-6 md:mr-0 md:pl-6 md:pr-2">
            <button type="button" aria-pressed={cat === "all"} onClick={() => setCat("all")} className="gp-chip">All<span className="gp-chip-count">{base.length}</span></button>
            {catalog.map((c) => {
              const Icon = c.icon;
              return (
                <button key={c.slug} type="button" aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)} disabled={!counts.get(c.slug)} className="gp-chip disabled:cursor-not-allowed disabled:opacity-45">
                  <Icon className="h-[15px] w-[15px]" />{c.name}<span className="gp-chip-count">{counts.get(c.slug) ?? 0}</span>
                </button>
              );
            })}
          </div>
          <div className="hidden shrink-0 items-center gap-2 md:flex">{controls}</div>
        </div>
      </div>

      <div className="py-6 md:py-10">
        <div className="mb-3 flex items-center gap-2 md:hidden">{controls}</div>
        <div className="mb-4 flex min-h-[32px] items-center justify-between gap-3 md:mb-6">
          <p className="text-[14px] font-semibold text-muted-foreground" aria-live="polite">
            {list.length} service{list.length === 1 ? "" : "s"}{cat !== "all" ? ` in ${catalog.find((c) => c.slug === cat)?.name}` : ""}
          </p>
          {filtering && <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-semibold text-primary transition-colors hover:bg-muted"><RotateCcw className="h-3.5 w-3.5" />Reset filters</button>}
        </div>

        {list.length === 0 ? (
          <div className="gp-glass mx-auto flex max-w-xl flex-col items-center gap-3 rounded-[24px] p-8 text-center md:p-12">
            <span className="gp-bg-brand flex h-14 w-14 items-center justify-center rounded-full text-white"><Search className="h-6 w-6" /></span>
            <h2 className="text-xl font-extrabold">Nothing matches those filters</h2>
            <p className="text-muted-foreground">Try fewer filters, or describe the problem and let GP find the service.</p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button type="button" onClick={reset} className="gp-btn gp-btn-secondary">Reset filters</button>
              <Link to="/snap" className="gp-btn gp-btn-cta"><Camera className="h-[17px] w-[17px]" />Show GP the Problem</Link>
            </div>
          </div>
        ) : filtering ? (
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:gap-6">
            {list.map((r, i) => <ServiceCard key={`${r.cat.slug}/${r.sv.slug}`} cat={r.cat} sv={r.sv} priority={i < 3} />)}
          </div>
        ) : (
          <div className="flex flex-col gap-10 md:gap-14">
            {sections.map(({ c, items }, gi) => {
              const Icon = c.icon;
              return (
                <section key={c.slug} aria-labelledby={`h-${c.slug}`}>
                  <div className="mb-4 flex items-end justify-between gap-4 md:mb-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="gp-bg-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-white shadow-[0_8px_18px_-10px_rgba(18,44,107,.8)]"><Icon className="h-[19px] w-[19px]" /></span>
                      <div className="min-w-0">
                        <h2 id={`h-${c.slug}`} className="text-[20px] font-extrabold leading-tight tracking-[-0.02em] md:text-[24px]">{c.name}</h2>
                        <p className="truncate text-[13px] text-muted-foreground md:text-sm">{c.tagline}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => { setCat(c.slug); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="gp-link inline-flex shrink-0 items-center gap-1 text-[14px]">
                      View all {items.length}<ArrowRight className="h-[15px] w-[15px]" />
                    </button>
                  </div>
                  <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 xl:gap-6">
                    {items.slice(0, 6).map((r, i) => (
                      <div key={r.sv.slug} className={`w-[84%] shrink-0 snap-start sm:w-auto ${i === 2 ? "sm:hidden lg:block" : i > 2 ? "sm:hidden" : ""}`}>
                        <ServiceCard cat={r.cat} sv={r.sv} priority={gi === 0 && i < 2} />
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
        <div className="mt-8"><PriceNote /></div>
      </div>
    </AppShell>
  );
}
