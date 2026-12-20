import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, CheckCircle2, ChevronRight, Loader2, MapPin, Receipt, ShieldCheck, CalendarDays, Clock } from "lucide-react";
import { AppShell } from "@/components/getpros/AppShell";
import { CardStep } from "@/components/getpros/CardStep";
import { BookingReceipt } from "@/components/getpros/BookingReceipt";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";
import { catalog, getService } from "@/lib/catalog";
import { formatCents } from "@/lib/pricing";
import { isPackageId, orderDates, orderEstimate, packagesFor, packagePriceDollars, TIME_WINDOWS, type PackageId, type TimeWindow } from "@/lib/order-packages";
import { startServiceOrder, confirmServiceOrder, type PlacedOrder } from "@/lib/orders.functions";
import { listMyAddresses, locationFromZip, setActiveLocation, useActiveLocation, type SavedAddress } from "@/lib/customer-location";
import { serviceScene, categoryScene } from "@/lib/scenes";
import { supabase } from "@/integrations/supabase/client";
import { EarlyAccessGate, LaunchModal } from "@/components/getpros/LaunchModal";
import { checkServiceAvailability, getLaunchMode } from "@/lib/launch.functions";
import { useLaunchMode } from "@/lib/use-launch-mode";

type OrderSearch = { category?: string; service?: string; package?: string; job?: string };

