import { Link } from "@tanstack/react-router";
import { Bell, Clock } from "lucide-react";
import { formatPrice, type MasterCategory, type SubService } from "@/lib/catalog";
import { setPreferredLanguage, usePreferredLanguage } from "@/lib/language-preference";
import { categoryScene, serviceScene } from "@/lib/scenes";
import { cn } from "@/lib/utils";

/** Starting price as "$95" (first part of the range). */
export const fromPrice = (sv: SubService) => formatPrice(sv.priceLow, sv.priceLow).split(/[–-]/)[0]!.trim();
export const serviceImg = (cat: MasterCategory, sv: SubService) => serviceScene(cat.slug, sv.slug) ?? categoryScene(cat.slug);
export const durLabel = (sv: SubService) => sv.unit ?? "1–3 hrs";

/** Glass service card matched to the GetPros web app (photo top, details, coming-soon and pro actions). */
export function ServiceCard({ cat, sv, priority }: { cat: MasterCategory; sv: SubService; priority?: boolean }) {
  const Icon = cat.icon;
  const img = serviceImg(cat, sv);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-white/80 bg-white/75 shadow-[0_1px_2px_rgba(25,35,53,.04),0_10px_28px_-16px_rgba(25,35,53,.16)] backdrop-blur-xl transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_2px_8px_-3px_rgba(25,35,53,.08),0_28px_56px_-24px_rgba(25,35,53,.22)] dark:border-white/10 dark:bg-card/80">
      <div className="relative m-2 mb-0 aspect-[16/10] overflow-hidden rounded-[14px] bg-muted">
        {img ? (
          <img src={img} alt="" loading={priority ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.07]" />
        ) : (
          <div className="gp-bg-brand flex h-full items-center justify-center text-white"><Icon className="h-10 w-10" /></div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(6,20,54,.55)] via-transparent to-transparent" />
        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[rgba(12,22,48,.34)] px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md">
          <Icon className="h-[13px] w-[13px]" />{cat.name}
        </span>
        {sv.featured && <span className="absolute right-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white" style={{ background: "linear-gradient(120deg,#5b3ee6,#9b34d6 55%,#d63c9b)" }}>Popular</span>}
        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-white/25 bg-[rgba(12,22,48,.34)] px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md">
          <Clock className="h-[13px] w-[13px]" />{durLabel(sv)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4 pt-3.5">
        <h3 className="mt-1 text-[17.5px] font-extrabold leading-snug tracking-[-0.015em] transition-colors group-hover:text-primary">
          <Link to="/services/$category/$service" params={{ category: cat.slug, service: sv.slug }} className="after:absolute after:inset-0 after:z-[1] after:content-[''] focus-visible:outline-none">{sv.name}</Link>
        </h3>
        <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">{sv.blurb}</p>
        <div className="mt-auto flex flex-col gap-3 border-t border-border/70 pt-3.5">
          <div className="leading-tight">
            <span className="block text-[11px] font-semibold uppercase tracking-[.08em] text-muted-foreground">Starting at</span>
            <b className="text-[20px] font-extrabold text-primary">{fromPrice(sv)}<span className="text-muted-foreground">*</span></b>
            <span className="ml-1 text-[12.5px] text-muted-foreground">up to {formatPrice(sv.priceHigh, sv.priceHigh).split(/[–-]/).pop()!.trim()}</span>
          </div>
          <ServiceBookingActions category={cat.slug} service={sv.slug} serviceName={sv.name} />
        </div>
      </div>
    </article>
  );
}

/** Customer waitlist stays on /order. The pro link sits beside it. */
export function ServiceBookingActions({
  category,
  service,
  serviceName,
  prominent = false,
}: {
  category: string;
  service: string;
  serviceName: string;
  prominent?: boolean;
}) {
  const { language } = usePreferredLanguage();
  const es = language === "es";
  const notify = es ? "Avísame (Próximamente)" : "Notify Me (Coming Soon)";
  const offer = es ? "¿Ofreces este servicio? Únete como Pro" : "Offer this service? Join as a Pro";
  const btn = cn(
    "relative z-[2] h-auto min-h-11 w-full whitespace-normal px-2.5 py-2 text-center leading-snug",
    prominent ? "text-[15px]" : "text-[12.5px] sm:text-[13px]",
  );
  return (
    <div className="relative z-[2] grid grid-cols-2 gap-2">
      <Link
        to="/order"
        search={{ category, service }}
        className={cn("gp-btn gp-btn-cta min-w-0", btn)}
        aria-label={es ? `Avísame cuando ${serviceName} esté disponible (próximamente)` : `Notify me when ${serviceName} is available (coming soon)`}
      >
        <Bell className="h-4 w-4 shrink-0" aria-hidden />
        <span className="min-w-0">{notify}</span>
      </Link>
      <Link
        to="/pro/register"
        search={{ lang: language }}
        onClick={() => setPreferredLanguage(language)}
        data-analytics-id="provider_signup_cta"
        data-analytics-location="service_card"
        className={cn("gp-btn gp-btn-secondary", btn)}
        aria-label={es ? `¿Ofreces ${serviceName}? Únete como Pro` : `Offer ${serviceName}? Join as a Pro`}
      >
        <span>{offer}</span>
      </Link>
    </div>
  );
}

export function PriceNote() {
  return <p className="text-xs text-muted-foreground">* Indicative range. Your pro confirms the final price before any work starts.</p>;
}
