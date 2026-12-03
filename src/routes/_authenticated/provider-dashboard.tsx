import { saveProviderProfile, ensureProviderOnboardingEmail } from "@/lib/provider-profile.functions";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CalendarDays, User, Wrench, Check, X, Loader2, MapPin, LogOut, ShieldAlert, Inbox, ShieldCheck, Clock3, BadgeCheck, Trash2, FileText, ArrowRight, AlertCircle, Wallet } from "lucide-react";
import { isProviderSetupIncomplete } from "@/lib/provider-setup-rules";
import { ProviderDocuments } from "@/components/getpros/ProviderDocuments";
import { AppShell, Avatar, GradientButton } from "@/components/getpros/AppShell";
import { Wordmark } from "@/components/getpros/Logo";

import { useAuth } from "@/lib/auth";
import { fetchProviderBookings, fetchMyProviderProfile, formatBookingDate, type Booking } from "@/lib/bookings";
import { supabase } from "@/integrations/supabase/client";
import { claimProviderInterest } from "@/lib/provider-interest.functions";
import { catalog } from "@/lib/catalog";
import { lookupZip, useResolvedLocation } from "@/lib/us-zip";
import { LocationAutocomplete } from "@/components/getpros/LocationAutocomplete";
import { ProviderWorkSettings } from "@/components/getpros/ProviderWorkSettings";
import { transitionBooking } from "@/lib/schedule";
import { startPayoutOnboarding, refreshPayoutStatus } from "@/lib/payouts.functions";
import { syncMyPayments } from "@/lib/payments.functions";
import { deleteMyAccount } from "@/lib/account.functions";
import { formatCents } from "@/lib/pricing";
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


