import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ShieldCheck, PhoneCall, FileText, LogOut, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/lib/auth";

const NAV = [
  { to: "/admin/providers", label: "Partner approvals", icon: ShieldCheck },
  { to: "/admin/proconnect", label: "ProConnect leads", icon: PhoneCall },
  { to: "/admin/provider-docs-demo", label: "Docs preview", icon: FileText },
  { to: "/dashboard", label: "My account", icon: LayoutDashboard },
] as const;

/**
 * Admin frame matched to the GetPros admin app: desktop sidebar with section
 * links, phone sticky bar with scrolling section chips.
 */
export function AdminFrame({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { signOut } = useAuth();
  const current = NAV.find((n) => path.startsWith(n.to));
  return (
    <>
      <div className="gpb-bleed sticky top-16 z-30 -mt-4 mb-4 border-b border-white/70 bg-[color-mix(in_srgb,var(--background)_82%,transparent)] backdrop-blur-xl md:-mt-6 lg:hidden">
        <div className="gp-wrap flex h-12 items-center gap-2">
          <span className="gp-eyebrow !text-[11px]">Admin</span>
          <span className="min-w-0 truncate text-[16px] font-extrabold">· {current?.label ?? ""}</span>
        </div>
        <nav aria-label="Admin sections" className="gp-wrap flex gap-2 overflow-x-auto pb-2.5 [scrollbar-width:none]">
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <Link key={n.to} to={n.to} aria-current={path.startsWith(n.to) ? "true" : undefined} className="gp-chip !min-h-[36px] !px-3 !text-[13px]">
                <Icon className="h-3.5 w-3.5" />{n.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="grid min-w-0 items-start gap-8 pb-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:pt-4">
        <aside className="gp-panel sticky top-28 hidden p-2 lg:block">
          <p className="gp-eyebrow px-3 pb-2 pt-2">Admin</p>
          {NAV.map((n) => {
            const Icon = n.icon;
            const on = path.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} aria-current={on ? "page" : undefined}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-[12px] px-3 text-[14.5px] font-semibold transition-colors ${on ? "gp-bg-brand text-white shadow-[0_10px_22px_-14px_rgba(18,44,107,.8)]" : "hover:bg-muted"}`}>
                <Icon className={`h-[17px] w-[17px] ${on ? "" : "text-secondary-strong"}`} />{n.label}
              </Link>
            );
          })}
          <button type="button" onClick={() => void signOut().then(() => window.location.replace("/admin/login"))}
            className="mt-1 flex min-h-[44px] w-full items-center gap-2.5 rounded-[12px] border-t border-border px-3 text-[14.5px] font-semibold text-[#b2382e] hover:bg-[#fdecea]">
            <LogOut className="h-[17px] w-[17px]" />Log out
          </button>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}

/** Page title block used inside AdminFrame (matches the admin app's PageHead). */
export function AdminHeader({ title, subtitle, badges }: { title: string; subtitle?: string; badges?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[24px] font-extrabold tracking-[-0.02em] md:text-[30px]">{title}</h1>
          {badges}
        </div>
        {subtitle && <p className="text-[14px] text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}
