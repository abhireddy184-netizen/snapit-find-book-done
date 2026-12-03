import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Camera, CheckCircle2, ShieldCheck, Clock, CalendarDays } from "lucide-react";
import { AppShell } from "@/components/getpros/AppShell";
import { getService, formatPrice } from "@/lib/catalog";
import { recallLocation } from "@/lib/search-intent";
import { serviceScene, categoryScene } from "@/lib/scenes";
import { ServiceCard } from "@/components/getpros/ServiceCards";

export const Route = createFileRoute("/services/$category/$service")({
  loader: ({ params }) => {
    const hit = getService(params.category, params.service);
    if (!hit) throw notFound();
    return { name: hit.service.name, blurb: hit.service.blurb, category: hit.category.name };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Service not found — GetPros.ai" },
          { property: "og:title", content: "Service not found — GetPros.ai" },
          { name: "twitter:title", content: "Service not found — GetPros.ai" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const title = `${loaderData.name} — ${loaderData.category} — GetPros.ai`;
    return {
      meta: [
        { title },
        { name: "description", content: `${loaderData.blurb} See typical GetPros pricing for ${loaderData.name.toLowerCase()} and get matched with a vetted local professional.` },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.blurb },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: loaderData.blurb },
      ],
    };
  },
  notFoundComponent: () => (
    <AppShell>
      <div className="mx-auto max-w-md surface-card p-6 text-center">
        <h1 className="text-xl font-black">We don't offer that service yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Browse the catalog or show us the problem and we'll work out which service you need.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link to="/services" className="inline-flex rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
            Browse services
          </Link>
          <Link to="/snap" className="inline-flex rounded-full border border-border px-4 py-2 text-sm font-bold">
            Show GP
          </Link>
        </div>
      </div>
    </AppShell>
  ),
  component: ServicePage,
});

const PACKAGES: Record<string, Array<[string, string, number]>> = {
  cleaning: [["Studio / 1 bedroom", "Up to 1 bed, 1 bath", 1], ["2–3 bedrooms", "Most homes", 1.6], ["4+ bedrooms", "Large homes", 2.3]],
  _default: [["Small job", "Quick fix or a single item", 1], ["Standard job", "Most common scope", 1.45], ["Large job", "More time, parts or rooms", 2]],
};
const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

function ServicePage() {
  const params = Route.useParams();
  const { category, service } = getService(params.category, params.service)!;
  const img = serviceScene(category.slug, service.slug) ?? categoryScene(category.slug);
  const pkgs = PACKAGES[category.slug] ?? PACKAGES["_default"]!;
  const more = category.services.filter((x) => x.slug !== service.slug).slice(0, 3);
  const [savedLoc, setSavedLoc] = useState("");
  useEffect(() => setSavedLoc(recallLocation()), []);
  const bookSearch = { q: service.name, loc: savedLoc, pros: 1 } as never;

  return (
    <AppShell>
      <div className="pb-24 pt-1 md:pb-0 md:pt-4">
        <nav aria-label="Breadcrumb" className="mb-4 hidden text-sm text-muted-foreground sm:block md:mb-5">
          <Link to="/" className="hover:text-primary">Home</Link> / <Link to="/services" className="hover:text-primary">Services</Link> /{" "}
          <Link to="/services/$category" params={{ category: category.slug }} className="hover:text-primary">{category.name}</Link> / <span>{service.name}</span>
        </nav>
        <div className="grid items-start gap-6 md:gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex min-w-0 flex-col gap-5 md:gap-6">
            {img && (
              <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] border border-border md:aspect-[16/9] md:rounded-[20px]">
                <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            )}
            <div>
              <Link to="/services/$category" params={{ category: category.slug }} className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[12.5px] font-semibold text-muted-foreground md:mb-3">{category.name}</Link>
              <h1 className="text-[clamp(26px,4vw,42px)] font-extrabold leading-tight">{service.name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Clock className="h-[15px] w-[15px]" />{service.unit ?? "1–3 hrs"}</span>
                {service.licensed && <span className="flex items-center gap-1"><ShieldCheck className="h-[15px] w-[15px]" />Licensed pros where required</span>}
              </div>
              <p className="mt-3 text-[15.5px] leading-relaxed md:mt-4 md:text-[17px]">{service.blurb}</p>
            </div>
            <section id="book" className="gp-panel scroll-mt-24 p-4 md:p-6">
              <h2 className="mb-3 text-lg font-extrabold md:mb-4 md:text-xl">Choose a package</h2>
              <ul className="flex flex-col gap-3">
                {pkgs.map(([name, sub, mult]) => (
                  <li key={name}>
                    <Link to="/search" search={bookSearch} className="flex items-center justify-between gap-3 rounded-[12px] border border-border p-3.5 transition-colors hover:border-secondary md:p-4">
                      <div className="min-w-0"><b className="block text-[15px]">{name}</b><span className="text-[13px] text-muted-foreground md:text-sm">{sub}</span></div>
                      <b className="shrink-0 text-primary">from {usd(service.priceLow * mult)}</b>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Indicative prices. Your pro confirms the final price before work starts.</p>
            </section>
          </div>
          <aside className="gp-panel hidden flex-col gap-4 p-6 md:flex lg:sticky lg:top-28">
            <div className="text-sm text-muted-foreground">Typical price</div>
            <div className="text-3xl font-extrabold">{formatPrice(service.priceLow, service.priceHigh)}</div>
            <Link to="/search" search={bookSearch} className="gp-btn gp-btn-cta gp-btn-lg"><CalendarDays className="h-[18px] w-[18px]" />Book Now</Link>
            <Link to="/snap" className="gp-btn gp-btn-secondary"><Camera className="h-[17px] w-[17px]" />Not sure? Show GP</Link>
            <ul className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
              {["Verified, approved pros only", "Price breakdown before you pay", "Free cancellation 24h+ before"].map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{t}</li>
              ))}
            </ul>
          </aside>
        </div>
        {more.length > 0 && (
          <section className="mt-10 md:mt-14">
            <h2 className="mb-4 text-xl font-extrabold md:mb-5 md:text-2xl">More {category.name.toLowerCase()} services</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{more.map((x) => <ServiceCard key={x.slug} cat={category} sv={x} />)}</div>
          </section>
        )}
      </div>
      {/* Phone action bar, above the tab bar */}
      <div className="fixed inset-x-0 z-30 flex items-center gap-3 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur-md md:hidden" style={{ bottom: "calc(66px + env(safe-area-inset-bottom))" }}>
        <div className="min-w-0 flex-1 leading-tight">
          <span className="block text-[12px] text-muted-foreground">Typical price</span>
          <b className="text-[17px]">{formatPrice(service.priceLow, service.priceHigh)}</b>
        </div>
        <Link to="/search" search={bookSearch} className="gp-btn gp-btn-cta"><CalendarDays className="h-[17px] w-[17px]" />Book Now</Link>
      </div>
    </AppShell>
  );
}
