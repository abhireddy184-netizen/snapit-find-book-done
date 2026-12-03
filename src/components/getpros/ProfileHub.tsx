import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Mail, Phone, ShieldCheck, Pencil, CalendarDays, ArrowRight, Heart, MapPin, HelpCircle, User, CreditCard, Lock,
  History, Bell, FileText, Shield, LogOut, Save, Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchCustomerBookings } from "@/lib/bookings";
import { catalog } from "@/lib/catalog";
import { categoryScene } from "@/lib/scenes";
import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";
import { initialsOf, AccountSectionHead } from "./AccountFrame";

type Slide = { img: string; title: string; to: string; params?: Record<string, string> };
const SLIDES: Slide[] = [
  { img: teamAsset.url, title: "Verified pros near you", to: "/services" },
  ...catalog
    .filter((c) => categoryScene(c.slug))
    .slice(0, 8)
    .map((c) => ({ img: categoryScene(c.slug)!, title: c.name, to: "/services/$category", params: { category: c.slug } })),
];

function useProfileRow(userId: string | undefined) {
  return useQuery({
    queryKey: ["profile-row", userId],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name, phone, created_at").eq("id", userId as string).maybeSingle();
      return data;
    },
    enabled: Boolean(userId),
  });
}

/* ---------- Hero: rotating photo background + identity ---------- */
function ProfileHero({ name, email, verified, phone }: { name: string; email: string; verified: boolean; phone: string | null }) {
  const first = name.split(" ")[0] || name;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const touchX = useRef<number | null>(null);
  const go = (d: number) => setI((x) => (x + d + SLIDES.length) % SLIDES.length);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!paused.current && !document.hidden) go(1); }, 4500);
    return () => clearInterval(t);
  }, []);
  const s = SLIDES[i]!;
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Profile"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onTouchStart={(e) => { paused.current = true; touchX.current = e.touches[0]!.clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0]!.clientX - (touchX.current ?? e.changedTouches[0]!.clientX);
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
        setTimeout(() => (paused.current = false), 4000);
      }}
      className="relative isolate flex min-h-[380px] flex-col overflow-hidden rounded-[28px] bg-[#061436] text-white shadow-[0_30px_60px_-34px_rgba(9,24,64,.95)] sm:min-h-[340px] lg:min-h-[320px]"
    >
      {SLIDES.map((sl, k) => (
        <div key={sl.img + k} aria-hidden={k !== i} className={`absolute inset-0 -z-20 transition-opacity duration-[1200ms] ease-out ${k === i ? "opacity-100" : "opacity-0"}`}>
          <img src={sl.img} alt="" loading={k === 0 ? "eager" : "lazy"} className={`h-full w-full object-cover ${k === i ? "gp-kenburns" : ""}`} />
        </div>
      ))}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(9,24,64,.55)_0%,rgba(9,24,64,.35)_35%,rgba(9,24,64,.92)_100%)] lg:bg-[linear-gradient(100deg,rgba(9,24,64,.95)_0%,rgba(18,44,107,.82)_38%,rgba(9,24,64,.25)_72%,rgba(9,24,64,.1)_100%)]" />

      <div className="flex flex-1 flex-col justify-end gap-4 p-4 sm:p-6 lg:max-w-[60%] lg:justify-center lg:p-8">
        <div className="flex items-center gap-4 sm:gap-5">
          <span className="gp-bg-brand grid h-[92px] w-[92px] shrink-0 place-items-center rounded-full text-[30px] font-extrabold shadow-[0_14px_30px_-12px_rgba(9,24,64,.7)] ring-4 ring-white/40">{initialsOf(name)}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-white/75">{greet},</p>
            <h1 className="truncate text-[26px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[30px]"><span className="gp-hero-accent">{first}</span></h1>
            <p className="mt-0.5 truncate text-[13.5px] text-white/80">{name}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-[12.5px]">
          <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-white/25 bg-[rgba(12,22,48,.34)] px-3 py-1.5 backdrop-blur-md">
            <Mail className="h-[13px] w-[13px] shrink-0" /><span className="truncate">{email}</span>{verified && <ShieldCheck className="h-[13px] w-[13px] shrink-0 text-[#6ff2ea]" />}
          </span>
          {phone && <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[rgba(12,22,48,.34)] px-3 py-1.5 backdrop-blur-md"><Phone className="h-[13px] w-[13px]" />{phone}</span>}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link to="/profile" search={{ edit: 1 } as never} className="gp-btn gp-btn-sm border-white/35 bg-white/15 text-white backdrop-blur-md hover:bg-white/25 sm:min-h-[44px] sm:px-5"><Pencil className="h-3.5 w-3.5" />Edit profile</Link>
          <Link to="/services" className="gp-btn gp-btn-cta gp-btn-sm sm:min-h-[44px] sm:px-5"><CalendarDays className="h-3.5 w-3.5" />Book a service</Link>
        </div>
      </div>

      <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-3 sm:inset-x-6 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:top-auto lg:flex-col lg:items-end">
        <Link to={s.to as "/"} {...(s.params ? { params: s.params as never } : {})}
          className="inline-flex max-w-[65%] items-center gap-1.5 truncate rounded-full border border-white/25 bg-[rgba(12,22,48,.34)] px-3 py-1.5 text-[12.5px] font-semibold backdrop-blur-md hover:bg-white/25 lg:max-w-none">
          <span className="truncate">{s.title}</span><ArrowRight className="h-[13px] w-[13px] shrink-0" />
        </Link>
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose photo">
          {SLIDES.map((sl, k) => (
            <button key={sl.img + k} type="button" role="tab" aria-selected={k === i} aria-label={sl.title} onClick={() => setI(k)}
              className={`h-1.5 rounded-full transition-all duration-300 ${k === i ? "w-5 bg-white" : "w-1.5 bg-white/45 hover:bg-white/70"}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Row({ to, href, icon: Icon, label, sub, badge, danger = false, onClick }: {
  to?: string; href?: string; icon: typeof User; label: string; sub?: string; badge?: number; danger?: boolean; onClick?: () => void;
}) {
  const inner = (
    <>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${danger ? "bg-[#fdecea] text-[#b2382e]" : "bg-[color-mix(in_srgb,var(--secondary)_11%,white)] text-secondary-strong"}`}><Icon className="h-[18px] w-[18px]" /></span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-semibold ${danger ? "text-[#b2382e]" : ""}`}>{label}</span>
        {sub && <span className="block truncate text-[12.5px] text-muted-foreground">{sub}</span>}
      </span>
      {!!badge && <span className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[#e37f58] px-1.5 text-[11.5px] font-bold text-white">{badge}</span>}
      {!danger && <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />}
    </>
  );
  const cls = "group flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60 active:bg-muted";
  return <li>{onClick ? <button type="button" onClick={onClick} className={cls}>{inner}</button> : <a href={href ?? to} className={cls}>{inner}</a>}</li>;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 px-1 font-sans text-[12px] font-bold uppercase tracking-[0.08em] text-muted-foreground">{title}</h3>
      <ul className="gp-panel divide-y divide-border overflow-hidden !rounded-[16px]">{children}</ul>
    </section>
  );
}

/** /profile hub matched to the GetPros web app (/account). */
export function ProfileHub({ extra }: { extra?: ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const row = useProfileRow(user?.id);
  const bookings = useQuery({ queryKey: ["bookings", "customer", user?.id], queryFn: () => fetchCustomerBookings(user!.id), enabled: Boolean(user?.id) });
  if (!user || row.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-[180px] animate-pulse rounded-[24px] bg-muted" />
        <div className="grid grid-cols-4 gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-[12px] bg-muted" />)}</div>
        <div className="h-64 animate-pulse rounded-[20px] bg-muted" />
      </div>
    );
  }
  const name = row.data?.full_name || profile?.full_name || user.email || "You";
  const phone = row.data?.phone ?? null;
  const verified = Boolean(user.email_confirmed_at);
  const list = bookings.data;
  const up = list?.filter((b) => ["pending", "confirmed", "pending_match", "in_progress"].includes(b.status)).length;
  const stats: Array<[string, number | undefined]> = [
    ["Bookings", list?.length],
    ["Upcoming", up],
    ["Completed", list?.filter((b) => b.status === "completed").length],
    ["Cancelled", list?.filter((b) => b.status === "cancelled").length],
  ];
  const missing = [!phone && "mobile", !verified && "email", !row.data?.full_name && "name"].filter(Boolean) as string[];
  const complete = Math.round(((3 - missing.length) / 3) * 100);
  const since = new Date(row.data?.created_at ?? user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const doLogout = () => void signOut().then(() => window.location.replace("/"));

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <ProfileHero name={name} email={user.email ?? ""} verified={verified} phone={phone} />

      <section className="gp-panel grid grid-cols-4 divide-x divide-border !rounded-[16px]">
        {stats.map(([label, n]) => (
          <a key={label} href="/bookings" className="flex flex-col items-center gap-0.5 px-1 py-3.5 transition-colors hover:bg-muted/60 lg:py-5">
            {n === undefined ? <span className="h-7 w-7 animate-pulse rounded bg-muted" /> : <b className="text-[22px] font-extrabold leading-none text-primary lg:text-[28px]">{n}</b>}
            <span className="text-[11.5px] font-semibold text-muted-foreground lg:text-[13px]">{label}</span>
          </a>
        ))}
      </section>

      {missing.length > 0 && (
        <Link to="/profile" search={{ edit: 1 } as never} className="gp-glass flex items-center gap-3 rounded-[18px] p-3.5 transition-shadow hover:shadow-[0_2px_8px_-3px_rgba(25,35,53,.08),0_28px_56px_-24px_rgba(25,35,53,.22)]">
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--muted)" strokeWidth="3.5" /><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--secondary)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${(complete / 100) * 97.4} 97.4`} /></svg>
            <b className="text-[12px]">{complete}%</b>
          </span>
          <span className="min-w-0 flex-1"><b className="block text-[14.5px]">Complete your profile</b><span className="block truncate text-[12.5px] text-muted-foreground">Add your {missing.join(", ")} for faster booking</span></span>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Link>
      )}

      <section className="grid grid-cols-4 gap-2 lg:hidden">
        {([["/bookings", "Bookings", CalendarDays], ["/dashboard?tab=saved", "Saved", Heart], ["/profile?addresses=1", "Address", MapPin], ["/faq", "Help", HelpCircle]] as const).map(([href, label, Ic]) => (
          <a key={href} href={href} className="gp-panel flex flex-col items-center gap-1.5 !rounded-[16px] px-1 py-3 transition-transform active:scale-95">
            <span className="gp-bg-brand flex h-10 w-10 items-center justify-center rounded-full text-white"><Ic className="h-[18px] w-[18px]" /></span>
            <span className="text-[12px] font-semibold">{label}</span>
          </a>
        ))}
      </section>

      <section className="gp-panel hidden !rounded-[16px] p-6 lg:block">
        <div className="mb-5 flex items-center gap-4">
          <div className="min-w-0 flex-1"><h2 className="text-[22px] font-extrabold">Personal details</h2><p className="text-[14px] text-muted-foreground">We use these to fill in your bookings.</p></div>
          <Link to="/profile" search={{ edit: 1 } as never} className="gp-btn gp-btn-secondary"><Pencil className="h-[15px] w-[15px]" />Edit profile</Link>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-[14.5px]">
          {([["Full name", name], ["Email", user.email ?? "—"], ["Mobile", phone || "—"], ["Account type", profile?.role === "provider" ? "Service provider" : "Customer"], ["Email status", verified ? "Verified" : "Not verified yet"], ["Member since", since]] as const).map(([k, v]) => (
            <div key={k} className="min-w-0"><dt className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt><dd className="truncate">{v}</dd></div>
          ))}
        </dl>
        <a href="/profile?addresses=1" className="mt-5 flex items-center gap-3 rounded-[14px] border border-border p-3.5 hover:bg-muted/50"><MapPin className="h-[18px] w-[18px] text-secondary" /><span className="min-w-0 flex-1"><b className="block text-[14.5px]">Saved addresses</b><span className="block text-[12.5px] text-muted-foreground">Home, work and other places — your default fills in bookings</span></span><ArrowRight className="h-4 w-4 text-muted-foreground" /></a>
        {extra && <div className="mt-6 border-t border-border pt-4">{extra}</div>}
      </section>

      <div className="flex flex-col gap-5 lg:hidden">
        <Group title="Account">
          <Row href="/profile?edit=1" icon={User} label="Personal details" sub="Name, mobile, email" />
          <Row href="/profile?addresses=1" icon={MapPin} label="Saved addresses" sub="Home, work and other places" />
          <Row href="/bookings" icon={CreditCard} label="Payment methods" sub="Card is added per booking · receipts" />
          <Row href="/reset-password" icon={Lock} label="Password & security" />
        </Group>
        <Group title="Bookings & activity">
          <Row href="/bookings" icon={CalendarDays} label="My bookings" sub={up !== undefined ? `${up} upcoming` : undefined} />
          <Row href="/bookings" icon={History} label="Booking history" />
          <Row href="/dashboard?tab=saved" icon={Heart} label="Saved pros" />
          <Row href="/dashboard?tab=messages" icon={Bell} label="Messages" />
        </Group>
        <Group title="Support">
          <Row href="/faq" icon={HelpCircle} label="Help & support" sub="FAQs and contact us" />
          <Row href="/terms" icon={FileText} label="Terms of service" />
          <Row href="/privacy" icon={Shield} label="Privacy policy" />
        </Group>
        <ul className="gp-panel overflow-hidden !rounded-[16px]"><Row icon={LogOut} label="Log out" danger onClick={doLogout} /></ul>
        {extra && <div className="px-1">{extra}</div>}
        <p className="text-center text-[12px] text-muted-foreground">Member since {since} · GetPros.ai</p>
      </div>
    </div>
  );
}

