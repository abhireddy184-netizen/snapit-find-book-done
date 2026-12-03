import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { User, CalendarDays, ClipboardList, Bookmark, MessageCircle, LogOut, ChevronLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";

export const ACCOUNT_LINKS = [
  { to: "/profile", label: "My profile", icon: User },
  { to: "/bookings", label: "My bookings", icon: CalendarDays },
  { to: "/dashboard", label: "Jobs & requests", icon: ClipboardList },
  { to: "/dashboard?tab=saved", label: "Saved pros", icon: Bookmark },
  { to: "/dashboard?tab=messages", label: "Messages", icon: MessageCircle },
] as const;

export const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";

/**
 * Account area frame matched to the GetPros web app (/account):
 * - Phones: /profile is a full-screen hub; other pages get an app-style back bar.
 * - Desktop (lg+): profile banner on sub-pages, sidebar menu left, page right.
 */
export function AccountFrame({ title, hub = false, children }: { title: string; hub?: boolean; children: ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const href = useRouterState({ select: (s) => s.location.href });
  const path = useRouterState({ select: (s) => s.location.pathname });
  const name = profile?.full_name || user?.email || "Your account";
  const active = (to: string) => (to.includes("?") ? href.endsWith(to) : path === to && !href.includes("tab="));
  return (
    <div className="pb-10 lg:pt-4">
      {!hub && (
        <div className="gpb-bleed sticky top-16 z-30 -mt-4 mb-4 border-b border-white/70 bg-[color-mix(in_srgb,var(--background)_82%,transparent)] backdrop-blur-xl md:-mt-6 lg:hidden">
          <div className="gp-wrap flex h-14 items-center gap-2">
            <Link to="/profile" aria-label="Back to profile" className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted"><ChevronLeft className="h-5 w-5" /></Link>
            <h1 className="min-w-0 truncate text-[18px] font-extrabold">{title}</h1>
          </div>
        </div>
      )}

      {!hub && (
        <section className="relative mb-8 hidden overflow-hidden rounded-[24px] bg-[#061436] p-7 text-white lg:block">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(0,168,173,.55),transparent_65%)]" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(36,83,201,.6),transparent_65%)]" />
          <div className="relative flex items-center gap-4">
            <span className="gp-bg-brand grid h-16 w-16 shrink-0 place-items-center rounded-full text-xl font-extrabold ring-4 ring-white/20">{initialsOf(name)}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-white/70">Welcome back</p>
              <p className="truncate text-[28px] font-extrabold tracking-[-0.02em]">{name}</p>
              {user?.email && <p className="truncate text-[13.5px] text-white/75">{user.email}</p>}
            </div>
            <Link to="/services" className="gp-btn gp-btn-cta shrink-0">Book a service</Link>
          </div>
        </section>
      )}

      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <nav aria-label="Account" className="gp-panel sticky top-28 hidden p-2 lg:block">
          {ACCOUNT_LINKS.map((l) => {
            const Icon = l.icon;
            const on = active(l.to);
            return (
              <a key={l.to} href={l.to} aria-current={on ? "page" : undefined}
                className={`flex min-h-[46px] items-center gap-2.5 rounded-[12px] px-3 text-[14.5px] font-semibold transition-colors ${on ? "gp-bg-brand text-white shadow-[0_10px_22px_-14px_rgba(18,44,107,.8)]" : "hover:bg-muted"}`}>
                <Icon className={`h-[17px] w-[17px] ${on ? "" : "text-secondary-strong"}`} />{l.label}
              </a>
            );
          })}
          <button type="button" onClick={() => void signOut().then(() => window.location.replace("/"))}
            className="mt-1 flex min-h-[46px] w-full items-center gap-2.5 rounded-[12px] border-t border-border px-3 text-[14.5px] font-semibold text-[#b2382e] hover:bg-[#fdecea]">
            <LogOut className="h-[17px] w-[17px]" />Log out
          </button>
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

/** Section title; hidden on phones where the back bar already shows it. */
export function AccountSectionHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="hidden text-[26px] font-extrabold tracking-[-0.02em] lg:block">{title}</h2>
        {sub && <p className="text-[14px] text-muted-foreground">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
