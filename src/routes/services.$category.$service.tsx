import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Camera, CheckCircle2, ShieldCheck, Clock, Info, ChevronRight, ChevronDown } from "lucide-react";
import { AppShell } from "@/components/getpros/AppShell";
import { getService, serviceEligibility, formatPrice, providerPoolFor } from "@/lib/catalog";
import { recallLocation } from "@/lib/search-intent";
import { serviceScene } from "@/lib/scenes";
import { providers } from "@/lib/demo-data";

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

const BRAND_GRAD = "linear-gradient(120deg, #2453c9 0%, #0a7fc0 50%, #00a8ad 100%)";

function ServicePage() {
  const params = Route.useParams();
  const { category, service } = getService(params.category, params.service)!;
  const { market, licenseRequired } = serviceEligibility(category.slug);
  const needsLicense = licenseRequired && service.licensed;
  const pool = providerPoolFor(category.slug);
  const matched = providers.filter((p) => p.category === pool).slice(0, 3);
  const Icon = category.icon;
  const scene = serviceScene(category.slug, service.slug);
  const price = formatPrice(service.priceLow, service.priceHigh);
  const [savedLoc, setSavedLoc] = useState("");
  useEffect(() => setSavedLoc(recallLocation()), []);

  return (
    <AppShell>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 pt-4 text-xs text-muted-foreground">
        <Link to="/services" className="hover:text-foreground">All services</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/services/$category" params={{ category: category.slug }} className="hover:text-foreground">{category.name}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-foreground">{service.name}</span>
      </nav>

      {/* Photo hero */}
      <section className="relative mt-3 overflow-hidden rounded-[24px] shadow-[0_30px_60px_-30px_rgba(6,20,54,.6)] md:rounded-[28px]" style={{ background: "#061436" }}>
        <div className="relative min-h-[300px] md:min-h-[380px]">
          {scene && <img src={scene} alt={`${service.name} being carried out by a professional`} loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 md:hidden" style={{ background: "linear-gradient(180deg, rgba(6,20,54,.2) 0%, rgba(4,12,34,.92) 100%)" }} />
          <div className="absolute inset-0 hidden md:block" style={{ background: "linear-gradient(90deg, rgba(4,14,40,.92) 0%, rgba(6,20,54,.7) 40%, rgba(6,20,54,.1) 80%)" }} />
          <div className="relative flex min-h-[300px] flex-col justify-end gap-3 p-5 text-white sm:p-8 md:min-h-[380px] md:max-w-[640px] md:justify-center md:p-12">
            <span className="inline-flex items-center gap-2 self-start rounded-full border border-white/20 bg-black/25 py-1 pl-1 pr-3 text-[12.5px] font-semibold backdrop-blur-md">
              <span className="grid h-[22px] w-[22px] place-items-center rounded-full" style={{ background: BRAND_GRAD }}><Icon className="h-3 w-3" /></span>
              {category.name}
            </span>
            <h1 className="text-[clamp(28px,5.5vw,52px)] font-extrabold leading-[1.05] tracking-[-0.03em]">{service.name}</h1>
            <p className="max-w-md text-[14.5px] leading-relaxed text-white/85 md:text-[17px]">{service.blurb}</p>
            <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
              <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur">From <span style={{ color: "#6ff2ea" }}>{price}</span></span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur"><Clock className="h-3.5 w-3.5" /> Single visit</span>
              {needsLicense && <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur"><ShieldCheck className="h-3.5 w-3.5" /> Licensed pros</span>}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Card title="What's typically included">
            <ul className="grid gap-2.5 text-sm sm:grid-cols-2">
              {[
                `On-site assessment of the ${service.name.toLowerCase()} request`,
                "Upfront quote against one standardized job scope",
                "Work completed with materials and clean-up",
                "Before & after photos kept in your job record",
              ].map((li) => (
                <li key={li} className="flex gap-2.5 rounded-xl bg-muted/50 p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00a8ad]" />
                  <span className="text-foreground/90">{li}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="How it works">
            <ol className="grid gap-3 sm:grid-cols-3">
              {[
                ["Show GP", "Snap a photo or describe the job."],
                ["Get matched", "A verified local pro confirms the quote."],
                ["Done right", "Pay securely after the work is complete."],
              ].map(([t, d], i) => (
                <li key={t} className="rounded-xl border border-border p-3">
                  <span className="grid h-7 w-7 place-items-center rounded-full text-xs font-extrabold text-white" style={{ background: BRAND_GRAD }}>{i + 1}</span>
                  <div className="mt-2 text-sm font-extrabold">{t}</div>
                  <p className="text-xs text-muted-foreground">{d}</p>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="Common questions">
            <div className="divide-y divide-border text-sm">
              <Faq q={`How much does ${service.name.toLowerCase()} cost?`} a={`Most ${market.name} jobs land between ${price}${service.unit ? ` ${service.unit}` : ""}. Your pro confirms the final price after seeing the job — GetPros never invents a price without enough information.`} />
              <Faq q="How fast can someone come out?" a="Availability depends on your area and how many GetPros pros are onboarded there. Urgent issues can be flagged through emergency dispatch." />
              <Faq q="Do I need a photo?" a="No. You can simply describe the job. A photo or short video usually gets you a sharper match, but text alone works fine on desktop." />
              {needsLicense && (
                <Faq q="Could this work need a licensed professional?" a="Local licensing or qualification requirements may apply depending on the job and location. GetPros should match regulated work only to appropriately qualified providers where required by local law." />
              )}
            </div>
          </Card>
        </div>

        <aside aria-label="Pricing and providers" className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="overflow-hidden rounded-[20px] border border-border bg-card shadow-[0_16px_36px_-22px_rgba(18,44,107,.55)]">
            <div className="h-1.5" style={{ background: BRAND_GRAD }} />
            <div className="p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Typical price guidance</div>
              <div className="mt-1 text-3xl font-extrabold tracking-tight text-[#0a7fc0] dark:text-[#6ff2ea]">{price}</div>
              <div className="text-xs text-muted-foreground">{service.unit ?? "typical job total"} · {market.currency}</div>
              <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-[#00a8ad]" /> Most visits complete in a single appointment</div>
                {needsLicense && <div className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-[#00a8ad]" /> License/qualification checks where required</div>}
                {category.slug === "beauty-at-home" && (
                  <div className="flex items-start gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00a8ad]" /> At-home beauty availability varies by state/local rules and provider licensing.</div>
                )}
                <div className="flex items-start gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00a8ad]" /> Guidance only — the real quote comes from your pro.</div>
              </div>
              <Link to="/snap" className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold text-white shadow-elevated transition-transform hover:scale-[1.01]" style={{ background: BRAND_GRAD }}>
                <Camera className="h-4 w-4" /> Show GP the problem
              </Link>
              <Link to="/search" search={{ q: service.name, loc: savedLoc, pros: 1 } as never}
                className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">
                {savedLoc ? `Browse pros in ${savedLoc}` : `Browse ${service.name} pros`} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="rounded-[20px] border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold">Providers</div>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Sample profiles</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Example listings shown while GetPros onboards verified pros in your area.</p>
            <div className="mt-3 space-y-2">
              {matched.map((p) => (
                <Link key={p.id} to="/provider/$id" params={{ id: p.id }} className="flex items-center gap-3 rounded-2xl border border-border/60 px-3 py-2 text-sm hover:bg-muted">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold text-white" style={{ background: BRAND_GRAD }}>{p.business.charAt(0)}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.business}</span>
                  <span className="text-[11px] text-muted-foreground">Example</span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight">More {category.name.toLowerCase()} services</h2>
          <Link to="/services/$category" params={{ category: category.slug }} className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-[#0a7fc0] hover:underline">View all <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {category.services.filter((x) => x.slug !== service.slug).slice(0, 6).map((sv) => (
            <Link key={sv.slug} to="/services/$category/$service" params={{ category: category.slug, service: sv.slug }}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#0a7fc0]/40 hover:shadow-elevated">
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold">{sv.name}</div>
                <div className="mt-0.5 text-xs font-bold text-[#0a7fc0] dark:text-[#6ff2ea]">{formatPrice(sv.priceLow, sv.priceHigh)}</div>
              </div>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted transition-transform group-hover:translate-x-0.5"><ArrowRight className="h-4 w-4" /></span>
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[20px] border border-border bg-card p-5 shadow-sm">
      <h2 className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-muted-foreground">{title}</h2>
      {children}
    </div>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <details className="group py-3 first:pt-0 last:pb-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
        {q}
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <p className="mt-2 text-muted-foreground">{a}</p>
    </details>
  );
}