/* ---------- Edit profile (/profile?edit=1) ---------- */
export function EditProfile() {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const row = useProfileRow(user?.id);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const loaded = useRef(false);
  useEffect(() => {
    if (row.data && !loaded.current) { loaded.current = true; setFullName(row.data.full_name ?? profile?.full_name ?? ""); setPhone(row.data.phone ?? ""); }
  }, [row.data, profile?.full_name]);
  const dirty = row.data ? fullName !== (row.data.full_name ?? "") || phone !== (row.data.phone ?? "") : false;
  const fmtPhone = (v: string) => {
    const d = v.replace(/\D/g, "").replace(/^1/, "").slice(0, 10);
    return d.length < 4 ? d : d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  };
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (fullName.trim().length < 2) er.fullName = "Enter your full name.";
    if (phone && phone.replace(/\D/g, "").length !== 10) er.phone = "Enter a 10-digit US mobile number.";
    setErrs(er);
    setMsg(null);
    if (Object.keys(er).length || !user) return;
    setBusy(true);
    const digits = phone.replace(/\D/g, "");
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim(), phone: phone || null, phone_e164: digits.length === 10 ? `+1${digits}` : null })
      .eq("id", user.id);
    setBusy(false);
    if (error) {
      setMsg({ ok: false, text: error.code === "23505" ? "That mobile number is already used on another account." : "We couldn't save your changes. Please try again." });
      return;
    }
    void qc.invalidateQueries({ queryKey: ["profile-row"] });
    setMsg({ ok: true, text: "Profile saved." });
    setTimeout(() => window.location.assign("/profile"), 600);
  }
  const field = (err?: string) => `gp-input mt-1.5 ${err ? "!border-destructive" : ""}`;
  if (!user || row.isLoading) return <div className="gp-panel flex flex-col gap-4 p-5">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-[12px] bg-muted" />)}</div>;
  return (
    <>
      <AccountSectionHead title="Personal details" sub="Keep these up to date so your pro can reach you." />
      <form onSubmit={save} noValidate className="flex flex-col gap-5 pb-24 lg:pb-0">
        {!user.email_confirmed_at && <div className="rounded-[14px] border border-[#224188]/25 bg-[#e6eefc] px-4 py-3 text-[14px]">Please confirm your email address using the link we sent you.</div>}
        {msg && <div role="status" className={`rounded-[14px] px-4 py-3 text-[14px] font-medium ${msg.ok ? "border border-success/30 bg-[#e3f3ee] text-success" : "border border-destructive/30 bg-destructive/10 text-destructive"}`}>{msg.text}</div>}
        <section className="gp-panel flex items-center gap-4 !rounded-[16px] p-4">
          <span className="gp-bg-brand grid h-[72px] w-[72px] shrink-0 place-items-center rounded-full text-2xl font-extrabold text-white">{initialsOf(fullName || user.email || "?")}</span>
          <div className="min-w-0 flex-1">
            <b className="block">Profile photo</b>
            <span className="block text-[12.5px] text-muted-foreground">Your initials are shown to pros on your bookings.</span>
          </div>
        </section>
        <section className="gp-panel flex flex-col gap-4 !rounded-[16px] p-4 md:p-6">
          <h3 className="font-sans font-bold tracking-normal">Basic info</h3>
          <label className="block text-sm font-semibold">Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className={field(errs.fullName)} />
            {errs.fullName && <span className="mt-1 block text-xs font-medium text-destructive">{errs.fullName}</span>}
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-semibold">Mobile number
              <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(fmtPhone(e.target.value))} autoComplete="tel-national" placeholder="(512) 555-0100" className={field(errs.phone)} />
              {errs.phone && <span className="mt-1 block text-xs font-medium text-destructive">{errs.phone}</span>}
            </label>
            <label className="block text-sm font-semibold">
              <span className="flex items-center justify-between">Email{user.email_confirmed_at ? <span className="flex items-center gap-1 text-xs text-success"><ShieldCheck className="h-3 w-3" />Verified</span> : <span className="text-xs font-normal text-muted-foreground">Not verified yet</span>}</span>
              <input value={user.email ?? ""} readOnly className="gp-input mt-1.5 bg-muted text-muted-foreground" />
            </label>
          </div>
        </section>
        <div className="fixed inset-x-0 z-30 flex gap-2.5 border-t border-border bg-card/95 px-4 py-2.5 backdrop-blur-md lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none" style={{ bottom: "calc(66px + env(safe-area-inset-bottom))" }}>
          <a href="/profile" className="gp-btn gp-btn-secondary flex-1 lg:flex-none">Cancel</a>
          <button type="submit" disabled={busy || !dirty} className="gp-btn gp-btn-cta flex-[2] lg:flex-none">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-[15px] w-[15px]" />Save changes</>}</button>
        </div>
      </form>
    </>
  );
}