export const Route = createFileRoute("/_authenticated/provider-dashboard")({
  head: () => ({
    meta: [
      { title: "Provider dashboard — GetPros.ai" },
      { name: "description", content: "Manage jobs, appointments, availability and your provider profile on GetPros." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Provider dashboard — GetPros.ai" },
      { property: "og:description", content: "Manage your GetPros business in one place." },
      { name: "twitter:title", content: "Provider dashboard — GetPros.ai" },
      { name: "twitter:description", content: "Manage your GetPros business in one place." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { tab?: string } => ({
    tab: typeof search["tab"] === "string" && TAB_IDS.includes(search["tab"] as string) ? (search["tab"] as string) : undefined,
  }),
  component: ProviderDashboard,
});

const TAB_IDS = ["requests", "schedule", "work", "earnings", "profile", "documents"];

const tabs = [
  { id: "requests", label: "Find Jobs", icon: Wrench },
  { id: "schedule", label: "My Jobs", icon: CalendarDays },
  { id: "work", label: "Manage Jobs", icon: Clock3 },
  { id: "earnings", label: "My Earnings", icon: Wallet },
  { id: "profile", label: "Pro Profile", icon: User },
  { id: "documents", label: "Documents", icon: FileText },
];

function ProviderDashboard() {
  const { tab: initialTab } = Route.useSearch();
  const [tab, setTab] = useState(initialTab ?? "requests");
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const { user, profile } = useAuth();
  const ensureOnboarding = useServerFn(ensureProviderOnboardingEmail);
  useEffect(() => {
    // Verified pro with an incomplete profile gets one "complete your profile" email (server dedupes).
    if (user?.id) void ensureOnboarding({ data: undefined }).catch(() => {});
  }, [user?.id, ensureOnboarding]);
  const { signOut } = useAuth();
  const PHONE_TABS = tabs.filter((t) => ["requests", "schedule", "earnings", "profile"].includes(t.id));
  return (
    <AppShell hideBottomNav>
      <div className="grid gap-6 pb-[calc(84px+env(safe-area-inset-bottom))] pt-1 lg:grid-cols-[230px_minmax(0,1fr)] lg:pb-4 lg:pt-4">
        {/* Desktop side rail, matched to the GetPros Partner app */}
        <nav aria-label="Partner" className="gp-panel sticky top-24 hidden h-fit p-2 lg:block">
          <div className="px-3 pb-2 pt-1 text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Partner</div>
          {tabs.map((t) => {
            const Icon = t.icon;
            const on = tab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={on ? "page" : undefined}
                className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-[12px] px-3 text-left text-[14.5px] font-semibold transition-colors ${on ? "gp-bg-brand text-white" : "hover:bg-muted"}`}>
                <Icon className={`h-[17px] w-[17px] ${on ? "" : "text-secondary-strong"}`} />{t.label}
              </button>
            );
          })}
          <button type="button" onClick={() => void signOut().then(() => window.location.replace("/pro/login"))}
            className="mt-1 flex min-h-[44px] w-full items-center gap-2.5 rounded-[12px] border-t border-border px-3 text-[14.5px] font-semibold text-[#b2382e] hover:bg-[#fdecea]">
            <LogOut className="h-[17px] w-[17px]" />Log out
          </button>
        </nav>

        <main className="min-w-0">
          <section className="relative mb-5 overflow-hidden rounded-[24px] bg-[#061436] p-5 text-white md:p-7">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(0,168,173,.55),transparent_65%)]" />
            <div className="relative">
              <p className="text-[13px] font-semibold text-white/70">GetPros Partner</p>
              <h1 className="truncate text-[22px] font-extrabold tracking-[-0.02em] md:text-[28px]">{profile?.full_name || "Your business"}</h1>
              <p className="mt-1 text-[13.5px] text-white/75">Manage incoming job requests and your business profile.</p>
            </div>
          </section>
          {(profile?.role === "provider" || profile?.is_provider) && <ResumeSetupCta userId={user?.id} />}
          {profile && profile.role !== "provider" && (
            <div className="mb-4 flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-700 dark:text-amber-400">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Your account is registered as a customer. You can still set up a business profile below, or head to your{" "}
                <Link to="/dashboard" className="font-semibold underline">customer dashboard</Link>.
              </span>
            </div>
          )}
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
          {tab === "requests" && <Requests userId={user?.id} />}
          {tab === "schedule" && <Schedule userId={user?.id} />}
          {tab === "work" && <ProviderWorkSettings userId={user?.id} />}
          {tab === "earnings" && <PayoutSetup />}
          {tab === "profile" && <BusinessProfile />}
          {tab === "documents" && <ProviderDocuments userId={user?.id} />}
        </main>
      </div>

      {/* Phone tabs, matched to the Partner app */}
      <nav aria-label="Partner tabs" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card/95 px-1 pt-1.5 backdrop-blur-md lg:hidden" style={{ paddingBottom: "calc(6px + env(safe-area-inset-bottom))", boxShadow: "0 -10px 28px -18px rgba(25,35,53,.3)" }}>
        {PHONE_TABS.map((t) => {
          const Icon = t.icon;
          const on = tab === t.id;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={on ? "page" : undefined}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[11.5px] font-semibold ${on ? "text-primary" : "text-muted-foreground"}`}>
              <span className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${on ? "bg-[color-mix(in_srgb,var(--secondary)_14%,white)]" : ""}`}><Icon className="h-5 w-5" /></span>
              <span className="max-w-full truncate px-1">{t.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </nav>
    </AppShell>
  );
}

/**
 * Prominent "Resume & Complete Setup" call to action, shown only while the
 * pro's setup is unfinished. Read-only: it never creates or changes setup rows.
 */
function ResumeSetupCta({ userId }: { userId: string | undefined }) {
  const { data } = useQuery({
    queryKey: ["provider-setup-status", userId],
    queryFn: async () => {
      const [{ data: setup }, { data: provider }] = await Promise.all([
        supabase.from("provider_setup").select("state").eq("user_id", userId as string).maybeSingle(),
        supabase.from("provider_profiles").select("verification_status").eq("user_id", userId as string).maybeSingle(),
      ]);
      return isProviderSetupIncomplete(setup?.state, provider?.verification_status);
    },
    enabled: Boolean(userId),
  });
  if (data !== true) return null;
  return (
    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      <span className="setup-incomplete-chip inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" /> Setup Incomplete
      </span>
      <Link
        to="/provider-setup"
        className="setup-resume-cta inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-base font-bold sm:w-auto"
      >
        Resume &amp; Complete Setup
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </Link>
    </div>
  );
}

function useProviderBookings(userId: string | undefined) {
  const syncPayments = useServerFn(syncMyPayments);
  return useQuery({
    queryKey: ["bookings", "provider", userId],
    queryFn: async () => {
      await syncPayments().catch(() => null);
      return fetchProviderBookings(userId as string);
    },
    enabled: Boolean(userId),
  });
}

function EmptyJobs({ title, body }: { title: string; body: string }) {
  return (
    <div className="surface-card p-10 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full text-white" style={{ background: "var(--primary)" }}>
        <Inbox className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-black">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function Requests({ userId }: { userId: string | undefined }) {
  const { data, isLoading, error } = useProviderBookings(userId);
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const [actionError, setActionError] = useState<string | null>(null);

  // Accept/decline goes through the guarded transition helper: the update only
  // matches a row that is still pending, so a double tap or a retry can't
  // accept a job twice or revive a declined one.
  async function setStatus(id: string, status: "confirmed" | "cancelled") {
    setBusyId(id);
    setActionError(null);
    const result = await transitionBooking(id, "pending", status);
    if (!result.ok) setActionError(result.message);
    await queryClient.invalidateQueries({ queryKey: ["bookings", "provider", userId] });
    setBusyId(null);
  }

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox />;

  const bookings = (data ?? []).filter((b) => b.status === "pending");
  if (bookings.length === 0) {
    return <EmptyJobs title="No job requests yet" body="When a customer books you on GetPros, their request will appear here for you to accept or decline." />;
  }

  return (
    <div className="space-y-3">
      {actionError && (
        <p className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">{actionError}</p>
      )}
      {bookings.map((b) => (
        <div key={b.id} className="surface-card p-4">
          <JobRow booking={b} />
          <p className="mt-2 text-xs text-muted-foreground">
            {b.payment_method_id
              ? `Card saved${b.subtotal_cents != null ? ` · job price ${formatCents(b.subtotal_cents)}` : ""}. Accepting places a hold 2 days before the job.`
              : "Waiting for the customer to add a card. You can accept once they do."}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              disabled={busyId === b.id}
              onClick={() => setStatus(b.id, "cancelled")}
              className="flex-1 rounded-full border border-border py-2 text-xs font-semibold hover:bg-muted disabled:opacity-50"
            >
              <X className="mr-1 inline h-3.5 w-3.5" /> Decline
            </button>
            <button
              disabled={busyId === b.id}
              onClick={() => setStatus(b.id, "confirmed")}
              className="flex-1 rounded-full py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Check className="mr-1 inline h-3.5 w-3.5" /> Accept
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function JobRow({ booking }: { booking: Booking }) {
  return (
    <>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Avatar initials={booking.service.slice(0, 2).toUpperCase()} gradient="from-[#2C5CA8] to-[#2FA8C0]" />
        <div className="min-w-0">
          <div className="truncate text-sm font-bold">{booking.service}</div>
          <div className="truncate text-xs text-muted-foreground">
            {formatBookingDate(booking.scheduled_date)} · {booking.scheduled_time}
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold capitalize">{booking.status.replace("_", " ")}</span>
      </div>
      {booking.details && <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{booking.details}</p>}
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span className="truncate">{booking.service_address}</span>
      </div>
    </>
  );
}

function Schedule({ userId }: { userId: string | undefined }) {
  const { data, isLoading, error } = useProviderBookings(userId);
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function move(b: Booking, to: "in_progress" | "completed") {
    setBusyId(b.id);
    setActionError(null);
    const result = await transitionBooking(b.id, b.status, to);
    if (!result.ok) setActionError(result.message);
    await queryClient.invalidateQueries({ queryKey: ["bookings", "provider", userId] });
    setBusyId(null);
  }

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox />;
  const upcoming = (data ?? []).filter((b) => b.status === "confirmed" || b.status === "in_progress");
  if (upcoming.length === 0) {
    return <EmptyJobs title="Nothing scheduled" body="Accepted jobs will show up here with the date, time and service address." />;
  }
  return (
    <div className="space-y-3">
      {actionError && (
        <p className="rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive">{actionError}</p>
      )}
      {upcoming.map((b) => (
        <div key={b.id} className="surface-card p-4">
          <JobRow booking={b} />
          <div className="mt-3 flex flex-wrap gap-2">
            {b.status === "confirmed" ? (
              <button
                disabled={busyId === b.id}
                onClick={() => void move(b, "in_progress")}
                className="flex-1 rounded-full py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50"
                style={{ background: "var(--gradient-primary)" }}
              >
                Start work
              </button>
            ) : (
              <button
                disabled={busyId === b.id}
                onClick={() => void move(b, "completed")}
                className="flex-1 rounded-full py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50"
                style={{ background: "var(--gradient-primary)" }}
              >
                Complete work
              </button>
            )}
          </div>
          {b.status === "in_progress" && (
            <p className="mt-2 text-xs text-muted-foreground">
              In progress. If the job runs past 8:00 PM you can still complete it truthfully — the overrun is recorded.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
      <Loader2 className="h-4 w-4 animate-spin" /> Loading…
    </div>
  );
}

function ErrorBox() {
  return <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">Something went wrong loading your jobs. Please refresh.</div>;
}

function BusinessProfile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const claimInterest = useServerFn(claimProviderInterest);
  const [prefillNote, setPrefillNote] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["provider-profile", user?.id],
    queryFn: async () => {
      // Carry a previous "Register your interest" submission (matched on the
      // account email) into the business profile, without overwriting edits.
      try {
        const claim = await claimInterest({ data: undefined });
        if (claim?.applied && claim.fields.length) {
          setPrefillNote(`We pre-filled your ${claim.fields.join(", ")} from your provider interest registration. Review and save.`);
        }
      } catch {
        /* continuity is best-effort — never block the profile */
      }
      const profile = await fetchMyProviderProfile(user?.id as string);
      let priceCents: number | null = null;
      if (profile?.service_category && user?.id) {
        const cat = catalog.find((c) => c.name === profile.service_category);
        if (cat) {
          const { data: svc } = await supabase
            .from("provider_services")
            .select("price_cents")
            .eq("user_id", user.id)
            .eq("category_slug", cat.slug)
            .maybeSingle();
          priceCents = svc?.price_cents ?? null;
        }
      }
      let hoursCount = 0;
      if (user?.id) {
        const { count } = await supabase
          .from("provider_availability")
          .select("id", { count: "exact", head: true })
          .eq("provider_id", user.id);
        hoursCount = count ?? 0;
      }
      return { profile, priceCents, hoursCount };
    },
    enabled: Boolean(user?.id),
  });
  const profileData = data?.profile ?? null;
  const needsPriceOrHours = Boolean(profileData) && (profileData?.starting_price == null || (data?.hoursCount ?? 0) === 0);

  const [form, setForm] = useState({
    business_name: "",
    service_category: "",
    service_area: "",
    service_zip: "",
    service_radius_miles: "",
    starting_price: "",
    fixed_price: "",
    availability: "",
    phone: "",
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const zipResolved = useResolvedLocation(form.service_zip);
  const zipPlace = zipResolved.kind === "zip" ? zipResolved.place : null;

  const [fixedPriceEdited, setFixedPriceEdited] = useState(false);

  useEffect(() => {
    if (!profileData) return;
    setFixedPriceEdited(false);
    setForm({
      business_name: profileData.business_name ?? "",
      service_category: profileData.service_category ?? "",
      service_area: profileData.service_area ?? "",
      service_zip: profileData.service_zip ?? "",
      service_radius_miles: profileData.service_radius_miles != null ? String(profileData.service_radius_miles) : "",
      starting_price: profileData.starting_price != null ? String(profileData.starting_price) : "",
      fixed_price: data?.priceCents != null ? String(data.priceCents / 100) : "",
      availability: profileData.availability ?? "",
      phone: profileData.phone ?? "",
      bio: profileData.bio ?? "",
    });
  }, [data, profileData]);


  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setMessage(null);
    if (form.business_name.trim().length < 2) {
      setError("Please enter your business name.");
      return;
    }
    if (form.service_zip && !/^\d{5}$/.test(form.service_zip)) {
      setError("Service ZIP must be a 5-digit US ZIP code.");
      return;
    }
    if (form.service_zip && !(zipPlace ?? (await lookupZip(form.service_zip)))) {
      setError(`${form.service_zip} isn’t a recognized US ZIP code.`);
      return;
    }
    const radius = form.service_radius_miles ? Number(form.service_radius_miles) : null;
    if (radius != null && (!Number.isFinite(radius) || radius < 1 || radius > 200)) {
      setError("Service radius must be between 1 and 200 miles.");
      return;
    }
    setSaving(true);
    const payload = {
      business_name: form.business_name.trim(),
      service_category: form.service_category || null,
      service_area: form.service_area || null,
      service_zip: form.service_zip || null,
      service_radius_miles: radius,
      starting_price: form.starting_price ? Number(form.starting_price) : null,
      availability: form.availability || null,
      phone: form.phone.trim() || null,
      bio: form.bio || null,
    };

    const { error: upsertError } = await saveProviderProfile({ data: payload }).catch((e: unknown) => ({
      error: e instanceof Error ? e.message : "We couldn't save your business profile.",
    }));
    setSaving(false);
    if (upsertError) {
      setError(upsertError);
      return;
    }
    const cat = catalog.find((c) => c.name === form.service_category);
    if (cat && fixedPriceEdited) {
      const fixed = form.fixed_price ? Math.round(Number(form.fixed_price) * 100) : null;
      if (fixed != null && fixed > 0) {
        const { error: svcError } = await supabase
          .from("provider_services")
          .upsert(
            { user_id: user.id, category_slug: cat.slug, category_label: cat.name, is_primary: true, price_cents: fixed },
            { onConflict: "user_id,category_slug" },
          );
        if (svcError) {
          setError(svcError.message);
          return;
        }
      }
    }
    setMessage("Business profile saved.");
    await queryClient.invalidateQueries({ queryKey: ["provider-profile", user.id] });
  }

  const status = profileData?.verification_status ?? "unverified";
  const verified = status === "verified";
  if (isLoading) return <Loading />;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form onSubmit={save} className="surface-card p-6">
        <div className="flex items-center gap-3">
          <GpbMark />
          <div>
            <h2 className="text-lg font-black">Business profile</h2>
            <p className="text-sm text-muted-foreground">This is what customers will see once provider listings go live.</p>
          </div>
        </div>
        {needsPriceOrHours && (
          <div className="mt-4 rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3">
            <p className="text-sm font-semibold text-foreground">Add your price and hours so customers can book you</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="#starting-price" className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">Add a price</a>
              <Link to="/provider-dashboard" search={{ tab: "work" }} className="inline-flex min-h-11 items-center rounded-full border border-primary/40 px-4 text-sm font-bold text-primary">Set hours</Link>
            </div>
          </div>
        )}
        {prefillNote && (
          <p className="mt-4 rounded-xl border border-primary/25 bg-primary/5 px-3 py-2 text-xs font-medium text-primary">
            {prefillNote}
          </p>
        )}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">

          <Input label="Business name" value={form.business_name} onChange={(v) => setForm({ ...form, business_name: v })} placeholder="Rivera Plumbing Co." />
          <Select label="Service category" value={form.service_category} onChange={(v) => setForm({ ...form, service_category: v })} />
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Service ZIP code</span>
            <LocationAutocomplete
              mode="zip"
              suppressInvalidMessage

              value={form.service_zip}
              onChange={(v: string) => setForm({ ...form, service_zip: v })}
              aria-label="Service ZIP code"
              placeholder="75034"
              showIcon={false}
              className="mt-1"
              fieldClassName="rounded-xl border border-border bg-background px-3 py-2.5 focus-within:border-primary"
            />
            {zipPlace && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                <MapPin className="h-3 w-3" /> {zipPlace.city}, {zipPlace.state}
              </p>
            )}
            {zipResolved.kind === "invalid-zip" && (
              <p className="mt-1 text-xs font-medium text-destructive">{zipResolved.message}</p>
            )}
          </div>
          <Input
            label="Service radius (miles)"
            value={form.service_radius_miles}
            onChange={(v) => setForm({ ...form, service_radius_miles: v.replace(/[^0-9]/g, "").slice(0, 3) })}
            placeholder="25"
          />
          <Input label="Service area (description)" value={form.service_area} onChange={(v) => setForm({ ...form, service_area: v })} placeholder="Frisco, Plano & north Dallas" />
          <div id="starting-price">
            <Input label="Starting price ($)" value={form.starting_price} onChange={(v) => setForm({ ...form, starting_price: v.replace(/[^0-9.]/g, "") })} placeholder="e.g. 75" />
          </div>
          <Input
            label="Fixed job price ($)"
            value={form.fixed_price}
            onChange={(v) => {
              setFixedPriceEdited(true);
              setForm({ ...form, fixed_price: v.replace(/[^0-9.]/g, "") });
            }}
            placeholder="e.g. 75"
          />
          <Input label="Availability" value={form.availability} onChange={(v) => setForm({ ...form, availability: v })} placeholder="Mon–Fri, 8am–6pm" />
          <Input label="Contact phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v.slice(0, 40) })} placeholder="(214) 555-0142" />
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          Your ZIP and radius decide which customer searches you appear in. Leave them blank and you won’t show up in
          location-based results.
        </p>
        <div className="mt-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">About your business</label>
          <textarea
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            rows={5}
            placeholder="Tell customers what you do and why they can trust you."
            className="mt-1 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"
          />
        </div>

        {error && <p className="mt-3 text-xs font-medium text-destructive">{error}</p>}
        {message && <p className="mt-3 text-xs font-medium text-mint-ink">{message}</p>}

        <div className="mt-5">
          <GradientButton type="submit" disabled={saving}>
            {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save profile"}
          </GradientButton>
        </div>
      </form>

      <div className="space-y-4">
        <VerificationCard
          status={status}
          verified={verified}
          profileComplete={Boolean(profileData?.business_name && profileData?.service_category && profileData?.service_zip)}
        />
        <PayoutSetup />


        <div className="flex flex-wrap gap-2">
          <button
            onClick={async () => {
              await signOut();
              await navigate({ to: "/", replace: true });
            }}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
          <DeleteProviderAccountButton />
        </div>
      </div>
    </div>
  );
}

function DeleteProviderAccountButton() {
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
            This permanently deletes your GetPros account and business profile. This can't be undone.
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
  );
}

/** The real GetPros app icon, reused to badge dashboard sections. */
function GpbMark() {
  return <Wordmark size={20} />;
}

function PayoutSetup() {
  const { user } = useAuth();
  const start = useServerFn(startPayoutOnboarding);
  const refresh = useServerFn(refreshPayoutStatus);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: acct } = useQuery({
    queryKey: ["payout-account", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("provider_payout_accounts")
        .select("charges_enabled, payouts_enabled, details_submitted")
        .eq("provider_id", user!.id)
        .maybeSingle();
      return data;
    },
  });
  useEffect(() => {
    void refresh()
      .then(() => qc.invalidateQueries({ queryKey: ["payout-account"] }))
      .catch(() => null);
  }, [refresh, qc]);
  const ready = Boolean(acct?.charges_enabled && acct?.payouts_enabled);

  return (
    <div className="surface-card p-5">
      <div className="flex items-center gap-2 text-sm font-bold">
        {ready ? <BadgeCheck className="h-4 w-4 text-mint-ink" /> : <Clock3 className="h-4 w-4 text-muted-foreground" />}
        Set up payouts
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {ready
          ? "Payouts are active. Customer payments reach your bank on Stripe's normal schedule."
          : acct?.details_submitted
            ? "Stripe is reviewing your details. You can take new bookings once payouts are active."
            : "Connect a bank account with Stripe so you can get paid. New bookings open once payouts are active."}
      </p>
      {!ready && (
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const r = await start();
            if ("url" in r) window.location.href = r.url;
            else {
              setError(r.error);
              setBusy(false);
            }
          }}
          className="mt-3 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {acct ? "Continue payout setup" : "Set up payouts"}
        </button>
      )}
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}


function VerificationCard({
  status,
  verified,
  profileComplete,
}: {
  status: string;
  verified: boolean;
  profileComplete: boolean;
}) {
  const inReview = !verified && (status === "pending" || status === "in_review" || status === "submitted");
  const steps = [
    { label: "Account created", done: true },
    { label: "Business profile completed", done: profileComplete },
    { label: "GetPros team review", done: verified },
  ];
  const completed = steps.filter((s) => s.done).length;
  const pct = Math.round((completed / steps.length) * 100);

  const state = verified
    ? { label: "Verified provider", tone: "bg-mint/20 text-mint-ink", icon: ShieldCheck }
    : !profileComplete
      ? { label: "Complete your business profile", tone: "bg-muted text-foreground", icon: ShieldAlert }
      : inReview
        ? { label: "Verification pending", tone: "bg-amber-500/15 text-amber-700", icon: Clock3 }
        : { label: "Ready for GetPros review", tone: "bg-amber-500/15 text-amber-700", icon: Clock3 };
  const StateIcon = state.icon;

  return (
    <div className="surface-card p-5">
      <div className="flex items-center gap-3">
        <GpbMark />
        <div>
          <div className="text-sm font-bold">Verification</div>
          <div className="text-xs text-muted-foreground">GetPros provider trust check</div>
        </div>
      </div>

      <div className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${state.tone}`}>
        <StateIcon className="h-3.5 w-3.5" />
        {state.label}
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, background: "var(--primary)" }}
        />
      </div>
      <p className="mt-1.5 text-xs font-semibold text-muted-foreground">{completed} of {steps.length} steps complete</p>

      <ul className="mt-4 space-y-2">
        {steps.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-xs font-medium">
            {s.done ? (
              <BadgeCheck className="h-4 w-4 shrink-0 text-mint-ink" />
            ) : (
              <Clock3 className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className={s.done ? "" : "text-muted-foreground"}>{s.label}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-xs text-muted-foreground">
        {verified
          ? "Your verified badge is visible to customers."
          : !profileComplete
            ? "Add your business name, service category and service ZIP so GetPros can review your listing. Nothing has been submitted yet."
            : inReview
              ? "Your details are with the GetPros team. No badge is shown to customers until the review completes."
              : "Submitted — GetPros reviews new pros within 2 business days."}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Status: <span className="capitalize">{status.replace(/_/g, " ")}</span></p>
    </div>
  );
}



function Input({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? ""}
        className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
      />
    </label>
  );
}

function Select({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
      >
        <option value="">Select a category</option>
        {catalog.map((c) => (
          <option key={c.slug} value={c.name}>{c.name}</option>
        ))}
      </select>
    </label>
  );
}