export const Route = createFileRoute("/order")({
  validateSearch: (s: Record<string, unknown>): OrderSearch => ({
    ...(typeof s["category"] === "string" ? { category: s["category"] as string } : {}),
    ...(typeof s["service"] === "string" ? { service: s["service"] as string } : {}),
    ...(typeof s["package"] === "string" ? { package: s["package"] as string } : {}),
    ...(typeof s["job"] === "string" ? { job: s["job"] as string } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Order a service — GetPros.ai" },
      { name: "description", content: "Pick a job size, choose a time and place your GetPros order anywhere in the US. No charge until the job is done." },
      { property: "og:title", content: "Order a service — GetPros.ai" },
      { property: "og:description", content: "Small, standard or large — order in a minute. No charge until the job is done." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderGate,
});

const DRAFT_KEY = "getpros:order-draft";
type Draft = {
  category: string; service: string; pkg: PackageId; street: string; unit: string; city: string; state: string; zip: string;
  date: string; window: TimeWindow; details: string; phone: string;
};
const STEPS = ["Job size", "Where & when", "Review & pay"];

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function dayChip(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return {
    wd: d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
    day: d.toLocaleDateString("en-US", { day: "numeric", timeZone: "UTC" }),
    mon: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
  };
}
function longDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}
function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function OrderGate() {
  const search = Route.useSearch();
  const { user, profile, loading: authLoading } = useAuth();
  const launch = useLaunchMode();
  if (user && (authLoading || !profile)) return <AppShell><Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-primary" aria-label="Loading your account" /></AppShell>;
  if (user && isProAccount(profile)) return <Navigate to="/provider-dashboard" replace />;
  if (launch.loading) return <AppShell><Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-primary" aria-label="Checking early access status" /></AppShell>;
  if (launch.mode === "prelaunch") {
    const category = search.category ? catalog.find((c) => c.slug === search.category) : undefined;
    const hit = search.category && search.service ? getService(search.category, search.service) : undefined;
    return (
      <AppShell>
        <EarlyAccessGate
          categorySlug={hit?.category.slug ?? category?.slug ?? "general"}
          serviceLabel={hit?.service.name ?? category?.name ?? "GetPros services"}
          {...(hit ? { serviceSlug: hit.service.slug } : {})}
        />
      </AppShell>
    );
  }
  return <OrderPage />;
}

function OrderPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const checkAvail = useServerFn(checkServiceAvailability);
  const readLaunchMode = useServerFn(getLaunchMode);
  // "signin": a guest outside prelaunch; pro availability is only checked for signed-in customers.
  const [avail, setAvail] = useState<"unknown" | "yes" | "no" | "signin">("unknown");
  const [launchOpen, setLaunchOpen] = useState(false);
  const startOrder = useServerFn(startServiceOrder);
  const confirmOrder = useServerFn(confirmServiceOrder);
  const active = useActiveLocation();

  const [category, setCategory] = useState(search.category ?? "");
  const [service, setService] = useState(search.service ?? "");
  const hit = category && service ? getService(category, service) : undefined;
  const [pkg, setPkg] = useState<PackageId | null>(isPackageId(search.package) ? search.package : null);
  const [step, setStep] = useState(0);
  const [street, setStreet] = useState("");
  const [unit, setUnit] = useState("");
  const [city, setCity] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [zip, setZip] = useState("");
  const [date, setDate] = useState("");
  const [win, setWin] = useState<TimeWindow | null>(null);
  const [details, setDetails] = useState("");
  const [phone, setPhone] = useState("");
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState<{ orderId: string; clientSecret: string; publishableKey: string; amounts: { subtotal_cents: number; service_fee_cents: number; total_cents: number } } | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [today, setToday] = useState("");
  const keyRef = useRef<string>("");
  const touched = useRef(false);

  useEffect(() => { setToday(localToday()); keyRef.current = newKey(); }, []);

  // Restore an order started before signing in, then jump to review.
  useEffect(() => {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    window.localStorage.removeItem(DRAFT_KEY);
    try {
      const d = JSON.parse(raw) as Draft;
      touched.current = true;
      setCategory(d.category); setService(d.service); setPkg(d.pkg);
      setStreet(d.street); setUnit(d.unit); setCity(d.city); setStateCode(d.state); setZip(d.zip);
      setDate(d.date); setWin(d.window); setDetails(d.details); setPhone(d.phone);
      setStep(2);
    } catch { /* ignore */ }
  }, []);

  // The remembered location fills the address once — never ask for a ZIP twice.
  useEffect(() => {
    if (!active || touched.current) return;
    setZip((z) => z || active.zip);
    setCity((c) => c || active.city);
    setStateCode((s) => s || active.state);
    setStreet((s) => s || active.street || "");
    setUnit((u) => u || active.unit || "");
  }, [active]);

  // Coming from a GP photo diagnosis: carry the problem and address over — never scan again.
  useEffect(() => {
    if (!search.job || !user) return;
    let cancelled = false;
    void supabase
      .from("service_requests")
      .select("category_slug, problem_statement, scope_of_work")
      .eq("id", search.job)
      .eq("customer_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return;
        if (data.category_slug) setCategory((c) => c || data.category_slug || "");
        const scope = (data.scope_of_work ?? []).filter(Boolean);
        const text = [data.problem_statement, scope.length ? `Scope: ${scope.join("; ")}` : ""].filter(Boolean).join("\n\n");
        if (text) setDetails((d) => d || text.slice(0, 2000));
      });
    return () => { cancelled = true; };
  }, [search.job, user]);

  useEffect(() => {
    if (!user) { setSaved([]); return; }
    void listMyAddresses().then(setSaved).catch(() => setSaved([]));
  }, [user]);

  // ZIP typed by hand: fill city/state from the offline US ZIP list.
  useEffect(() => {
    if (!/^\d{5}$/.test(zip)) return;
    let cancelled = false;
    void locationFromZip(zip).then((loc) => {
      if (cancelled || !loc) return;
      setCity(loc.city); setStateCode(loc.state);
    });
    return () => { cancelled = true; };
  }, [zip]);

  // Smart Launch Mode: only continue when a real, payout-ready pro can serve this service at this ZIP.
  useEffect(() => {
    if (!hit || !/^\d{5}$/.test(zip)) { setAvail("unknown"); return; }
    let off = false;
    setAvail("unknown");
    if (authLoading) return;
    if (!user) {
      readLaunchMode()
        .then((r) => { if (off) return; if (r.mode === "prelaunch") { setAvail("no"); setLaunchOpen(true); } else setAvail("signin"); })
        .catch(() => { if (!off) setAvail("no"); });
      return () => { off = true; };
    }
    checkAvail({ data: { categorySlug: hit.category.slug, zip, serviceSlug: hit.service.slug } })
      .then((r) => { if (off) return; setAvail(r.available ? "yes" : "no"); if (!r.available) setLaunchOpen(true); })
      .catch(() => { if (!off) setAvail("no"); });
    return () => { off = true; };
  }, [hit?.category.slug, zip, checkAvail, readLaunchMode, user?.id, authLoading]);

  const packages = hit ? packagesFor(hit.category.slug) : [];
  const estimate = hit && pkg ? orderEstimate(hit.category.slug, hit.service.slug, pkg) : null;
  const dates = useMemo(() => (today ? orderDates(today) : []), [today]);
  const zipOk = /^\d{5}$/.test(zip) && !!city;
  const whereOk = street.trim().length >= 3 && zipOk && !!date && !!win && (avail === "yes" || (avail === "signin" && !user));

  const goSignIn = () => {
    if (!hit || !pkg || !win) return;
    const d: Draft = { category: hit.category.slug, service: hit.service.slug, pkg, street, unit, city, state: stateCode, zip, date, window: win, details, phone };
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    const back = `/order?category=${encodeURIComponent(hit.category.slug)}&service=${encodeURIComponent(hit.service.slug)}&package=${pkg}`;
    void navigate({ to: "/login", search: { redirect: back } });
  };

  const continueToCard = async () => {
    if (!hit || !pkg || !win) return;
    if (!user) { goSignIn(); return; }
    setBusy(true); setError(null);
    try {
      const r = await startOrder({
        data: {
          categorySlug: hit.category.slug, serviceSlug: hit.service.slug, pkg,
          street, zip, date, window: win, idempotencyKey: keyRef.current,
          ...(unit.trim() ? { unit } : {}), ...(city ? { city } : {}), ...(stateCode ? { state: stateCode } : {}),
          ...(details.trim() ? { details } : {}), ...(phone.trim() ? { phone } : {}),
        },
      });
      if (!r.ok) {
        if (r.message === "UNAVAILABLE") { setAvail("no"); setLaunchOpen(true); return; }
        setError(r.message); return;
      }
      setCard({ orderId: r.orderId, clientSecret: r.clientSecret, publishableKey: r.publishableKey, amounts: r.amounts });
      setActiveLocation({ zip, city, state: stateCode, street, unit, source: "manual" });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const onCardSaved = async (setupIntentId: string) => {
    if (!card) return;
    const r = await confirmOrder({ data: { orderId: card.orderId, setupIntentId } });
    if (!r.ok) { setError(r.message); return; }
    setPlaced(r.order);
    window.scrollTo({ top: 0 });
  };

  /* ------------------------------ Confirmation ------------------------------ */
  if (placed) {
    const win = TIME_WINDOWS.find((w) => w.id === placed.preferred_window);
    return (
      <AppShell hideBottomNav>
        <div className="mx-auto max-w-lg py-4 md:py-10">
          <div className="gp-panel p-6 text-center md:p-8">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success"><CheckCircle2 className="h-9 w-9" /></div>
            <h1 className="mt-4 text-2xl font-extrabold md:text-3xl">Order placed!</h1>
            <p className="mt-1 text-sm text-muted-foreground">Order <b className="text-foreground">{placed.order_number}</b></p>
            <p className="mt-3 text-[15px] text-muted-foreground">We're matching you with a verified pro near you and will email you as soon as one is confirmed. Your card is saved — <b className="text-foreground">$0 charged today</b>.</p>
          </div>
          <div className="gp-panel mt-4 p-5 md:p-6">
            <dl className="space-y-3 text-sm">
              <Line k="Service" v={`${placed.service_name} · ${placed.package_label}`} />
              <Line k="When" v={`${longDate(placed.preferred_date)} · ${win?.label ?? ""} (${win?.hours ?? ""})`} />
              <Line k="Where" v={placed.service_address} />
              <Line k="Estimated total" v={formatCents(placed.total_cents)} strong />
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">Your pro confirms the final price before work starts. You're charged only after the job is done.</p>
          </div>
          <ol className="gp-panel mt-4 space-y-3 p-5 text-sm md:p-6">
            {["Order placed — card saved", "We assign a verified pro (you'll get an email)", "Pro does the job", "You're charged after the work is done"].map((t, i) => (
              <li key={t} className="flex items-center gap-3">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${i === 0 ? "bg-success text-white" : "bg-muted text-muted-foreground"}`}>{i === 0 ? <Check className="h-4 w-4" /> : i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-col gap-2.5">
            <button type="button" onClick={() => setShowReceipt(true)} className="gp-btn gp-btn-cta gp-btn-lg w-full"><Receipt className="h-[18px] w-[18px]" />View & download receipt</button>
            <Link to="/bookings" className="gp-btn gp-btn-secondary w-full">Go to my bookings</Link>
            <Link to="/" className="py-2 text-center text-sm font-semibold text-muted-foreground hover:text-primary">Back to home</Link>
          </div>
        </div>
        {showReceipt && (
          <BookingReceipt
            onClose={() => setShowReceipt(false)}
            booking={{
              id: placed.id, receipt_no: placed.order_number, service: `${placed.service_name} (${placed.package_label})`,
              created_at: placed.created_at, payment_status: placed.payment_status,
              subtotal_cents: placed.subtotal_cents, service_fee_cents: placed.service_fee_cents, total_cents: placed.total_cents,
              scheduled_date: placed.preferred_date, scheduled_time: win ? `${win.label} (${win.hours})` : placed.preferred_window,
              provider_name_snapshot: null, service_address: placed.service_address, currency: placed.currency,
            }}
          />
        )}
      </AppShell>
    );
  }

  /* ------------------------------ Service picker ------------------------------ */
  if (!hit) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl py-2 md:py-8">
          <h1 className="text-2xl font-extrabold md:text-3xl">What do you need done?</h1>
          <p className="mt-1 text-sm text-muted-foreground">Pick a service to start your order. Not sure? <Link to="/snap" className="font-semibold text-primary">Show GP a photo</Link>.</p>
          <div className="mt-5 space-y-5">
            {(catalog.some((c) => c.slug === category) ? catalog.filter((c) => c.slug === category) : catalog).map((c) => (
              <section key={c.slug}>
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">{c.name}</h2>
                <div className="flex flex-wrap gap-2">
                  {c.services.map((s) => (
                    <button key={s.slug} type="button" onClick={() => { setCategory(c.slug); setService(s.slug); setStep(0); }} className="gp-chip">{s.name}</button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  const img = serviceScene(hit.category.slug, hit.service.slug) ?? categoryScene(hit.category.slug);
  const selWin = TIME_WINDOWS.find((w) => w.id === win);

  return (
    <AppShell hideBottomNav>
      <div className="mx-auto max-w-2xl pb-32 pt-1 md:pb-12 md:pt-6">
        {/* Header */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          {img ? <img src={img} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover" /> : <span className="gp-bg-brand h-14 w-14 rounded-2xl" />}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">{hit.category.name}</p>
            <h1 className="truncate text-xl font-extrabold md:text-2xl">{hit.service.name}</h1>
          </div>
        </div>

        {/* Progress */}
        <ol aria-label="Order steps" className="mt-5 grid grid-cols-3 gap-2">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className="min-w-0">
              <div className={`h-1.5 rounded-full ${i <= step ? "gp-bg-brand" : "bg-muted"}`} />
              <span className={`mt-1.5 block truncate text-[12px] font-semibold ${i === step ? "text-primary" : "text-muted-foreground"}`}>{i + 1}. {s}</span>
            </li>
          ))}
        </ol>

        {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

        {/* Step 1: package */}
        {step === 0 && (
          <section className="mt-6">
            <h2 className="text-lg font-extrabold">How big is the job?</h2>
            <div role="radiogroup" aria-label="Job size" className="mt-3 flex flex-col gap-3">
              {packages.map((p) => {
                const on = pkg === p.id;
                return (
                  <button
                    key={p.id} type="button" role="radio" aria-checked={on} onClick={() => setPkg(p.id)}
                    className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border-2 bg-card p-4 text-left transition-colors ${on ? "border-primary shadow-[0_10px_28px_-16px_rgba(25,35,53,.3)]" : "border-border hover:border-secondary"}`}
                  >
                    <span className={`grid h-6 w-6 place-items-center rounded-full border-2 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{on && <Check className="h-3.5 w-3.5" />}</span>
                    <span className="min-w-0"><b className="block text-[15.5px]">{p.name}</b><span className="text-[13px] text-muted-foreground">{p.sub}</span></span>
                    <b className="shrink-0 text-primary">${packagePriceDollars(hit.service.priceLow, p.multiplier).toLocaleString("en-US")}</b>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Estimated price. Your pro confirms the final price before work starts.</p>
          </section>
        )}

        {/* Step 2: where & when */}
        {step === 1 && (
          <section className="mt-6 space-y-6">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold"><MapPin className="h-5 w-5 text-primary" />Service address</h2>
              {saved.length > 0 && (
                <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                  {saved.map((a) => (
                    <button key={a.id} type="button" onClick={() => { touched.current = true; setStreet(a.street); setUnit(a.unit); setZip(a.zip); setCity(a.city); setStateCode(a.state); }} className="gp-chip shrink-0">{a.label}: {a.street || a.zip}</button>
                  ))}
                </div>
              )}
              <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
                <label className="block min-w-0"><span className="mb-1 block text-sm font-semibold">Street address</span>
                  <input value={street} onChange={(e) => { touched.current = true; setStreet(e.target.value); }} autoComplete="street-address" placeholder="123 Main St" className="gp-input w-full" />
                </label>
                <label className="block min-w-0"><span className="mb-1 block text-sm font-semibold">Apt / unit</span>
                  <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Optional" className="gp-input w-full" />
                </label>
              </div>
              <div className="mt-3 grid grid-cols-[120px_minmax(0,1fr)] gap-3">
                <label className="block"><span className="mb-1 block text-sm font-semibold">ZIP code</span>
                  <input value={zip} onChange={(e) => { touched.current = true; setCity(""); setZip(e.target.value.replace(/\D/g, "").slice(0, 5)); }} inputMode="numeric" autoComplete="postal-code" placeholder="75034" className="gp-input w-full" />
                </label>
                <div className="min-w-0"><span className="mb-1 block text-sm font-semibold">City</span>
                  <div className="flex min-h-[44px] items-center truncate text-sm text-muted-foreground">{city ? `${city}, ${stateCode}` : zip.length === 5 ? "Checking ZIP…" : "Filled from ZIP"}</div>
                </div>
              </div>
            </div>

            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold"><CalendarDays className="h-5 w-5 text-primary" />Pick a day</h2>
              <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
                {dates.map((d) => {
                  const c = dayChip(d); const on = date === d;
                  return (
                    <button key={d} type="button" aria-pressed={on} aria-label={longDate(d)} onClick={() => setDate(d)} className={`flex w-[62px] shrink-0 flex-col items-center rounded-2xl border-2 py-2 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>
                      <span className="text-[11px] font-semibold opacity-80">{c.wd}</span><b className="text-lg leading-tight">{c.day}</b><span className="text-[11px] opacity-80">{c.mon}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold"><Clock className="h-5 w-5 text-primary" />Preferred time</h2>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {TIME_WINDOWS.map((w) => (
                  <button key={w.id} type="button" aria-pressed={win === w.id} onClick={() => setWin(w.id)} className={`rounded-2xl border-2 px-2 py-3 text-center ${win === w.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                    <b className="block text-sm">{w.label}</b><span className="text-[11.5px] text-muted-foreground">{w.hours}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3">
              <label className="block"><span className="mb-1 block text-sm font-semibold">Describe the job <span className="font-normal text-muted-foreground">(optional)</span></span>
                <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={2000} placeholder="e.g. Kitchen sink is leaking under the cabinet" className="gp-input w-full py-2.5" />
              </label>
              <label className="block"><span className="mb-1 block text-sm font-semibold">Phone for the pro <span className="font-normal text-muted-foreground">(optional)</span></span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" placeholder="(555) 123-4567" className="gp-input w-full" />
              </label>
            </div>
          </section>
        )}

        {/* Step 3: review & pay */}
        {step === 2 && estimate && (
          <section className="mt-6 space-y-4">
            {!card && (
              <div className="gp-panel p-5 md:p-6">
                <h2 className="text-lg font-extrabold">Review your order</h2>
                <dl className="mt-3 space-y-3 text-sm">
                  <Line k="Service" v={`${hit.service.name} · ${estimate.pkg.name}`} />
                  <Line k="When" v={`${date ? longDate(date) : ""} · ${selWin?.label ?? ""} (${selWin?.hours ?? ""})`} />
                  <Line k="Where" v={[street, unit, `${city}, ${stateCode} ${zip}`].filter(Boolean).join(", ")} />
                </dl>
                <dl className="mt-4 space-y-1.5 rounded-xl border border-border p-4 text-sm">
                  <div className="flex justify-between"><dt className="text-muted-foreground">Estimated job price</dt><dd>{formatCents(estimate.amounts.subtotal_cents)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">Service fee</dt><dd>{formatCents(estimate.amounts.service_fee_cents)}</dd></div>
                  <div className="flex justify-between border-t border-border pt-1.5 font-bold"><dt>Estimated total</dt><dd>{formatCents(estimate.amounts.total_cents)}</dd></div>
                  <div className="flex justify-between pt-1 font-bold text-success"><dt>Due today</dt><dd>$0.00</dd></div>
                </dl>
                <ul className="mt-4 space-y-1.5 text-[13px] text-muted-foreground">
                  <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" />Only verified, approved pros are assigned.</li>
                  <li className="flex gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" />Charged only after the job is done. Free cancellation until 24h before.</li>
                </ul>
              </div>
            )}
            {card && (
              <CardStep
                clientSecret={card.clientSecret}
                publishableKey={card.publishableKey}
                amounts={card.amounts}
                proName="your pro"
                note="$0 today. Your card is saved securely with Stripe and charged only after a verified pro finishes the job and you approve it."
                buttonLabel="Save card & place order"
                returnPath="/bookings"
                onSaved={onCardSaved}
              />
            )}
          </section>
        )}

        {/* Action bar */}
        {!card && (
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-4 pt-3 backdrop-blur-md md:static md:mt-8 md:border-0 md:bg-transparent md:p-0" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
            <div className="mx-auto flex max-w-2xl items-center gap-3">
              {step > 0 ? (
                <button type="button" onClick={() => { setError(null); setStep(step - 1); }} className="gp-btn gp-btn-secondary shrink-0" aria-label="Back"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Back</span></button>
              ) : (
                <Link to="/services/$category/$service" params={{ category: hit.category.slug, service: hit.service.slug }} className="gp-btn gp-btn-secondary shrink-0" aria-label="Back to service"><ArrowLeft className="h-4 w-4" /></Link>
              )}
              <div className="min-w-0 flex-1 leading-tight">
                {estimate ? (<><span className="block text-[12px] text-muted-foreground">Estimated total</span><b className="text-[17px]">{formatCents(estimate.amounts.total_cents)}</b></>) : <span className="text-sm text-muted-foreground">Choose a job size</span>}
              </div>
              {step === 0 && <button type="button" disabled={!pkg} onClick={() => setStep(1)} className="gp-btn gp-btn-cta shrink-0 disabled:opacity-50">Continue <ChevronRight className="h-4 w-4" /></button>}
              {step === 1 && <button type="button" disabled={!whereOk} onClick={() => { setError(null); setStep(2); }} className="gp-btn gp-btn-cta shrink-0 disabled:opacity-50">Review <ChevronRight className="h-4 w-4" /></button>}
              {step === 2 && (
                <button type="button" disabled={busy || authLoading} onClick={continueToCard} className="gp-btn gp-btn-cta shrink-0 disabled:opacity-50">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{user ? "Continue to payment" : "Sign in to order"}
                </button>
              )}
            </div>
          </div>
        )}
        {avail === "no" && (
          <div role="status" className="gp-panel mt-4 p-4 text-sm">
            <b>No approved pro for this service in {zip} yet.</b>{" "}
            <button type="button" onClick={() => setLaunchOpen(true)} className="font-semibold text-primary underline">Get notified</button>
          </div>
        )}
        {avail === "signin" && zipOk && <p className="mt-3 text-xs text-muted-foreground">Sign in to check pros in your area.</p>}
        {avail === "unknown" && zipOk && <p className="mt-3 text-xs text-muted-foreground">Checking pros in your area…</p>}
      </div>
      <LaunchModal open={launchOpen} onOpenChange={setLaunchOpen} categorySlug={hit.category.slug} serviceSlug={hit.service.slug} serviceLabel={hit.service.name} zip={zip} />
    </AppShell>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className={`min-w-0 break-words ${strong ? "text-base font-extrabold text-primary" : "font-semibold"}`}>{v}</dd>
    </div>
  );
}
