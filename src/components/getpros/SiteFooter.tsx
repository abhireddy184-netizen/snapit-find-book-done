import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";

type FLink = { label: string; to: string; params?: Record<string, string>; search?: Record<string, unknown>; href?: string };

const COLS: Array<{ title: string; links: FLink[] }> = [
  {
    title: "Services",
    links: [
      { label: "Cleaning", to: "/services/$category", params: { category: "cleaning" } },
      { label: "Plumbing", to: "/services/$category", params: { category: "plumbing" } },
      { label: "Electrical", to: "/services/$category", params: { category: "electrical" } },
      { label: "HVAC & AC", to: "/services/$category", params: { category: "hvac" } },
      { label: "All services", to: "/services" },
    ],
  },
  {
    title: "Customers",
    links: [
      { label: "Show GP", to: "/snap" },
      { label: "Categories", to: "/categories" },
      { label: "How it works", to: "/how-it-works" },
      { label: "FAQ", to: "/faq" },
    ],
  },
  {
    title: "Pros",
    links: [
      { label: "Join as a Pro", to: "/pro/register" },
      { label: "Pro log in", to: "/pro/login" },
    ],
  },
];

/** Footer matched to the GetPros web app: midnight navy, wordmark + three link columns, legal strip. */
export function Footer() {
  const { user, profile } = useAuth();
  const proLinks: FLink[] = user && isProAccount(profile)
    ? [{ label: "Pro dashboard", to: "/provider-dashboard", search: { tab: undefined } }]
    : COLS.find((column) => column.title === "Pros")?.links ?? [];
  return (
    <footer className="mt-8 bg-[#061436] text-white md:mt-20">
      <div className="gp-wrap grid grid-cols-3 gap-x-3 gap-y-5 py-7 sm:gap-x-6 md:grid-cols-[1.3fr_repeat(3,1fr)] md:gap-10 md:py-14">
        <div className="col-span-3 flex items-center justify-between gap-3 md:col-span-1 md:flex-col md:items-start md:justify-start md:gap-4">
          <Logo onColor />
          <p className="hidden max-w-xs text-sm text-white/70 md:block">
            Show us the problem. Our AI understands it and connects you with the right verified professional.
          </p>
          <p className="text-xs text-white/50">English &amp; Español</p>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title} className="min-w-0">
            <h3 className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-[#2cd8d3] md:mb-3 md:text-sm">{c.title}</h3>
            <ul className="flex flex-col text-[13px] text-white/80 md:gap-2 md:text-sm">
              {(c.title === "Pros" ? proLinks : c.links).map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to as "/"}
                    {...(l.params ? { params: l.params as never } : {})}
                    {...(l.search ? { search: l.search as never } : {})}
                    className="block py-1 leading-snug hover:text-white md:py-0"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="gp-wrap flex flex-col gap-1 py-3.5 text-[11.5px] text-white/55 sm:flex-row sm:items-center sm:justify-between md:py-5 md:text-xs">
          <span>
            © {new Date().getFullYear()} GetPros.ai. All rights reserved. ·{" "}
            <Link to="/privacy" className="hover:text-white">Privacy</Link> ·{" "}
            <Link to="/terms" className="hover:text-white">Terms</Link>
          </span>
          <span>Danger to people or property? Call 911 first.</span>
        </div>
      </div>
      {/* room for the phone tab bar */}
      <div className="h-[calc(72px+env(safe-area-inset-bottom))] md:hidden" aria-hidden="true" />
    </footer>
  );
}
