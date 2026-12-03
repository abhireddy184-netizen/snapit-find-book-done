import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight, Bell, Bookmark, CalendarDays, Camera, ChevronRight, CreditCard, FileText, Heart, HelpCircle,
  History, Loader2, Lock, LogOut, Mail, MapPin, MessageCircle, Pause, Pencil, Phone, Play, Save, Shield, ShieldCheck, User,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { fetchCustomerBookings } from "@/lib/bookings";
import { AppShell } from "./AppShell";

import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";
import cleaningAsset from "@/assets/scenes/cleaning.webp.asset.json";
import plumbingAsset from "@/assets/uploaded-services/plumbing-service.webp.asset.json";
import electricalAsset from "@/assets/uploaded-services/electrical-service.webp.asset.json";
import hvacAsset from "@/assets/scenes/hvac.webp.asset.json";

const SLIDES = [
  { img: teamAsset.url, title: "Meet verified pros", category: null },
  { img: cleaningAsset.url, title: "Cleaning", category: "cleaning" },
  { img: plumbingAsset.url, title: "Plumbing", category: "plumbing" },
  { img: electricalAsset.url, title: "Electrical", category: "electrical" },
  { img: hvacAsset.url, title: "Heating & cooling", category: "hvac" },
] as const;

const US_STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
const GENDERS = ["Prefer not to say", "Male", "Female", "Non-binary"];

type Address = { street: string; unit: string; city: string; state: string; zip: string };
type Details = { full_name: string; phone: string; gender: string; dob: string; address: Address };
const EMPTY_ADDR: Address = { street: "", unit: "", city: "", state: "", zip: "" };

function str(v: unknown) { return typeof v === "string" ? v : ""; }

