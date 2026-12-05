import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Clock, Receipt, Check, Wallet, Search, X, RotateCcw, Plus, MapPin, Loader2 } from "lucide-react";
import { approveAndPay, confirmCardSaved, startBookingPayment, syncMyPayments } from "@/lib/payments.functions";
import { computeBookingAmounts, formatCents } from "@/lib/pricing";
import { fetchCustomerBookings, formatBookingDate, type Booking } from "@/lib/bookings";
import { categoryScene } from "@/lib/scenes";
import { CONTACT_EMAIL } from "@/lib/brand";
import { CardStep } from "./CardStep";
import { BookingReceipt } from "./BookingReceipt";
import { initialsOf } from "./AccountFrame";
import { ServiceOrderCard, useServiceOrders, type OrderRow } from "./MyOrders";
import { BOOKING_HISTORY_TABS as TABS, filterHistory, inHistoryTab, type BookingHistoryTab as TabId } from "@/lib/booking-history";
import { Button } from "@/components/ui/button";

type HistoryItem = { status: string; date: string; time: string; searchText: string } & (
  { kind: "booking"; row: Booking } | { kind: "order"; row: OrderRow }
);

const STATUS: Record<string, [string, string]> = {
  pending: ["Requested", "bg-[#fff4dc] text-[#8a5a00]"],
  pending_match: ["Finding a pro", "bg-[#fff4dc] text-[#8a5a00]"],
  confirmed: ["Confirmed", "bg-[#e6eefc] text-[#224188]"],
  in_progress: ["In progress", "bg-[#dff5f4] text-[#006163]"],
  completed: ["Completed", "bg-[#e3f3ee] text-[#197a67]"],
  cancelled: ["Cancelled", "bg-[#fdecea] text-[#b2382e]"],
};

const PAYMENT_LABEL: Record<string, string> = {
  unpaid: "Card needed",
  method_saved: "Card saved",
  authorized: "Card hold placed",
  captured: "Paid",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
  failed: "Payment problem",
  canceled: "Not charged",
};

