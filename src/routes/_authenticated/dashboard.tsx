import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { approveAndPay, confirmCardSaved, startBookingPayment, syncMyPayments } from "@/lib/payments.functions";
import { deleteMyAccount } from "@/lib/account.functions";
import { computeBookingAmounts, formatCents } from "@/lib/pricing";
import { CardStep } from "@/components/getpros/CardStep";
import { BookingReceipt } from "@/components/getpros/BookingReceipt";
import { CONTACT_EMAIL } from "@/lib/brand";
import { useEffect, useState } from "react";
import { CalendarDays, Bookmark, MessageCircle, User, MapPin, Star, ShieldCheck, Camera, LogOut, Loader2, ClipboardList, ArrowRight, Trash2, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { AppShell, Avatar, GradientButton } from "@/components/getpros/AppShell";
import { providers } from "@/lib/demo-data";
import { useAuth } from "@/lib/auth";
import { fetchCustomerBookings, formatBookingDate, type Booking } from "@/lib/bookings";
import { JOB_STATUS_FLOW, JOB_STATUS_STYLE, fetchJobs, jobStatusLabel, money, type Job, type JobStatus } from "@/lib/jobs";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Your dashboard — GetPros.ai" },
      { name: "description", content: "Manage your bookings, messages and saved pros on GetPros." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Your dashboard — GetPros.ai" },
      { property: "og:description", content: "Bookings, messages and saved pros — all in one place." },
      { name: "twitter:title", content: "Your dashboard — GetPros.ai" },
      { name: "twitter:description", content: "Bookings, messages and saved pros — all in one place." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] as string } : {},
  component: DashboardRoute,
});

function DashboardRoute() {
  const { tab } = Route.useSearch();
  return <Dashboard initialTab={tab ?? "jobs"} />;
}

const tabs = [
  { id: "jobs", label: "Jobs", icon: ClipboardList },
  { id: "bookings", label: "Bookings", icon: CalendarDays },
  { id: "saved", label: "Saved", icon: Bookmark },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "profile", label: "Profile", icon: User },
];

/** Shared account frame. /dashboard, /bookings and /profile each render it with their own section. */
export function Dashboard({ initialTab = "jobs" }: { initialTab?: string }) {
  const [tab, setTabState] = useState(initialTab);
  const navigate = useNavigate();
  useEffect(() => setTabState(initialTab), [initialTab]);
  // Bookings and Profile are their own pages; the other sections live on /dashboard.
  const setTab = (id: string) => {
    if (id === "bookings") void navigate({ to: "/bookings" });
    else if (id === "profile") void navigate({ to: "/profile" });
    else if (initialTab === "bookings" || initialTab === "profile") void navigate({ to: "/dashboard", search: { tab: id } });
    else setTabState(id);
  };
  const { profile, user } = useAuth();
  const firstName = (profile?.full_name || "").split(" ")[0] || "there";

  const { signOut } = useAuth();
  const fullName = profile?.full_name || user?.email || "Your account";
  const initials = fullName.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <AppShell>
      <div className="pb-10 pt-1 lg:pt-4">
        {/* Banner (all sizes), matched to the GetPros account area */}
        <section className="relative mb-6 overflow-hidden rounded-[24px] bg-[#061436] p-5 text-white md:mb-8 md:p-7">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(0,168,173,.55),transparent_65%)]" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(36,83,201,.6),transparent_65%)]" />
          <div className="relative flex flex-wrap items-center gap-4">
            <span className="gp-bg-brand grid h-14 w-14 shrink-0 place-items-center rounded-full text-lg font-extrabold ring-4 ring-white/20 md:h-16 md:w-16">{initials}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-white/70">Welcome back</p>
              <p className="truncate text-[22px] font-extrabold tracking-[-0.02em] md:text-[28px]">{firstName === "there" ? fullName : (profile?.full_name ?? firstName)}</p>
              {user?.email && <p className="truncate text-[13.5px] text-white/75">{user.email}</p>}
            </div>
            <div className="flex w-full gap-2 sm:w-auto">
              {profile?.role === "provider" && (
                <Link to="/provider-dashboard" className="gp-btn flex-1 border-white/35 bg-white/15 text-white backdrop-blur-md hover:bg-white/25 sm:flex-none">Pro dashboard</Link>
              )}
              <Link to="/services" className="gp-btn gp-btn-cta flex-1 sm:flex-none">Book a service</Link>
            </div>
          </div>
        </section>

        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
          {/* Desktop sidebar */}
          <nav aria-label="Account" className="gp-panel sticky top-28 hidden p-2 lg:block">
            {tabs.map((t) => {
              const Icon = t.icon;
              const on = tab === t.id;
              return (
                <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={on ? "page" : undefined}
                  className={`flex min-h-[46px] w-full items-center gap-2.5 rounded-[12px] px-3 text-left text-[14.5px] font-semibold transition-colors ${on ? "gp-bg-brand text-white shadow-[0_10px_22px_-14px_rgba(18,44,107,.8)]" : "hover:bg-muted"}`}>
                  <Icon className={`h-[17px] w-[17px] ${on ? "" : "text-secondary-strong"}`} />{t.label}
                </button>
              );
            })}
            <button type="button" onClick={() => void signOut().then(() => window.location.replace("/"))}
              className="mt-1 flex min-h-[46px] w-full items-center gap-2.5 rounded-[12px] border-t border-border px-3 text-[14.5px] font-semibold text-[#b2382e] hover:bg-[#fdecea]">
              <LogOut className="h-[17px] w-[17px]" />Log out
            </button>
          </nav>

          <div className="min-w-0">
            {/* Phone/tablet chips */}
            <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:hidden">
              {tabs.map((t) => {
                const Icon = t.icon;
                return (
                  <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className="gp-chip">
                    <Icon className="h-[15px] w-[15px]" />{t.label}
                  </button>
                );
              })}
            </div>
            <h2 className="mb-4 hidden text-[26px] font-extrabold tracking-[-0.02em] lg:block">{tabs.find((t) => t.id === tab)?.label}</h2>
            {tab === "jobs" && <Jobs userId={user?.id} />}
            {tab === "bookings" && <Bookings userId={user?.id} />}
            {tab === "saved" && <Saved />}
            {tab === "messages" && <Messages />}
            {tab === "profile" && <Profile />}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function DemoNote({ children }: { children: string }) {
  return (
    <div className="mb-4 rounded-xl border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{children}</div>
  );
}

