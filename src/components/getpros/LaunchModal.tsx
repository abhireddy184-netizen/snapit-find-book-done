import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bell, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";
import { joinLaunchWaitlist } from "@/lib/launch.functions";
import { launchCopy, launchErrorText } from "@/lib/launch-copy";
import { usePreferredLanguage } from "@/lib/language-preference";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categorySlug: string;
  serviceSlug?: string | undefined;
  serviceLabel?: string | undefined;
  zip?: string | undefined;
};

/** One responsive Early Access modal for every customer booking entry point. */
export function LaunchModal({ open, onOpenChange, categorySlug, serviceSlug, serviceLabel, zip }: Props) {
  const { user, profile } = useAuth();
  const { language, chooseLanguage } = usePreferredLanguage();
  const t = launchCopy(language);
  const join = useServerFn(joinLaunchWaitlist);
  const [email, setEmail] = useState("");
  const [zipIn, setZipIn] = useState(zip ?? "");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [duplicate, setDuplicate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (user?.email && !email) setEmail(user.email); }, [user, email]);
  useEffect(() => { if (zip) setZipIn(zip); }, [zip]);
  useEffect(() => { if (open) { setState("idle"); setDuplicate(false); setError(null); } }, [open]);

  const zipOk = /^\d{5}$/.test(zipIn);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const service = serviceLabel?.trim() || "this service";
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOk || !zipOk || !consent) return;
    setState("busy"); setError(null);
    try {
      const r = await join({ data: { email: email.trim(), zip: zipIn, categorySlug, consent: true, ...(serviceSlug ? { serviceSlug } : {}), ...(serviceLabel ? { serviceLabel } : {}) } });
      if (!r.ok) { setError(launchErrorText(r.message, language)); setState("idle"); return; }
      setDuplicate(r.duplicate);
      setState("done");
    } catch {
      setError(t.error); setState("idle");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent lang={language} className="max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-md gap-0 overflow-y-auto rounded-[24px] p-0 motion-reduce:!animate-none">
        <div className="gp-bg-brand rounded-t-[24px] px-6 pb-6 pt-5 text-white">
          <div className="flex items-center justify-between gap-3 pr-8">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15"><Sparkles className="h-5 w-5" aria-hidden /></span>
            <div role="group" aria-label={t.langGroupLabel} className="inline-flex rounded-full border border-white/25 bg-white/10 p-0.5 text-xs font-semibold">
              {(["en", "es"] as const).map((option) => (
                <button key={option} type="button" lang={option} aria-pressed={language === option} onClick={() => chooseLanguage(option)} className={cn("min-h-8 rounded-full px-2.5", language === option ? "bg-white text-primary" : "text-white/85")}>
                  {option === "en" ? "EN" : "Español"}
                </button>
              ))}
            </div>
          </div>
          <DialogTitle className="mt-4 text-2xl font-extrabold leading-tight text-white">{t.title}</DialogTitle>
          <DialogDescription className="mt-2 text-[14.5px] leading-relaxed text-white/85">{t.description(service)}</DialogDescription>
        </div>
        <div className="p-5 sm:p-6">
          {state === "done" ? (
            <div role="status" className="text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden />
              <p className="mt-3 font-bold">{duplicate ? t.duplicate : t.saved}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t.confirmation(service, zipIn)}</p>
              <p className="mt-2 text-xs text-muted-foreground">{t.noBooking}</p>
              <button type="button" onClick={() => onOpenChange(false)} className="gp-btn gp-btn-secondary mt-5 w-full">{t.keepBrowsing}</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3" noValidate>
              <div>
                <label htmlFor="launch-email" className="mb-1 block text-sm font-semibold">{t.email}</label>
                <input id="launch-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className="gp-input w-full" placeholder={t.emailPlaceholder} />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3">
                <div className="min-w-0">
                  <label htmlFor="launch-zip" className="mb-1 block text-sm font-semibold">{t.zip}</label>
                  <input id="launch-zip" inputMode="numeric" maxLength={5} autoComplete="postal-code" required value={zipIn} onChange={(e) => setZipIn(e.target.value.replace(/\D/g, "").slice(0, 5))} className="gp-input w-full" placeholder={t.zipPlaceholder} />
                </div>
                <div className="min-w-0">
                  <label htmlFor="launch-service" className="mb-1 block text-sm font-semibold">{t.service}</label>
                  <output id="launch-service" className="gp-input flex w-full items-center truncate bg-muted/50">{service}</output>
                </div>
              </div>
              <label className="flex items-start gap-2.5 text-[13px] text-muted-foreground">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]" />
                <span>{t.consentBefore}<Link to="/privacy" className="font-semibold text-primary underline">{t.privacy}</Link>{t.consentAfter}</span>
              </label>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <button type="submit" disabled={!emailOk || !zipOk || !consent || state === "busy"} className="gp-btn gp-btn-cta min-h-12 w-full disabled:opacity-50">
                {state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Bell className="h-4 w-4" aria-hidden />} {t.notify}
              </button>
              {!isProAccount(profile) && (
                <Link to="/pro/register" search={{ lang: language }} onClick={() => chooseLanguage(language)} className="gp-btn gp-btn-secondary min-h-12 w-full">{t.joinPro}</Link>
              )}
              <button type="button" onClick={() => onOpenChange(false)} className="min-h-11 w-full py-2 text-sm font-semibold text-muted-foreground hover:text-primary">{t.keepBrowsing}</button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Direct /book and /order URLs never expose a booking form during prelaunch. */
export function EarlyAccessGate(props: { categorySlug: string; serviceSlug?: string; serviceLabel?: string; zip?: string }) {
  const [open, setOpen] = useState(true);
  const { user, profile } = useAuth();
  return (
    <div className="mx-auto max-w-lg py-5 md:py-10">
      <div className="gp-panel p-6 text-center md:p-8">
        <span className="gp-bg-brand mx-auto grid h-12 w-12 place-items-center rounded-full text-white"><Sparkles className="h-4 w-4" aria-hidden /></span>
        <p className="gp-eyebrow mt-4 justify-center">Early access · Nationwide</p>
        <h1 className="mt-2 text-2xl font-extrabold">Customer booking is coming soon</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">You can browse every service and try the GP photo/voice demo now. Join the availability list without entering booking or payment details.</p>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={() => setOpen(true)} className="gp-btn gp-btn-cta min-h-12">Notify Me When Available</button>
          <Link to="/services" className="gp-btn gp-btn-secondary min-h-12">Browse services</Link>
        </div>
        {user && isProAccount(profile) ? (
          <Link to="/provider-dashboard" search={{ tab: undefined }} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary">Open Pro dashboard</Link>
        ) : (
          <Link to="/pro/register" search={{ }} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary">Join as a Pro</Link>
        )}
      </div>
      <LaunchModal {...props} open={open} onOpenChange={setOpen} />
    </div>
  );
}

/** Shown on booking pages to signed-in Pro accounts, which can't book customer services. */
export function ProAccountNotice() {
  return (
    <div className="mx-auto max-w-md py-10">
      <div className="gp-panel p-6 text-center">
        <h1 className="text-xl font-extrabold">You're signed in as a Pro</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Pro accounts can't book customer services. Head to your Pro dashboard to find and manage jobs.</p>
        <Link to="/provider-dashboard" search={{ tab: undefined }} className="gp-btn gp-btn-cta mt-5 w-full">Go to Pro dashboard</Link>
      </div>
    </div>
  );
}