function useProfileData() {
  const { user } = useAuth();
  const uid = user?.id;
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const addrRaw = (meta["address"] ?? {}) as Record<string, unknown>;
  const profileQ = useQuery({
    queryKey: ["my-profile", uid],
    enabled: Boolean(uid),
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("full_name, phone, created_at").eq("id", uid as string).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const bookingsQ = useQuery({
    queryKey: ["bookings", "customer-stats", uid],
    enabled: Boolean(uid),
    queryFn: () => fetchCustomerBookings(uid as string),
  });
  const avatarPath = str(meta["avatar_path"]);
  const avatarQ = useQuery({
    queryKey: ["my-avatar", avatarPath],
    enabled: Boolean(avatarPath),
    queryFn: async () => {
      const { data } = await supabase.storage.from("job-media").createSignedUrl(avatarPath, 3600);
      return data?.signedUrl ?? null;
    },
  });
  const details: Details = {
    full_name: profileQ.data?.full_name || str(meta["full_name"]) || "",
    phone: profileQ.data?.phone || "",
    gender: str(meta["gender"]),
    dob: str(meta["dob"]),
    address: { street: str(addrRaw["street"]), unit: str(addrRaw["unit"]), city: str(addrRaw["city"]), state: str(addrRaw["state"]), zip: str(addrRaw["zip"]) },
  };
  return { user, uid, details, avatarPath, avatarUrl: avatarQ.data ?? (str(meta["avatar_url"]) || null), profileQ, bookingsQ };
}

function useAvatarActions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function upload(file: File) {
    if (!user) return;
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("Use a JPG, PNG or WebP photo.");
    if (file.size > 5 * 1024 * 1024) return setError("Photo must be 5 MB or smaller.");
    setBusy(true);
    try {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/avatar/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("job-media").upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      const old = str(user.user_metadata?.["avatar_path"]);
      const { error: metaErr } = await supabase.auth.updateUser({ data: { avatar_path: path } });
      if (metaErr) throw metaErr;
      if (old) void supabase.storage.from("job-media").remove([old]);
      await qc.invalidateQueries({ queryKey: ["my-avatar"] });
    } catch {
      setError("We couldn't upload that photo. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!user) return;
    const old = str(user.user_metadata?.["avatar_path"]);
    setBusy(true);
    await supabase.auth.updateUser({ data: { avatar_path: null } });
    if (old) await supabase.storage.from("job-media").remove([old]);
    await qc.invalidateQueries({ queryKey: ["my-avatar"] });
    setBusy(false);
  }
  return { upload, remove, busy, error };
}

function initialsOf(name: string, fallback: string) {
  return (name || fallback || "?").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function AvatarCircle({ url, initials, size, ring }: { url: string | null; initials: string; size: number; ring?: boolean }) {
  return (
    <span className={`gp-bg-brand grid shrink-0 place-items-center overflow-hidden rounded-full font-extrabold text-white ${ring ? "ring-4 ring-white/40" : ""}`} style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {url ? <img src={url} alt="Profile photo" className="h-full w-full object-cover" /> : initials}
    </span>
  );
}

export function CustomerProfile({ edit }: { edit: boolean }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const logOut = () => void signOut().then(() => window.location.replace("/"));
  const side = [
    { label: "Profile", icon: User, on: true, go: () => void navigate({ to: "/profile" }) },
    { label: "My bookings", icon: CalendarDays, on: false, go: () => void navigate({ to: "/bookings" }) },
    { label: "Saved", icon: Bookmark, on: false, go: () => void navigate({ to: "/dashboard", search: { tab: "saved" } }) },
    { label: "Messages", icon: MessageCircle, on: false, go: () => void navigate({ to: "/dashboard", search: { tab: "messages" } }) },
  ];
  return (
    <AppShell>
      <div className="grid min-w-0 items-start gap-6 pb-10 pt-1 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8 lg:pt-4">
        <nav aria-label="Account" className="gp-panel sticky top-28 hidden p-2 lg:block">
          {side.map((t) => (
            <button key={t.label} type="button" onClick={t.go} aria-current={t.on ? "page" : undefined}
              className={`flex min-h-[46px] w-full items-center gap-2.5 rounded-[12px] px-3 text-left text-[14.5px] font-semibold transition-colors ${t.on ? "gp-bg-brand text-white shadow-[0_10px_22px_-14px_rgba(18,44,107,.8)]" : "hover:bg-muted"}`}>
              <t.icon className={`h-[17px] w-[17px] ${t.on ? "" : "text-secondary-strong"}`} />{t.label}
            </button>
          ))}
          <button type="button" onClick={logOut} className="mt-1 flex min-h-[46px] w-full items-center gap-2.5 rounded-[12px] border-t border-border px-3 text-[14.5px] font-semibold text-[#b2382e] hover:bg-[#fdecea]">
            <LogOut className="h-[17px] w-[17px]" />Log out
          </button>
        </nav>
        <div className="min-w-0">{edit ? <EditProfile /> : <ProfileHub onLogOut={logOut} />}</div>
      </div>
    </AppShell>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning," : h < 18 ? "Good afternoon," : "Good evening,";
}

function ProfileHub({ onLogOut }: { onLogOut: () => void }) {
  const { user, details, avatarUrl, avatarPath, profileQ, bookingsQ } = useProfileData();
  const [hello, setHello] = useState("Hello,");
  useEffect(() => setHello(greeting()), []);
  if (!user || profileQ.isLoading || bookingsQ.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-[180px] animate-pulse rounded-[24px] bg-muted" />
        <div className="grid grid-cols-4 gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />)}</div>
        <div className="h-64 animate-pulse rounded-[18px] bg-muted" />
      </div>
    );
  }
  const bookings = bookingsQ.data ?? [];
  const upcoming = bookings.filter((b) => ["pending", "confirmed", "in_progress"].includes(b.status)).length;
  const completed = bookings.filter((b) => b.status === "completed").length;
  const cancelled = bookings.filter((b) => b.status === "cancelled").length;
  const email = user.email ?? "";
  const verified = Boolean(user.email_confirmed_at);
  const firstName = details.full_name.split(" ")[0] || "there";
  const initials = initialsOf(details.full_name, email);
  const addrSaved = details.address.street ? 1 : 0;
  const checks = [Boolean(details.phone), Boolean(details.address.street), Boolean(avatarPath), verified];
  const pct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const memberSince = user.created_at ? new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;
  const val = (v: string) => v || "—";
  const addrLine = [details.address.street, details.address.unit, details.address.city, [details.address.state, details.address.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");

  return (
    <div className="space-y-5">
      <ProfileHero hello={hello} firstName={firstName} fullName={details.full_name || email} email={email} verified={verified}
        phone={details.phone} place={[details.address.city, details.address.state].filter(Boolean).join(", ")} avatarUrl={avatarUrl} initials={initials} />

      <div className="gp-panel grid grid-cols-4 divide-x divide-border overflow-hidden p-0">
        {[["Bookings", bookings.length], ["Upcoming", upcoming], ["Completed", completed], ["Cancelled", cancelled]].map(([label, n]) => (
          <Link key={label} to="/bookings" className="flex min-h-[72px] min-w-0 flex-col items-center justify-center px-1 py-3 text-center transition-colors hover:bg-muted">
            <span className="text-[22px] font-extrabold leading-none text-primary lg:text-[28px]">{n}</span>
            <span className="mt-1 truncate text-[11.5px] text-muted-foreground">{label}</span>
          </Link>
        ))}
      </div>

      {pct < 100 && (
        <Link to="/profile" search={{ edit: 1 }} className="gp-glass grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[18px] p-3.5">
          <ProgressRing pct={pct} />
          <span className="min-w-0">
            <span className="block text-[14.5px] font-bold">Complete your profile</span>
            <span className="block text-[12.5px] text-muted-foreground">Add your mobile, address… for faster booking</span>
          </span>
          <ArrowRight className="h-5 w-5 text-muted-foreground" />
        </Link>
      )}

      <div className="grid grid-cols-4 gap-2 lg:hidden">
        {([["Bookings", CalendarDays, "/bookings"], ["Saved", Heart, "saved"], ["Addresses", MapPin, "edit"], ["Help", HelpCircle, "/faq"]] as const).map(([label, Icon, to]) => {
          const cls = "gp-panel flex min-h-[84px] flex-col items-center justify-center gap-1.5 p-2 text-[12px] font-semibold transition-transform active:scale-95";
          const inner = <><span className="gp-bg-brand grid h-10 w-10 place-items-center rounded-full text-white"><Icon className="h-[18px] w-[18px]" /></span>{label}</>;
          if (to === "saved") return <Link key={label} to="/dashboard" search={{ tab: "saved" }} className={cls}>{inner}</Link>;
          if (to === "edit") return <Link key={label} to="/profile" search={{ edit: 1 }} className={cls}>{inner}</Link>;
          return <Link key={label} to={to} className={cls}>{inner}</Link>;
        })}
      </div>

      <section className="gp-panel hidden p-6 lg:block">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[22px] font-extrabold tracking-[-0.02em]">Personal details</h2>
            <p className="text-[14px] text-muted-foreground">We use these to fill in your bookings.</p>
          </div>
          <Link to="/profile" search={{ edit: 1 }} className="gp-btn gp-btn-secondary shrink-0"><Pencil className="h-4 w-4" />Edit profile</Link>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-5 text-[14.5px]">
          {[["Full name", details.full_name], ["Email", email], ["Mobile", details.phone], ["Gender", details.gender], ["Date of birth", details.dob ? new Date(`${details.dob}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : ""], ["Home address", addrLine]].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt>
              <dd className="mt-1 break-words font-medium">{val(v ?? "")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="space-y-5 lg:hidden">
        <MenuGroup title="Account">
          <MenuRow icon={User} label="Personal details" sub="Name, mobile, email, address" to="edit" />
          <MenuRow icon={MapPin} label="Saved addresses" sub={`${addrSaved} saved`} to="edit" />
          <MenuRow icon={CreditCard} label="Payment methods" sub="Pay after visit · payment history" to="/bookings" />
          <MenuRow icon={Lock} label="Password & security" to="/reset-password" />
        </MenuGroup>
        <MenuGroup title="Bookings & activity">
          <MenuRow icon={CalendarDays} label="My bookings" sub={`${upcoming} upcoming`} to="/bookings" badge={upcoming || undefined} />
          <MenuRow icon={History} label="Booking history" to="/bookings" />
          <MenuRow icon={Heart} label="Saved services" to="saved" />
          <MenuRow icon={Bell} label="Notifications" to="messages" />
        </MenuGroup>
        <MenuGroup title="Support">
          <MenuRow icon={HelpCircle} label="Help & support" sub="FAQs and contact us" to="/faq" />
          <MenuRow icon={FileText} label="Terms of service" to="/terms" />
          <MenuRow icon={Shield} label="Privacy policy" to="/privacy" />
        </MenuGroup>
        <div className="overflow-hidden rounded-[18px] border border-border bg-card">
          <button type="button" onClick={onLogOut} className="flex min-h-16 w-full items-center gap-3 px-4 text-left text-[15px] font-semibold text-[#b2382e]">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#fdecea]"><LogOut className="h-[18px] w-[18px]" /></span>Log out
          </button>
        </div>
        {memberSince && <p className="text-center text-[12px] text-muted-foreground">Member since {memberSince} · GetPros.ai</p>}
      </div>
    </div>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  const r = 20, c = 2 * Math.PI * r;
  return (
    <span className="relative grid h-12 w-12 shrink-0 place-items-center">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4" className="stroke-muted" />
        <circle cx="24" cy="24" r={r} fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-secondary" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="text-[11px] font-extrabold">{pct}%</span>
    </span>
  );
}

function MenuGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      <div className="divide-y divide-border overflow-hidden rounded-[18px] border border-border bg-card">{children}</div>
    </section>
  );
}

function MenuRow({ icon: Icon, label, sub, to, badge }: { icon: typeof User; label: string; sub?: string; to: string; badge?: number }) {
  const cls = "grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2 transition-colors hover:bg-muted";
  const inner = (
    <>
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary/10 text-secondary-strong"><Icon className="h-[18px] w-[18px]" /></span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold">{label}</span>
        {sub && <span className="block truncate text-[12.5px] text-muted-foreground">{sub}</span>}
      </span>
      <span className="flex items-center gap-2">
        {badge ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#ff6b5b] px-1.5 text-[11px] font-bold text-white">{badge}</span> : null}
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </span>
    </>
  );
  if (to === "edit") return <Link to="/profile" search={{ edit: 1 }} className={cls}>{inner}</Link>;
  if (to === "saved" || to === "messages") return <Link to="/dashboard" search={{ tab: to }} className={cls}>{inner}</Link>;
  return <Link to={to} className={cls}>{inner}</Link>;
}

function ProfileHero(p: { hello: string; firstName: string; fullName: string; email: string; verified: boolean; phone: string; place: string; avatarUrl: string | null; initials: string }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState(false);
  const touchX = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const avatar = useAvatarActions();
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (!playing || hover) return;
    const id = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 4500);
    return () => clearInterval(id);
  }, [playing, hover]);
  const go = (n: number) => { setPlaying(false); setI((n + SLIDES.length) % SLIDES.length); };
  const slide = SLIDES[i]!;
  const glass = "border border-white/24 bg-[rgba(12,22,48,.34)] backdrop-blur-md";
  return (
    <section aria-roledescription="carousel" aria-label="Your profile"
      className="relative min-h-[380px] overflow-hidden rounded-[28px] text-white shadow-[0_30px_60px_-34px_rgba(9,24,64,.95)] sm:min-h-[340px] lg:min-h-[320px]"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onTouchStart={(e) => { setHover(true); touchX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        setHover(false);
        const s = touchX.current, end = e.changedTouches[0]?.clientX;
        if (s != null && end != null && Math.abs(end - s) > 40) go(i + (end < s ? 1 : -1));
        touchX.current = null;
      }}>
      {SLIDES.map((s, n) => (
        <img key={s.img} src={s.img} alt="" aria-hidden loading={n === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1200ms,6000ms] ease-out ${n === i ? "scale-110 opacity-100" : "scale-100 opacity-0"}`} />
      ))}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,24,64,.55)_0%,rgba(9,24,64,.35)_35%,rgba(9,24,64,.92)_100%)] lg:bg-[linear-gradient(100deg,rgba(9,24,64,.95)_0%,rgba(18,44,107,.82)_38%,rgba(9,24,64,.25)_72%,rgba(9,24,64,.1)_100%)]" />

      <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2 sm:inset-x-6 lg:inset-x-auto lg:bottom-6 lg:right-8 lg:top-auto">
        {slide.category ? (
          <Link to="/services/$category" params={{ category: slide.category }} className={`inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ${glass}`}>
            <span className="truncate">{slide.title}</span><ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        ) : (
          <Link to="/services" className={`inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ${glass}`}>
            <span className="truncate">{slide.title}</span><ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        )}
        <div className="flex shrink-0 items-center">
          {SLIDES.map((s, n) => (
            <button key={s.img} type="button" onClick={() => go(n)} aria-label={`Show slide ${n + 1}`} aria-current={n === i}
              className="grid h-9 w-5 place-items-center">
              <span className={`block h-1.5 rounded-full bg-white transition-all ${n === i ? "w-5" : "w-1.5 opacity-60"}`} />
            </button>
          ))}
          <button type="button" onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Pause photos" : "Play photos"} className="ml-1 grid h-9 w-9 place-items-center rounded-full hover:bg-white/15">
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div className="relative flex min-h-[inherit] flex-col justify-end p-4 pt-20 sm:p-6 sm:pt-20 lg:w-[60%] lg:justify-center lg:p-8">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
          <div className="relative">
            <AvatarCircle url={p.avatarUrl} initials={p.initials} size={92} ring />
            <button type="button" onClick={() => fileRef.current?.click()} aria-label="Change profile photo" disabled={avatar.busy}
              className="gp-bg-brand absolute -bottom-0.5 -right-0.5 grid h-9 w-9 place-items-center rounded-full border-2 border-white text-white">
              {avatar.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void avatar.upload(f); e.target.value = ""; }} />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] text-white/75">{p.hello}</p>
            <p className="gp-hero-accent truncate text-[26px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[30px]">{p.firstName}</p>
            <p className="truncate text-[13.5px] text-white/80">{p.fullName}</p>
          </div>
        </div>
        {avatar.error && <p className="mt-2 text-[12.5px] text-[#ffb4ab]">{avatar.error}</p>}
        <div className="mt-4 flex flex-wrap gap-2 text-[12.5px]">
          {p.email && <span className={`inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 ${glass}`}><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{p.email}</span>{p.verified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#6ff2ea]" aria-label="Verified" />}</span>}
          {p.phone && <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${glass}`}><Phone className="h-3.5 w-3.5" />{p.phone}</span>}
          {p.place && <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 sm:inline-flex ${glass}`}><MapPin className="h-3.5 w-3.5" />{p.place}</span>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
          <Link to="/profile" search={{ edit: 1 }} className="gp-btn min-h-9 border border-white/34 bg-white/14 text-white backdrop-blur-md hover:bg-white/25 sm:min-h-11"><Pencil className="h-4 w-4" />Edit profile</Link>
          <Link to="/services" className="gp-btn gp-btn-cta min-h-9 sm:min-h-11">Book a service</Link>
        </div>
      </div>
    </section>
  );
}

function EditProfile() {
  const { user, details, avatarUrl, avatarPath, profileQ } = useProfileData();
  const { refreshProfile } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const avatar = useAvatarActions();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Details | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState(false);
  const loaded = Boolean(user) && !profileQ.isLoading;
  const original = useMemo(() => JSON.stringify(details), [JSON.stringify(details)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loaded && !form) setForm(JSON.parse(original) as Details); }, [loaded, form, original]);
  if (!form || !user) return <div className="h-64 animate-pulse rounded-[18px] bg-muted" />;
  const dirty = JSON.stringify(form) !== original;
  const set = (k: keyof Details, v: string) => setForm({ ...form, [k]: v });
  const setA = (k: keyof Address, v: string) => setForm({ ...form, address: { ...form.address, [k]: v } });

  async function save() {
    if (!form || !user) return;
    const e: Record<string, string> = {};
    if (form.full_name.trim().length < 2) e["full_name"] = "Enter your full name.";
    const digits = form.phone.replace(/\D/g, "");
    if (form.phone && !(digits.length === 10 || (digits.length === 11 && digits.startsWith("1")))) e["phone"] = "Enter a 10-digit US mobile number.";
    if (form.address.zip && !/^\d{5}$/.test(form.address.zip)) e["zip"] = "ZIP must be 5 digits.";
    if (form.dob && new Date(form.dob) > new Date()) e["dob"] = "Date of birth can't be in the future.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true); setSaveError(null);
    try {
      const { error: pErr } = await supabase.from("profiles").update({ full_name: form.full_name.trim(), phone: form.phone.trim() || null }).eq("id", user.id);
      if (pErr) throw pErr;
      const { error: mErr } = await supabase.auth.updateUser({ data: { gender: form.gender, dob: form.dob, address: { ...EMPTY_ADDR, ...form.address } } });
      if (mErr) throw mErr;
      await Promise.all([refreshProfile(), qc.invalidateQueries({ queryKey: ["my-profile"] })]);
      setToast(true);
      setTimeout(() => void navigate({ to: "/profile" }), 900);
    } catch {
      setSaveError("We couldn't save your changes. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const err = (k: string) => errors[k] ? <p className="mt-1 text-[12.5px] text-destructive">{errors[k]}</p> : null;
  const lab = "mb-1.5 block text-[13px] font-semibold";
  return (
    <div className="space-y-5 pb-28 lg:pb-0">
      <div>
        <h1 className="text-[24px] font-extrabold tracking-[-0.02em] lg:text-[28px]">Personal details</h1>
        <p className="text-[14px] text-muted-foreground">Keep these up to date so your pro can reach you.</p>
      </div>

      <section className="gp-panel grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-5">
        <button type="button" onClick={() => fileRef.current?.click()} aria-label="Change profile photo" className="relative rounded-full">
          <AvatarCircle url={avatarUrl} initials={initialsOf(form.full_name, user.email ?? "")} size={72} />
          {avatar.busy && <span className="absolute inset-0 grid place-items-center rounded-full bg-black/40 text-white"><Loader2 className="h-5 w-5 animate-spin" /></span>}
        </button>
        <div className="min-w-0">
          <p className="text-[15px] font-bold">Profile photo</p>
          <p className="text-[12.5px] text-muted-foreground">JPG, PNG or WebP, up to 5 MB.</p>
          <div className="mt-1 flex flex-wrap gap-x-4">
            <button type="button" onClick={() => fileRef.current?.click()} className="min-h-9 text-[13px] font-semibold text-secondary-strong">Upload photo</button>
            {avatarPath && <button type="button" onClick={() => void avatar.remove()} className="min-h-9 text-[13px] font-semibold text-[#b2382e]">Remove photo</button>}
          </div>
          {avatar.error && <p className="text-[12.5px] text-destructive">{avatar.error}</p>}
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void avatar.upload(f); e.target.value = ""; }} />
      </section>

      <section className="gp-panel space-y-4 p-5">
        <h2 className="text-[17px] font-extrabold">Basic info</h2>
        <div><label className={lab} htmlFor="pf-name">Full name</label><input id="pf-name" className="gp-input" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} autoComplete="name" />{err("full_name")}</div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className={lab} htmlFor="pf-phone">Mobile number</label><input id="pf-phone" className="gp-input" type="tel" inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" placeholder="(555) 123-4567" />{err("phone")}</div>
          <div><label className={lab} htmlFor="pf-email">Email</label><input id="pf-email" className="gp-input bg-muted" value={user.email ?? ""} readOnly />
            {user.email_confirmed_at && <p className="mt-1 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#1f8a4c]"><ShieldCheck className="h-3.5 w-3.5" />Verified</p>}</div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className={lab} htmlFor="pf-gender">Gender</label>
            <select id="pf-gender" className="gp-input" value={form.gender || GENDERS[0]} onChange={(e) => set("gender", e.target.value)}>{GENDERS.map((g) => <option key={g}>{g}</option>)}</select></div>
          <div><label className={lab} htmlFor="pf-dob">Date of birth</label><input id="pf-dob" className="gp-input" type="date" value={form.dob} onChange={(e) => set("dob", e.target.value)} />{err("dob")}</div>
        </div>
      </section>

      <section className="gp-panel space-y-4 p-5">
        <div><h2 className="text-[17px] font-extrabold">Home address <span className="text-[13px] font-medium text-muted-foreground">(optional)</span></h2>
          <p className="text-[12.5px] text-muted-foreground">Used as your default service address.</p></div>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
          <div><label className={lab} htmlFor="pf-street">Street address</label><input id="pf-street" className="gp-input" value={form.address.street} onChange={(e) => setA("street", e.target.value)} autoComplete="address-line1" /></div>
          <div><label className={lab} htmlFor="pf-unit">Apt/unit</label><input id="pf-unit" className="gp-input" value={form.address.unit} onChange={(e) => setA("unit", e.target.value)} autoComplete="address-line2" /></div>
        </div>
        <div><label className={lab} htmlFor="pf-city">City</label><input id="pf-city" className="gp-input" value={form.address.city} onChange={(e) => setA("city", e.target.value)} autoComplete="address-level2" /></div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className={lab} htmlFor="pf-state">State</label>
            <select id="pf-state" className="gp-input" value={form.address.state} onChange={(e) => setA("state", e.target.value)}><option value="">Select</option>{US_STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label className={lab} htmlFor="pf-zip">ZIP</label><input id="pf-zip" className="gp-input" inputMode="numeric" maxLength={5} value={form.address.zip} onChange={(e) => setA("zip", e.target.value.replace(/\D/g, ""))} autoComplete="postal-code" />{err("zip")}</div>
        </div>
      </section>

      {saveError && <p className="text-[13px] text-destructive">{saveError}</p>}
      <div className="fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md md:bottom-0 lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto flex max-w-xl justify-end gap-2 lg:max-w-none">
          <Link to="/profile" className="gp-btn gp-btn-secondary flex-1 lg:flex-none">Cancel</Link>
          <button type="button" onClick={() => void save()} disabled={!dirty || saving} className="gp-btn gp-btn-cta flex-1 disabled:opacity-50 lg:flex-none">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save changes
          </button>
        </div>
      </div>
      {toast && <div role="status" className="fixed left-1/2 top-24 z-50 -translate-x-1/2 rounded-full bg-primary px-4 py-2 text-[13.5px] font-semibold text-primary-foreground shadow-lg">Profile saved.</div>}
    </div>
  );
}
