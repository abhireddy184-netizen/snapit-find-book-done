import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Home, Search, CalendarDays, User, Camera, ShieldAlert, LogOut, LayoutDashboard, Menu, LayoutGrid, ArrowRight, Wrench, Wallet, Briefcase, MessageCircle } from "lucide-react";
import { Logo } from "./Logo";
import { GpaMark } from "./GpaMark";
import { Footer } from "./SiteFooter";
import { SupportChat } from "./SupportChat";
import { FloatingProCta } from "./FloatingProCta";
import { LocationGate } from "./LocationPicker";
import { ThemeToggle } from "@/lib/theme";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";
import { setPreferredLanguage, usePreferredLanguage } from "@/lib/language-preference";
import { isHomePath } from "@/lib/promo-language";
import { PROMO_UI_COPY } from "@/lib/home-hero-copy";
import { PromoFade } from "./PromoFade";
import { PromoLanguageProvider, usePromoLanguage } from "./PromoLanguage";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function AppShell({ children, hideBottomNav = false }: { children: ReactNode; hideBottomNav?: boolean }) {
  return (
    <PromoLanguageProvider>
    <div className="gp-page-wash min-h-dvh text-foreground antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-background"
      >
        Skip to content
      </a>
      <TopBar />
      <main
        id="main"
        className={cn(
          "gpb-shell pt-4 md:pt-6",
          hideBottomNav ? "pb-6" : "pb-6"
        )}
      >
        {children}
      </main>
      <Footer />

      {!hideBottomNav && <BottomNav />}
      <SupportChat />
      <LocationGate />

    </div>
    </PromoLanguageProvider>
  );
}

const PRO_ENTRY_HIDDEN_PREFIXES = [
  "/register", "/provider-interest", "/provider-setup", "/provider-dashboard", "/pro",
  "/admin", "/order", "/book", "/checkout", "/auth",
];

const NAV: Array<{ to: string; params?: Record<string, string>; label: string; match: (p: string) => boolean }> = [
  { to: "/", label: "Home", match: (p) => p === "/" },
  { to: "/services", label: "All Services", match: (p) => p === "/services" || p === "/services/" },
  { to: "/services/$category", params: { category: "cleaning" }, label: "Cleaning", match: (p) => p.startsWith("/services/cleaning") },
  { to: "/services/$category", params: { category: "plumbing" }, label: "Plumbing", match: (p) => p.startsWith("/services/plumbing") },
  { to: "/services/$category", params: { category: "electrical" }, label: "Electrical", match: (p) => p.startsWith("/services/electrical") },
  { to: "/services/$category", params: { category: "mounting-installation" }, label: "Installation", match: (p) => p.startsWith("/services/mounting-installation") },
];

