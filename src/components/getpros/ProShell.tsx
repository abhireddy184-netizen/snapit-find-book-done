import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Briefcase, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Wordmark } from "./Logo";
import { useAuth } from "@/lib/auth";

/** Pro-only chrome: no customer search, service navigation, booking tabs or recruitment modal. */
export function ProShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    await navigate({ to: "/pro/login", replace: true });
  }

  return (
    <div className="gp-page-wash min-h-dvh text-foreground antialiased">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-background">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-xl">
        <div className="gp-wrap flex h-16 items-center gap-3 lg:h-[72px]">
          {user ? (
            <Link to="/provider-dashboard" search={{ tab: undefined }} aria-label="GetPros Pro dashboard" className="flex min-w-0 items-center gap-3">
              <Wordmark size={25} />
              <span className="hidden rounded-full bg-secondary/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-secondary-strong sm:inline-flex">Partner</span>
            </Link>
          ) : (
            <Link to="/pro/register" search={{}} aria-label="GetPros Pro registration" className="flex min-w-0 items-center gap-3">
              <Wordmark size={25} />
              <span className="hidden rounded-full bg-secondary/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-secondary-strong sm:inline-flex">Partner</span>
            </Link>
          )}
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <button type="button" onClick={() => void handleSignOut()} className="gp-btn gp-btn-secondary gp-btn-sm min-h-11" aria-label="Log out of Pro account">
                <LogOut className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Log out</span>
              </button>
            ) : pathname === "/pro/login" ? (
              <Link to="/pro/register" search={{}} className="gp-btn gp-btn-cta gp-btn-sm min-h-11">
                <Briefcase className="h-4 w-4" aria-hidden /> Join as a Pro
              </Link>
            ) : (
              <Link to="/pro/login" search={{}} className="gp-btn gp-btn-secondary gp-btn-sm min-h-11">Pro sign in</Link>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="gpb-shell pb-6 pt-4 md:pt-6">{children}</main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        <div className="gp-wrap flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <span>GetPros Partners</span>
          <Link to="/privacy" className="font-semibold hover:text-foreground">Privacy</Link>
          <Link to="/terms" className="font-semibold hover:text-foreground">Terms</Link>
        </div>
      </footer>
    </div>
  );
}