function Jobs({ userId }: { userId: string | undefined }) {
  const [filter, setFilter] = useState<JobStatus | "all">("all");
  const { data, isLoading, error } = useQuery({
    queryKey: ["jobs", userId],
    queryFn: () => fetchJobs(userId as string),
    enabled: Boolean(userId),
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your jobs…
      </div>
    );
  }
  if (error) {
    return <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">We couldn't load your jobs. Please refresh and try again.</div>;
  }

  const jobs = data ?? [];
  const shown = filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  if (jobs.length === 0) {
    return (
      <div className="surface-card p-10 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full text-white" style={{ background: "var(--primary)" }}>
          <Camera className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-black">No jobs yet</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Snap a problem and we'll turn the diagnosis into a standardized scope you can send to pros — then keep the proof here.
        </p>
        <div className="mt-5 flex justify-center">
          <Link to="/snap"><GradientButton>Snap a Problem</GradientButton></Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {[{ id: "all" as const, label: "All" }, ...JOB_STATUS_FLOW].map((s) => (
          <button
            key={s.id}
            onClick={() => setFilter(s.id as JobStatus | "all")}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${filter === s.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No jobs with this status yet.</p>
      ) : (
        <div className="space-y-3">{shown.map((j) => <JobCard key={j.id} job={j} />)}</div>
      )}
    </div>
  );
}

function JobCard({ job }: { job: Job }) {
  return (
    <Link
      to="/job/$id"
      params={{ id: job.id }}
      className="block surface-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-elevated"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">{job.category_label}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${JOB_STATUS_STYLE[job.status]}`}>{jobStatusLabel(job.status)}</span>
        <span className="ml-auto text-xs text-muted-foreground">{new Date(job.created_at).toLocaleDateString()}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-medium">{job.problem_statement}</p>
      <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground/80">
          {money(job.expected_price_low, job.currency)}–{money(job.expected_price_high, job.currency)}
        </span>
        <span>{job.estimated_minutes} min</span>
        <span className="ml-auto inline-flex items-center gap-1 font-semibold text-primary">Open passport <ArrowRight className="h-3 w-3" /></span>
      </div>
    </Link>
  );
}

function Bookings({ userId }: { userId: string | undefined }) {
  const sync = useServerFn(syncMyPayments);
  const { data, isLoading, error } = useQuery({
    queryKey: ["bookings", "customer", userId],
    queryFn: async () => {
      await sync().catch(() => null);
      return fetchCustomerBookings(userId as string);
    },
    enabled: Boolean(userId),
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading your bookings…
      </div>
    );
  }
  if (error) {
    return <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">We couldn't load your bookings. Please refresh and try again.</div>;
  }

  const bookings = data ?? [];
  if (bookings.length === 0) {
    return (
      <div className="surface-card p-10 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full text-white" style={{ background: "var(--primary)" }}>
          <Camera className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-black">No bookings yet</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">Snap a photo of your problem and we'll match you with a local pro in seconds.</p>
        <div className="mt-5 flex justify-center">
          <Link to="/snap"><GradientButton>Snap a Problem</GradientButton></Link>
        </div>
      </div>
    );
  }

  const active = bookings.filter((b) => b.status === "pending" || b.status === "confirmed" || b.status === "in_progress");
  const past = bookings.filter((b) => !active.includes(b));

  return (
    <div className="space-y-8">
      {active.length > 0 && (
        <div>
          <h2 className="text-lg font-black">Upcoming</h2>
          <div className="mt-3 space-y-3">{active.map((b) => <BookingCard key={b.id} booking={b} />)}</div>
        </div>
      )}
      {past.length > 0 && (
        <div>
          <h2 className="text-lg font-black">Previous</h2>
          <div className="mt-3 space-y-3">{past.map((b) => <BookingCard key={b.id} booking={b} />)}</div>
        </div>
      )}
    </div>
  );
}

const statusStyle: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-mint/25 text-mint-ink",
  in_progress: "bg-sky/25 text-sky-ink",
  completed: "bg-muted text-muted-foreground",
  cancelled: "bg-muted text-muted-foreground",
};

const PAYMENT_LABEL: Record<string, string> = {
  unpaid: "Card needed",
  method_saved: "Card saved · not charged",
  authorized: "Card hold placed · not charged yet",
  captured: "Paid",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
  failed: "Payment problem — update your card",
  canceled: "Hold released · not charged",
};

function BookingCard({ booking }: { booking: Booking }) {
  const name = booking.provider_name_snapshot || "Pro to be assigned";
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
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

  return (
    <div className="surface-card p-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Avatar initials={initials} gradient="from-[#2C5CA8] to-[#2FA8C0]" />
        <div className="min-w-0">
          <div className="truncate text-sm font-bold">{booking.service}</div>
          <div className="truncate text-xs text-muted-foreground">
            {name} · {formatBookingDate(booking.scheduled_date)} · {booking.scheduled_time}
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle[booking.status] ?? "bg-muted"}`}>
          {booking.status.replace("_", " ")}
        </span>
      </div>
      {booking.details && <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{booking.details}</p>}
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate">{booking.service_address}</span>
      </div>
      {(booking.total_cents != null || needsCard) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
          <span className="text-muted-foreground">
            {booking.total_cents != null && <strong className="text-foreground">{formatCents(booking.total_cents)}</strong>}
            {booking.total_cents != null && " · "}
            {PAYMENT_LABEL[booking.payment_status] ?? booking.payment_status}
          </span>
          {booking.total_cents != null && (
            <button type="button" onClick={() => setShowReceipt(true)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-2 font-semibold hover:bg-muted">
              <Receipt className="h-3.5 w-3.5" /> Receipt
            </button>
          )}
          {canApprove && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await approve({ data: { bookingId: booking.id } });
                setBusy(false);
                setMsg(r.ok ? "Thanks — payment complete." : r.message);
                void qc.invalidateQueries({ queryKey: ["bookings"] });
              }}
              className="rounded-full px-4 py-2 font-bold text-primary-foreground disabled:opacity-60"
              style={{ background: "var(--gradient-primary)" }}
            >
              {busy ? "Charging…" : "Approve & pay"}
            </button>
          )}
          {needsCard && !setup && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await startPay({ data: { bookingId: booking.id } });
                setBusy(false);
                if ("error" in r) setMsg(r.error);
                else setSetup(r);
              }}
              className="rounded-full border border-border px-4 py-2 font-semibold hover:bg-muted disabled:opacity-60"
            >
              {busy ? "Opening…" : booking.payment_status === "failed" ? "Update card" : "Add card"}
            </button>
          )}
        </div>
      )}
      {canApprove && booking.auto_capture_at && (
        <p className="mt-2 text-xs text-muted-foreground">
          If you don't approve, we'll charge automatically on {new Date(booking.auto_capture_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}.
          Problem with the work? Email {CONTACT_EMAIL} before then.
        </p>
      )}
      {setup && (
        <div className="mt-4">
          <CardStep
            {...setup}
            proName={name}
            onSaved={async (setupIntentId) => {
              await confirmCard({ data: { bookingId: booking.id, setupIntentId } }).catch(() => null);
              setSetup(null);
              setMsg("Card saved. You won't be charged until the job is done.");
              void qc.invalidateQueries({ queryKey: ["bookings"] });
            }}
          />
        </div>
      )}
      {msg && <p role="status" className="mt-2 text-xs font-medium text-foreground">{msg}</p>}
      {showReceipt && <BookingReceipt booking={booking} onClose={() => setShowReceipt(false)} />}
    </div>
  );
}

function Saved() {
  return (
    <div>
      <DemoNote>Sample pros shown for demo browsing — saved lists become real once providers join GetPros.</DemoNote>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {providers.slice(0, 4).map((p) => (
          <Link key={p.id} to="/provider/$id" params={{ id: p.id }} className="surface-card p-4 hover:shadow-card">
            <div className="flex items-center gap-3">
              <Avatar initials={p.initials} gradient={p.gradient} />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <div className="truncate text-sm font-bold">{p.name}</div>
                  {p.verified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />}
                </div>
                <div className="truncate text-xs text-muted-foreground">{p.business}</div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-semibold"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {p.rating}</span>
              <span className="font-semibold text-primary">from ${p.startingPrice}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Messages() {
  return (
    <div>
      <DemoNote>Messaging is not live yet — this is a sample preview of the inbox.</DemoNote>
      <div className="surface-card divide-y divide-border/60">
        {providers.slice(0, 4).map((p, i) => (
          <div key={p.id} className="flex items-center gap-3 p-4">
            <Avatar initials={p.initials} gradient={p.gradient} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <div className="truncate text-sm font-bold">{p.name}</div>
                <div className="shrink-0 text-xs text-muted-foreground">{["Now", "2m", "1h", "Yesterday"][i]}</div>
              </div>
              <div className="truncate text-xs text-muted-foreground">{["I'm on my way!", "Sounds good, see you at 11.", "Thanks for booking.", "Job complete — please rate!"][i]}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DeleteAccountButton() {
  const navigate = useNavigate();
  const deleteAccount = useServerFn(deleteMyAccount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setBusy(true);
    setError(null);
    try {
      const result = await deleteAccount();
      if (!result.ok) {
        setError("We couldn't fully delete your account automatically, so our team has been notified to finish it manually.");
      }
      await supabase.auth.signOut();
      await navigate({ to: "/", replace: true });
    } catch {
      setError("Something went wrong deleting your account. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" /> Delete my account
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your GetPros account and data. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p className="text-xs font-medium text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                void handleDelete();
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {busy ? "Deleting…" : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Profile() {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const initials = (profile?.full_name || user?.email || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="surface-card p-6">
        <div className="flex items-center gap-4">
          <Avatar initials={initials} gradient="from-[#2C5CA8] to-[#2FA8C0]" size={64} />
          <div className="min-w-0">
            <div className="truncate text-lg font-bold">{profile?.full_name || "Your account"}</div>
            <div className="truncate text-xs text-muted-foreground">{user?.email}</div>
          </div>
        </div>
        <div className="mt-6 space-y-2 text-sm">
          <Field label="Account type" value={profile?.role === "provider" ? "Service provider" : "Customer"} />
          <Field label="Member since" value={user?.created_at ? new Date(user.created_at).toLocaleDateString("en", { month: "long", year: "numeric" }) : "—"} />
        </div>
        <button
          onClick={async () => {
            await signOut();
            await navigate({ to: "/", replace: true });
          }}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>
        <DeleteAccountButton />
      </div>
      <div className="surface-card p-6">
        <div className="text-sm font-bold">Saved addresses</div>
        <p className="mt-2 text-xs text-muted-foreground">Address book is coming soon. For now, you enter the service address with each booking.</p>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 py-2 last:border-b-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