function StatusBadge({ status, className = "" }: { status: string; className?: string }) {
  const [label, cls] = STATUS[status] ?? [status.replace("_", " "), "bg-muted text-muted-foreground"];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-bold ${cls} ${className}`}>{label}</span>;
}

const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  if (h == null || Number.isNaN(h)) return t;
  return new Date(2000, 0, 1, h, m ?? 0).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

/** Booking history matched 1:1 to the GetPros web app (/bookings). */
export function BookingHistory({ userId }: { userId: string | undefined }) {
  const sync = useServerFn(syncMyPayments);
  const orders = useServiceOrders(userId);
  const bookings = useQuery({
    queryKey: ["bookings", "customer", userId],
    queryFn: async () => {
      await sync().catch(() => null);
      if (!userId) return [];
      return fetchCustomerBookings(userId);
    },
    enabled: Boolean(userId),
  });
  const isLoading = bookings.isLoading || orders.isLoading;
  const error = bookings.error || orders.error;
  const refetch = () => Promise.all([bookings.refetch(), orders.refetch()]);
  const [tab, setTab] = useState<TabId>("all");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<"desc" | "asc">("desc");

  const all = useMemo<HistoryItem[]>(() => [
    ...(bookings.data ?? []).map((b): HistoryItem => ({ kind: "booking", row: b, status: b.status, date: b.scheduled_date, time: b.scheduled_time, searchText: `${b.service} ${b.provider_name_snapshot ?? ""} ${b.id}` })),
    ...(orders.data ?? []).map((o): HistoryItem => ({ kind: "order", row: o, status: o.status, date: o.preferred_date, time: o.preferred_window, searchText: `${o.service_name} ${o.package_label} ${o.order_number} ${o.id}` })),
  ], [bookings.data, orders.data]);
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, all.filter((b) => inHistoryTab(b.status, t.id)).length])) as Record<TabId, number>, [all]);
  const items = useMemo(() => filterHistory(all, { tab, search, from, to, sort }), [all, tab, search, from, to, sort]);

  const filtering = !!(search || from || to || sort !== "desc");
  const reset = () => { setSearch(""); setFrom(""); setTo(""); setSort("desc"); setTab("all"); };
  const pill = "min-h-[44px] w-full rounded-full border border-border bg-card px-3 text-[13.5px] outline-none focus:border-secondary";

  return (
    <div>
      <header className="pb-4 md:pb-6">
        <p className="gp-eyebrow mb-1.5 flex items-center gap-2"><span className="gp-bg-brand h-1.5 w-5 rounded-full" />Bookings</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[clamp(26px,4vw,42px)] font-extrabold tracking-[-0.03em]">
              Booking <span className="bg-[linear-gradient(135deg,#1b387b_0%,#006199_55%,#00959b_100%)] bg-clip-text text-transparent">history</span>
            </h1>
            <p className="text-[14.5px] text-muted-foreground">Track upcoming jobs, manage changes and rate completed work.</p>
          </div>
          <Link to="/services" className="gp-btn gp-btn-cta"><Plus className="h-4 w-4" />New booking</Link>
        </div>
      </header>

      <div className="sticky top-16 z-20 -mx-4 border-y border-white/70 bg-[color-mix(in_srgb,var(--background)_78%,transparent)] px-4 py-2.5 backdrop-blur-xl lg:top-[72px] lg:mx-0 lg:rounded-[16px] lg:border lg:px-2.5">
        <div role="tablist" aria-label="Booking status" className="flex gap-2 overflow-x-auto py-0.5 [scrollbar-width:none]">
          {TABS.map((t) => (
            <Button key={t.id} variant="ghost" role="tab" type="button" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className="gp-chip shrink-0">
              {t.label}<span className="gp-chip-count">{counts[t.id] ?? 0}</span>
            </Button>
          ))}
        </div>
      </div>

      <div className="py-5 md:py-8">
        <div className="gp-glass mb-5 grid gap-2.5 rounded-[18px] p-2.5 md:grid-cols-[1fr_auto_auto] md:items-center">
          <label className="flex min-w-0 items-center gap-2 rounded-full bg-card px-4">
            <Search className="h-[17px] w-[17px] shrink-0 text-muted-foreground" />
            <span className="sr-only">Search bookings</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by service, pro or booking ID" className="min-h-[44px] min-w-0 flex-1 bg-transparent text-[14.5px] outline-none" />
            {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="text-muted-foreground"><X className="h-[15px] w-[15px]" /></button>}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground"><span className="shrink-0">From</span><input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={pill} /></label>
            <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground"><span className="shrink-0">To</span><input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={pill} /></label>
          </div>
          <label><span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as "desc" | "asc")} className={`${pill} cursor-pointer font-semibold`}>
              <option value="desc">Newest first</option><option value="asc">Oldest first</option>
            </select>
          </label>
        </div>

        <div className="mb-4 flex min-h-[32px] items-center justify-between gap-3">
          <p className="text-[14px] font-semibold text-muted-foreground" aria-live="polite">{isLoading ? "Loading…" : `${items.length} booking${items.length === 1 ? "" : "s"}`}</p>
          {(filtering || tab !== "all") && <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-semibold text-primary hover:bg-muted"><RotateCcw className="h-3.5 w-3.5" />Reset</button>}
        </div>

        {error ? (
          <div className="gp-glass flex flex-col items-center gap-3 rounded-[24px] p-8 text-center">
            <p className="font-semibold">We couldn't load your bookings.</p>
            <button type="button" onClick={() => void refetch()} className="gp-btn gp-btn-secondary">Try again</button>
          </div>
        ) : isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="gp-panel flex gap-4 !rounded-[16px] p-4">
                <div className="h-28 w-32 shrink-0 animate-pulse rounded-[14px] bg-muted" />
                <div className="flex flex-1 flex-col gap-2.5"><div className="h-5 w-3/4 animate-pulse rounded bg-muted" /><div className="h-4 w-1/2 animate-pulse rounded bg-muted" /><div className="h-4 w-2/3 animate-pulse rounded bg-muted" /></div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="gp-glass mx-auto flex max-w-xl flex-col items-center gap-3 rounded-[24px] p-8 text-center md:p-12">
            <span className="gp-bg-brand flex h-14 w-14 items-center justify-center rounded-full text-white">{all.length === 0 ? <CalendarDays className="h-6 w-6" /> : <Search className="h-6 w-6" />}</span>
            {all.length === 0 ? (
              <>
                <h2 className="text-xl font-extrabold">No bookings yet</h2>
                <p className="text-muted-foreground">When you book a pro, it shows up here so you can track it from start to finish.</p>
                <Link to="/services" className="gp-btn gp-btn-cta">Browse services</Link>
              </>
            ) : (
              <>
                <h2 className="text-xl font-extrabold">Nothing matches</h2>
                <p className="text-muted-foreground">Try a different status, date range or search.</p>
                <button type="button" onClick={reset} className="gp-btn gp-btn-secondary">Clear filters</button>
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {items.map((item) => item.kind === "booking"
              ? <BookingCard key={`booking-${item.row.id}`} booking={item.row} />
              : <ServiceOrderCard key={`order-${item.row.id}`} order={item.row} />)}
          </div>
        )}
      </div>
    </div>
  );
}

/** Booking card: GetPros design, with the existing card/payment/receipt actions. */
export function BookingCard({ booking }: { booking: Booking }) {
  const name = booking.provider_name_snapshot || "Pro being assigned";
  const qc = useQueryClient();
  const approve = useServerFn(approveAndPay);
  const startPay = useServerFn(startBookingPayment);
  const confirmCard = useServerFn(confirmCardSaved);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [setup, setSetup] = useState<{ clientSecret: string; publishableKey: string; amounts: ReturnType<typeof computeBookingAmounts> } | null>(null);
  const needsCard =
    (booking.status === "pending" && (booking.payment_status === "unpaid" || booking.payment_status === "failed")) ||
    (booking.status === "confirmed" && booking.payment_status === "failed");
  const canApprove = booking.status === "completed" && booking.payment_status === "authorized";
  const img = booking.category_slug ? categoryScene(booking.category_slug) : undefined;
  const paid = booking.payment_status === "captured";
  const sm = "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold disabled:opacity-55";

  return (
    <article className="gp-panel group flex h-full flex-col gap-4 !rounded-[16px] p-3.5 transition-shadow hover:shadow-[0_2px_8px_-3px_rgba(25,35,53,.08),0_28px_56px_-24px_rgba(25,35,53,.22)] sm:flex-row md:p-4">
      <div className="relative aspect-[16/9] shrink-0 overflow-hidden rounded-[14px] bg-muted sm:aspect-auto sm:min-h-[140px] sm:w-36">
        {img ? <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.07]" /> : <div className="gp-bg-brand absolute inset-0 grid place-items-center text-white"><CalendarDays className="h-8 w-8" /></div>}
        <StatusBadge status={booking.status} className="absolute left-2 top-2 shadow-sm sm:hidden" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-sans text-[16.5px] font-bold tracking-normal">{booking.service}</h3>
            <span className="font-mono text-[12px] text-muted-foreground">#{booking.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <StatusBadge status={booking.status} className="hidden shrink-0 sm:inline-flex" />
        </div>
        <div className="flex items-center gap-2 text-[13.5px]">
          <span className="gp-bg-brand grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full text-[10.5px] font-bold text-white">{initialsOf(name)}</span>
          <span className="truncate font-semibold">{name}</span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><CalendarDays className="h-[13px] w-[13px]" />{formatBookingDate(booking.scheduled_date)}</span>
          <span className="flex items-center gap-1.5"><Clock className="h-[13px] w-[13px]" />{fmtTime(booking.scheduled_time)}</span>
          <span className="flex items-center gap-1.5 font-bold text-foreground"><Receipt className="h-[13px] w-[13px] text-muted-foreground" />{booking.total_cents != null ? formatCents(booking.total_cents) : "Quote pending"}</span>
          <span className={`flex items-center gap-1.5 ${paid ? "text-success" : ""}`}>{paid ? <Check className="h-[13px] w-[13px]" /> : <Wallet className="h-[13px] w-[13px]" />}{PAYMENT_LABEL[booking.payment_status] ?? booking.payment_status}</span>
          <span className="col-span-2 flex min-w-0 items-center gap-1.5"><MapPin className="h-[13px] w-[13px] shrink-0" /><span className="truncate">{booking.service_address}</span></span>
        </div>
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {booking.total_cents != null && (
            <button type="button" onClick={() => setShowReceipt(true)} className={`${sm} border border-border bg-card hover:border-secondary hover:text-secondary-strong`}><Receipt className="h-3.5 w-3.5" />Receipt</button>
          )}
          {needsCard && !setup && (
            <button type="button" disabled={busy} className={`${sm} border border-border bg-card hover:border-secondary hover:text-secondary-strong`}
              onClick={async () => { setBusy(true); const r = await startPay({ data: { bookingId: booking.id } }); setBusy(false); if ("error" in r) setMsg(r.error); else setSetup(r); }}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />}{booking.payment_status === "failed" ? "Update card" : "Add card"}
            </button>
          )}
          {canApprove && (
            <button type="button" disabled={busy} className={`${sm} gp-btn-cta`}
              onClick={async () => { setBusy(true); const r = await approve({ data: { bookingId: booking.id } }); setBusy(false); setMsg(r.ok ? "Thanks — payment complete." : r.message); void qc.invalidateQueries({ queryKey: ["bookings"] }); }}>
              {busy ? "Charging…" : "Approve & pay"}
            </button>
          )}
          {(booking.status === "completed" || booking.status === "cancelled") && (
            <Link to="/services" className={`${sm} gp-btn-cta`}><RotateCcw className="h-3.5 w-3.5" />Book again</Link>
          )}
        </div>
        {canApprove && booking.auto_capture_at && (
          <p className="text-xs text-muted-foreground">
            If you don't approve, we'll charge automatically on {new Date(booking.auto_capture_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}. Problem with the work? Email {CONTACT_EMAIL} before then.
          </p>
        )}
        {setup && (
          <CardStep {...setup} proName={name}
            onSaved={async (setupIntentId) => {
              await confirmCard({ data: { bookingId: booking.id, setupIntentId } }).catch(() => null);
              setSetup(null);
              setMsg("Card saved. You won't be charged until the job is done.");
              void qc.invalidateQueries({ queryKey: ["bookings"] });
            }} />
        )}
        {msg && <p role="status" className="text-xs font-medium text-foreground">{msg}</p>}
      </div>
      {showReceipt && <BookingReceipt booking={booking} onClose={() => setShowReceipt(false)} />}
    </article>
  );
}
