import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { GpaMark } from "./GpaMark";

const TABS = [
  { to: "/admin/providers", label: "Approve pros" },
  { to: "/admin/proconnect", label: "ProConnect" },
  { to: "/admin/provider-docs-demo", label: "Docs preview" },
] as const;

/** Shared admin banner in the GetPros navy-teal look, with section tabs. */
export function AdminHeader({ title, subtitle, badges }: { title: string; subtitle?: string; badges?: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="overflow-hidden rounded-[22px] text-white shadow-[0_24px_50px_-30px_rgba(6,20,54,.7)]" style={{ background: "radial-gradient(60% 120% at 100% 0%, rgba(0,168,173,.35) 0, transparent 60%), linear-gradient(135deg,#061436 0%,#1b387b 55%,#006199 100%)" }}>
      <div className="flex items-start gap-3 p-5 md:p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl" style={{ background: "linear-gradient(120deg,#2453c9,#0a7fc0 50%,#00a8ad)" }}>
          <GpaMark className="w-7" accent="#6ff2ea" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/70">GetPros Admin</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
            {badges}
          </div>
          {subtitle && <p className="mt-1 text-sm text-white/80">{subtitle}</p>}
        </div>
      </div>
      <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto border-t border-white/10 bg-black/15 px-3 py-2 [scrollbar-width:none]">
        {TABS.map((t) => {
          const on = path.startsWith(t.to);
          return (
            <Link key={t.to} to={t.to} aria-current={on ? "page" : undefined}
              className={`min-h-10 shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition-colors ${on ? "bg-white text-[#1b387b]" : "text-white/85 hover:bg-white/10"}`}>
              {t.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
