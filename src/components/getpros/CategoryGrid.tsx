import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { catalog, TOTAL_SERVICES } from "@/lib/catalog";

import plumbing from "@/assets/scenes/plumbing.jpg";
import electricalAsset from "@/assets/scenes/electrical.webp.asset.json";
import hvacAsset from "@/assets/scenes/hvac.webp.asset.json";
import cleaningAsset from "@/assets/scenes/cleaning.webp.asset.json";
import handymanAsset from "@/assets/scenes/handyman.webp.asset.json";
import appliancesAsset from "@/assets/scenes/appliances.webp.asset.json";
import pest from "@/assets/scenes/pest-control.jpg";
import lawnAsset from "@/assets/scenes/lawn.webp.asset.json";
import painting from "@/assets/scenes/painting.jpg";
import roofing from "@/assets/scenes/roofing.jpg";
import moving from "@/assets/scenes/moving.jpg";
import junk from "@/assets/scenes/junk-removal.jpg";
import garage from "@/assets/scenes/garage.jpg";
import beautyAsset from "@/assets/scenes/hair.webp.asset.json";
import tvMounting from "@/assets/scenes/tv-mounting.jpg";
import flooring from "@/assets/scenes/flooring.jpg";
import smartHome from "@/assets/scenes/smart-home.jpg";
import exteriorCleaning from "@/assets/scenes/exterior-cleaning.jpg";

/** Categories US homeowners book most, shown first (the rest are one tap away under "See all"). */
const HIGH_DEMAND: Array<{ slug: string; img: string }> = [
  { slug: "plumbing", img: plumbing },
  { slug: "electrical", img: electricalAsset.url },
  { slug: "hvac", img: hvacAsset.url },
  { slug: "cleaning", img: cleaningAsset.url },
  { slug: "handyman", img: handymanAsset.url },
  { slug: "appliances", img: appliancesAsset.url },
  { slug: "pest-control", img: pest },
  { slug: "lawn-outdoor", img: lawnAsset.url },
  { slug: "painting", img: painting },
  { slug: "roofing-exterior", img: roofing },
  { slug: "moving", img: moving },
  { slug: "junk-removal", img: junk },
  { slug: "garage", img: garage },
  { slug: "beauty-at-home", img: beautyAsset.url },
  { slug: "mounting-installation", img: tvMounting },
  { slug: "flooring", img: flooring },
  { slug: "smart-home", img: smartHome },
  { slug: "exterior-cleaning", img: exteriorCleaning },
];

/**
 * "Browse by category" — round photo tiles, exactly three rows at every width:
 * 4 cols x 3 on phones (12), 3 x 3 on small tablets (9), 4 x 3 on laptops (12), 6 x 3 on wide screens (18).
 */
export function CategoryGrid() {
  const tiles = HIGH_DEMAND.map((t) => ({ ...t, cat: catalog.find((c) => c.slug === t.slug) })).filter((t) => t.cat);
  return (
    <section id="services" className="mt-9 scroll-mt-24 md:mt-14">
      <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
        <div className="min-w-0">
          <p className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary">
            <span className="h-1.5 w-5 rounded-full" style={{ background: "linear-gradient(135deg,#1b387b,#006199 55%,#00959b)" }} />
            Categories
          </p>
          <h2 className="text-[clamp(1.5rem,3vw,2.25rem)] font-extrabold leading-tight tracking-tight">Browse by category</h2>
          <p className="mt-1.5 text-sm text-muted-foreground md:text-base">{catalog.length} categories · {TOTAL_SERVICES} services from verified pros</p>
        </div>
        <Link to="/services" className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:underline">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
        {tiles.map((t, i) => (
          <div key={t.slug} className={i >= 12 ? "hidden xl:block" : i >= 9 ? "sm:hidden lg:block" : undefined}>
            <Link
              to="/services/$category"
              params={{ category: t.slug }}
              className="group flex flex-col items-center gap-2 text-center"
            >
              <span className="relative block aspect-square w-full max-w-[132px] overflow-hidden rounded-full ring-2 ring-white shadow-[0_10px_24px_-14px_rgba(18,44,107,.6)] transition-transform duration-300 group-hover:-translate-y-0.5 dark:ring-white/10">
                <img src={t.img} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </span>
              <span className="line-clamp-2 text-[12px] font-bold leading-tight text-foreground sm:text-sm">{t.cat!.name}</span>
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-center">
        <Link to="/services" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-bold text-foreground shadow-sm hover:bg-muted">
          See all {catalog.length} categories · {TOTAL_SERVICES} services <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