/** Header matched to the GetPros web app: glass bar, wordmark, centered nav (xl), search, Become a Pro, round menu button. */
function TopBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, profile } = useAuth();
  const { language: siteLanguage } = usePreferredLanguage();
  const { language: promoLanguage } = usePromoLanguage();
  const homepage = isHomePath(pathname);
  const language = homepage ? promoLanguage : siteLanguage;
  const isPro = !!user && isProAccount(profile);
  const showProEntry = !isPro && !PRO_ENTRY_HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const joinLabel = homepage ? (
    <PromoFade language={language} en={PROMO_UI_COPY.joinPro.en} es={PROMO_UI_COPY.joinPro.es} inline />
  ) : language === "es" ? PROMO_UI_COPY.joinPro.es : PROMO_UI_COPY.joinPro.en;
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => setSearchOpen(false), [pathname]);
  return (
    <header className="sticky top-0 z-40 border-b border-white/60 bg-white/75 shadow-[0_6px_24px_-18px_rgba(18,44,107,.35)] backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:bg-background/80">
      <div className="gp-wrap flex h-16 items-center gap-3 lg:h-[72px]">
        <Logo wordmarkClassName="max-md:!text-[25px]" />
        <nav aria-label="Main" className="mx-auto hidden items-center gap-0.5 xl:flex">
          {NAV.map((n) => (
            <Link
              key={n.label}
              to={n.to as "/"}
              {...(n.params ? { params: n.params as never } : {})}
              className={cn(
                "whitespace-nowrap rounded-full px-2.5 py-2 text-[14px] font-semibold transition-colors 2xl:px-3 2xl:text-[14.5px]",
                n.match(pathname) ? "bg-muted text-primary" : "text-foreground hover:text-secondary-strong",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 xl:ml-0">
          <div className="relative hidden md:block">
            <button
              type="button"
              aria-label="Search services"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card hover:border-secondary"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            {searchOpen && (
              <div className="gp-panel gp-rise absolute right-0 top-[52px] w-[360px] p-3">
                <HeaderSearch />
              </div>
            )}
          </div>
          <div className="hidden md:flex md:items-center md:gap-2"><AuthNav /></div>
          {isPro ? (
            <Link to="/provider-dashboard" search={{ tab: undefined }} className="gp-btn gp-btn-brand gp-btn-sm hidden md:inline-flex md:min-h-[44px] md:px-5">
              <Briefcase className="h-4 w-4" aria-hidden /> Pro dashboard
            </Link>
          ) : showProEntry ? (
            <Link
              to="/pro/register"
              search={{ lang: language }}
              data-analytics-id="provider_signup_cta"
              data-analytics-location="header"
              className={cn("gp-btn gp-btn-cta gp-btn-sm md:min-h-[44px] md:px-5", user ? "hidden lg:inline-flex" : "hidden md:inline-flex")}
            >
              {joinLabel}
            </Link>
          ) : null}
          {showProEntry && !user && (
            <Link
              to="/pro/register"
              search={{ lang: language }}
              data-analytics-id="provider_signup_cta"
              data-analytics-location="mobile_header"
              className="gp-btn gp-btn-cta gp-btn-sm inline-flex min-h-11 shrink-0 px-3 text-[13px] md:hidden"
            >
              {joinLabel}
            </Link>
          )}
          <MobileMenu />
        </div>
      </div>
      {showProEntry && !user && (
        <nav aria-label="Pro recruitment languages" className="hidden md:block border-t border-secondary/10 bg-secondary/5">
          <div className="gp-wrap flex h-[30px] items-center justify-between gap-3 text-[10px] leading-none sm:justify-center sm:text-[11px]">
            <span className="whitespace-nowrap font-medium text-muted-foreground">No lead fees for Pros</span>
            <Link
              to="/pro/register"
              search={{ lang: "es" }}
              onClick={() => setPreferredLanguage("es")}
              className="flex min-h-[30px] items-center whitespace-nowrap py-1.5 font-semibold text-secondary-strong/80 hover:underline"
              aria-label="Regístrate como profesional en español"
            >
              Español: regístrate
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

function HeaderSearch({ onDone }: { onDone?: () => void }) {
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        window.location.assign(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/services");
        onDone?.();
      }}
      className="flex min-h-[44px] w-full items-center gap-2 rounded-full border border-border bg-card pl-4 pr-1 focus-within:border-secondary"
    >
      <Search className="h-[17px] w-[17px] text-muted-foreground" />
      <label htmlFor="hdr-q" className="sr-only">Search services</label>
      <input id="hdr-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      <button type="submit" className="gp-btn gp-btn-cta gp-btn-sm">Search</button>
    </form>
  );
}

function AuthNav() {
  const { user, profile, loading, signOut } = useAuth();

  if (loading) return <div className="h-9 w-24 animate-pulse rounded-full bg-muted" />;

  if (user) {
    const dashboardTo = isProAccount(profile) ? "/provider-dashboard" : "/dashboard";
    const isPro = isProAccount(profile);
    const initials = (profile?.full_name || user.email || "?")
      .split(" ")
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
    return (
      <>
        {!isPro && <Link
          to={dashboardTo}
          aria-label="Your dashboard"
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-1.5 md:px-3 py-2 text-sm font-semibold text-foreground hover:bg-muted"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full text-xs font-bold text-white" style={{ background: "var(--primary)" }}>
            {initials}
          </span>
          <span className="hidden md:inline">
            <LayoutDashboard className="mr-1 inline h-3.5 w-3.5" /> Dashboard
          </span>
        </Link>}
        <button
          onClick={() => void signOut().then(() => { window.location.replace("/"); })}
          aria-label="Log out"
          className="hidden items-center md:inline-flex gap-1.5 rounded-full border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden md:inline">Log out</span>
        </button>
      </>
    );
  }

  return (
    <Link
      to="/login"
      search={{ redirect: undefined }}
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground hover:border-secondary"
    >
      <User className="h-4 w-4" /> Sign in
    </Link>
  );
}

const PRO_LINKS = [
  { tab: "requests", label: "Find Jobs", icon: Wrench },
  { tab: "schedule", label: "My Jobs", icon: CalendarDays },
  { tab: "messages", label: "Messages", icon: MessageCircle },
  { tab: "work", label: "Manage Jobs", icon: Briefcase },
  { tab: "earnings", label: "My Earnings", icon: Wallet },
  { tab: "profile", label: "Pro Profile", icon: User },
] as const;

function MobileMenu() {
  const { user, profile, signOut } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const dashboardTo = isProAccount(profile) ? "/provider-dashboard" : "/dashboard";
  const isPro = !!user && isProAccount(profile);
  const { language: siteLanguage, chooseLanguage } = usePreferredLanguage();
  const { language: promoLanguage } = usePromoLanguage();
  const language = isHomePath(pathname) ? promoLanguage : siteLanguage;
  const [open, setOpen] = useState(false);
  const row = "flex min-h-[48px] items-center justify-between rounded-[12px] px-3 font-semibold";
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Open menu" className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card xl:hidden">
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-[min(360px,88vw)] flex-col gap-4 overflow-y-auto p-4">
        <SheetHeader className="flex-row items-center justify-between space-y-0 pr-10">
          <SheetTitle asChild><div><Logo onClick={() => setOpen(false)} /></div></SheetTitle>
        </SheetHeader>
        {!isPro && <HeaderSearch />}
        {!isPro && <nav aria-label="Menu" className="flex flex-col">
          {NAV.map((n) => (
            <SheetClose asChild key={n.label}>
              <Link to={n.to as "/"} {...(n.params ? { params: n.params as never } : {})} className={cn(row, n.match(pathname) && "bg-muted text-primary")}>
                {n.label}<ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </SheetClose>
          ))}
          <SheetClose asChild>
            <a href="/#how-it-works" className={row}>How It Works<ArrowRight className="h-4 w-4 text-muted-foreground" /></a>
          </SheetClose>
          <SheetClose asChild>
            <Link to="/emergency" className={cn(row, "text-destructive")}><span className="inline-flex items-center gap-2"><ShieldAlert className="h-4 w-4" /> Emergency</span><ArrowRight className="h-4 w-4" /></Link>
          </SheetClose>
        </nav>}
        <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4 pb-[env(safe-area-inset-bottom)]">
          {isPro ? (
            <nav aria-label="Pro" className="flex flex-col">
              {PRO_LINKS.map((l) => (
                <SheetClose asChild key={l.tab}>
                  <Link to="/provider-dashboard" search={{ tab: l.tab }} className={row}>
                    <span className="inline-flex items-center gap-2"><l.icon className="h-4 w-4" aria-hidden />{l.label}</span><ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                </SheetClose>
              ))}
            </nav>
          ) : (
            <>
              {!user && (
                <SheetClose asChild>
                  <Link
                    to="/pro/register"
                    search={{ lang: language }}
                    data-analytics-id="provider_signup_cta"
                    data-analytics-location="mobile_menu"
                    className="gp-btn gp-btn-cta"
                  >
                    <Briefcase className="h-4 w-4" aria-hidden />
                    {isHomePath(pathname) ? (
                      <PromoFade language={language} en={PROMO_UI_COPY.joinPro.en} es={PROMO_UI_COPY.joinPro.es} inline />
                    ) : language === "es" ? PROMO_UI_COPY.joinPro.es : PROMO_UI_COPY.joinPro.en}
                  </Link>
                </SheetClose>
              )}
              <SheetClose asChild>
                <Link to="/snap" className="gp-btn gp-btn-brand"><Camera className="h-4 w-4" /> Show GP the Problem</Link>
              </SheetClose>
            </>
          )}
          {user ? (
            <>
              <SheetClose asChild>
                <Link to={dashboardTo} className="gp-btn gp-btn-secondary"><LayoutDashboard className="h-4 w-4" /> {isPro ? "Pro dashboard" : "My account"}</Link>
              </SheetClose>
              <button type="button" onClick={() => void signOut().then(() => { window.location.replace("/"); })} className="gp-btn text-muted-foreground hover:bg-muted">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <SheetClose asChild>
                <Link to="/login" search={{ redirect: undefined }} className="gp-btn gp-btn-secondary">Sign in</Link>
              </SheetClose>
              <SheetClose asChild>
                <Link to="/register" search={{ redirect: undefined, role: undefined }} className="gp-btn gp-btn-secondary">Sign up</Link>
              </SheetClose>
            </div>
          )}
          <div className="flex min-h-11 items-center justify-between rounded-xl bg-muted/60 px-3">
            <span className="text-sm font-semibold">Language</span>
            <div role="group" aria-label="Language" className="inline-flex rounded-full bg-card p-0.5 text-[13px] font-semibold ring-1 ring-border">
              {(["en", "es"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  lang={l}
                  aria-pressed={siteLanguage === l}
                  onClick={() => chooseLanguage(l)}
                  className={cn("min-h-8 rounded-full px-3", siteLanguage === l ? "bg-secondary text-secondary-foreground" : "text-muted-foreground")}
                >
                  {l === "en" ? "English" : "Español"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex min-h-11 items-center justify-between rounded-xl bg-muted/60 px-3">
            <span className="text-sm font-semibold">Appearance</span>
            <ThemeToggle />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * True while a text field has focus — used to drop the floating bottom nav so
 * the on-screen keyboard never covers the composer's actions on mobile.
 */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const isField = (el: Element | null) =>
      !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable);
    const onFocus = (e: FocusEvent) => { if (isField(e.target as Element)) setOpen(true); };
    const onBlur = () => setOpen(false);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    return () => {
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
    };
  }, []);
  return open;
}

function FloatingProCtaWithKeyboard() {
  const keyboardOpen = useKeyboardOpen();
  return <FloatingProCta keyboardOpen={keyboardOpen} />;
}

function BottomNav() {
  const { user, profile } = useAuth();
  if (user && isProAccount(profile)) return <ProBottomNav />;
  return <CustomerBottomNav />;
}

/** Pro accounts get Pro tabs, never the customer booking tabs. */
function ProBottomNav() {
  const keyboardOpen = useKeyboardOpen();
  const items = [{ tab: undefined, label: "Dashboard", icon: LayoutDashboard }, ...PRO_LINKS.filter((l) => ["requests", "schedule", "messages", "profile"].includes(l.tab))];
  return (
    <nav
      aria-label="Main"
      aria-hidden={keyboardOpen}
      className={cn("fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 px-1 pt-1.5 backdrop-blur-md md:hidden", keyboardOpen && "pointer-events-none translate-y-full opacity-0")}
      style={{ paddingBottom: "calc(6px + env(safe-area-inset-bottom))", boxShadow: "0 -10px 28px -18px rgba(25,35,53,.3)" }}
    >
      {items.map((it) => (
        <Link key={it.label} to="/provider-dashboard" search={{ tab: it.tab }} className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-center text-[11px] font-semibold leading-tight text-muted-foreground">
          <it.icon className="h-[21px] w-[21px]" aria-hidden />
          {it.label}
        </Link>
      ))}
    </nav>
  );
}

function CustomerBottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const keyboardOpen = useKeyboardOpen();
  const { user } = useAuth();
  const left: Array<{ key: string; to: "/" | "/services"; label: string; icon: typeof Home }> = [
    { key: "home", to: "/", label: "Home", icon: Home },
    { key: "services", to: "/services", label: "Services", icon: LayoutGrid },
  ];
  const right: Array<{ key: string; to: "/bookings" | "/profile" | "/login"; label: string; icon: typeof Home }> = [
    { key: "bookings", to: "/bookings", label: "Bookings", icon: CalendarDays },
    user ? { key: "profile", to: "/profile", label: "Profile", icon: User } : { key: "login", to: "/login", label: "Log in", icon: User },
  ];
  const Tab = ({ it }: { it: { key: string; to: string; label: string; icon: typeof Home } }) => {
    const active = it.key === "home" ? pathname === "/" : pathname.startsWith(it.to) || (it.key === "login" && pathname.startsWith("/register"));
    const Icon = it.icon;
    return (
      <Link
        to={it.to as "/"}
        {...(it.to === "/login" ? { search: { redirect: undefined } } : {})}
        aria-current={active ? "page" : undefined}
        className={cn("flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11.5px] font-semibold", active ? "text-primary" : "text-muted-foreground")}
      >
        <Icon className="h-[21px] w-[21px]" />
        {it.label}
      </Link>
    );
  };
  return (
    <nav
      aria-label="Main"
      aria-hidden={keyboardOpen}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card/95 px-1 pt-1.5 backdrop-blur-md transition-all duration-200 md:hidden",
        keyboardOpen && "pointer-events-none translate-y-full opacity-0"
      )}
      style={{ paddingBottom: "calc(6px + env(safe-area-inset-bottom))", boxShadow: "0 -10px 28px -18px rgba(25,35,53,.3)" }}
    >
      {left.map((it) => <Tab key={it.key} it={it} />)}
      <Link
        to="/snap"
        onClick={(e) => {
          if (pathname === "/snap") { e.preventDefault(); window.dispatchEvent(new Event("getpros:recapture")); }
        }}
        aria-label="Show GP — camera diagnosis"
        className="flex flex-col items-center justify-end gap-0.5 text-[11.5px] font-bold text-primary"
      >
        <span
          className="-mt-6 grid h-[54px] w-[54px] place-items-center rounded-full transition-transform active:scale-90"
          style={{ background: "linear-gradient(135deg, #1b387b 0%, #006199 55%, #00959b 100%)", boxShadow: "0 0 0 3px var(--card), 0 6px 16px -6px rgba(18,44,107,.6)" }}
        >
          <GpaMark className="w-[34px]" accent="#6ff2ea" />
        </span>
        Show GP
      </Link>
      {right.map((it) => <Tab key={it.key} it={it} />)}
    </nav>
  );
}

export function GradientButton({
  children,
  onClick,
  className,
  type = "button",
  disabled = false,
  variant = "primary",
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  variant?: "primary" | "secondary" | "accent";
}) {
  const bg =
    variant === "secondary"
      ? "var(--gradient-secondary)"
      : variant === "accent"
      ? "var(--gradient-accent)"
      : "linear-gradient(120deg, #2453c9 0%, #0a7fc0 50%, #00a8ad 100%)";
  const glow =
    variant === "secondary"
      ? "0 16px 40px -12px color-mix(in oklab, var(--mint) 60%, transparent)"
      : variant === "accent"
      ? "0 16px 40px -12px color-mix(in oklab, var(--secondary) 65%, transparent)"
      : "0 10px 24px -12px rgba(10, 100, 180, .7)";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden rounded-full px-5 text-[15px] font-semibold text-white transition-[background-position,box-shadow,transform] duration-300 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55",
        className
      )}
      style={{ background: bg, boxShadow: glow }}
    >
      <span className="relative inline-flex items-center gap-2">
      {children}
      </span>
    </button>
  );
}

export function Avatar({ initials, gradient, size = 48 }: { initials: string; gradient: string; size?: number }) {
  return (
    <div
      className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-br text-white font-bold shadow-card ring-2 ring-white", gradient)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </div>
  );
}