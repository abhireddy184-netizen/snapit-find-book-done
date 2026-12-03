import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Camera } from "lucide-react";
import { AppShell } from "@/components/getpros/AppShell";
import { catalog, getCategoryBySlug } from "@/lib/catalog";
import { categoryScene } from "@/lib/scenes";
import { ServiceCard, PriceNote } from "@/components/getpros/ServiceCards";

export const Route = createFileRoute("/services/$category/")({
  loader: ({ params }) => {
    const category = getCategoryBySlug(params.category);
    if (!category) throw notFound();
    return { name: category.name, tagline: category.tagline, slug: category.slug };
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
    const base = loaderData.name.replace(/\s+Services?$/i, "");
    const title = `${base} Services — GetPros.ai`;
    return {
      meta: [
        { title },
        { name: "description", content: `${loaderData.tagline} Compare GetPros ${loaderData.name.toLowerCase()} sub-services, typical pricing and local professionals.` },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.tagline },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: loaderData.tagline },
      ],
    };
  },
  notFoundComponent: () => (
    <AppShell>
      <div className="mx-auto max-w-md surface-card p-6 text-center">
        <h1 className="text-xl font-black">We don't have that category</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The link may be out of date. Browse all 32 GetPros categories to find the service you need.
        </p>
        <Link to="/services" className="mt-4 inline-flex rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
          Browse all services
        </Link>
      </div>
    </AppShell>
  ),
  component: CategoryPage,
});

function CategoryPage() {
  const { category: slug } = Route.useParams();
  const category = getCategoryBySlug(slug)!;
  const Icon = category.icon;
  const hero = categoryScene(slug);
  return (
    <AppShell>
      <section className="pt-1 md:pt-2">
        <nav aria-label="Breadcrumb" className="mb-3 hidden text-sm text-muted-foreground sm:block">
          <Link to="/" className="hover:text-primary">Home</Link> / <Link to="/services" className="hover:text-primary">Services</Link> / <span>{category.name}</span>
        </nav>
        <div className="relative isolate overflow-hidden rounded-[24px] bg-[#061436] text-white shadow-[0_30px_60px_-30px_rgba(6,20,54,.6)] md:rounded-[28px]">
          {hero && <img src={hero} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
          <div className="absolute inset-0 -z-10" style={{ background: "linear-gradient(90deg, rgba(4,14,40,.92) 0%, rgba(6,20,54,.7) 45%, rgba(6,20,54,.2) 100%)" }} />
          <div className="flex min-h-[260px] max-w-2xl flex-col justify-end gap-3 p-5 sm:p-8 md:min-h-[340px] md:justify-center md:gap-4 md:p-12">
            <span className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-white/25 bg-[rgba(12,22,48,.34)] backdrop-blur-md"><Icon className="h-6 w-6" /></span>
            <h1 className="text-[clamp(28px,4.6vw,50px)] font-extrabold leading-[1.06] tracking-[-0.035em]">{category.name}</h1>
            <p className="max-w-xl text-[14.5px] text-white/85 md:text-[17px]">{category.tagline} {category.services.length} services from verified pros.</p>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/snap" className="gp-btn gp-btn-cta"><Camera className="h-[18px] w-[18px]" />Not sure? Show GP</Link>
              <a href="#list" className="gp-btn border-white/35 bg-white/15 text-white backdrop-blur-md hover:bg-white/25">See services</a>
            </div>
          </div>
        </div>
      </section>

      <nav aria-label="Other categories" className="gpb-bleed sticky top-16 z-30 mt-5 border-y border-white/70 bg-[color-mix(in_srgb,var(--background)_78%,transparent)] backdrop-blur-xl lg:top-[72px]">
        <div className="gp-wrap">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] md:-mx-6 md:px-6">
            <Link to="/services" className="gp-chip">All</Link>
            {catalog.map((x) => (
              <Link key={x.slug} to="/services/$category" params={{ category: x.slug }} aria-current={x.slug === slug ? "true" : undefined} className="gp-chip">{x.name}</Link>
            ))}
          </div>
        </div>
      </nav>

      <section id="list" className="scroll-mt-32 py-6 md:py-10">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:gap-6">
          {category.services.map((sv, i) => <ServiceCard key={sv.slug} cat={category} sv={sv} priority={i < 3} />)}
        </div>
        <div className="mt-8"><PriceNote /></div>
      </section>
    </AppShell>
  );
}
