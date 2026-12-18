import { useEffect, useState } from "react";
import { GpaMark } from "@/components/getpros/GpaMark";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SITE_URL } from "@/lib/brand";
import { useAuth } from "@/lib/auth";
import { ensureProviderOnboardingEmail } from "@/lib/provider-profile.functions";
import {
  SIGNUP_COPY,
  SIGNUP_LANGS,
  contactFieldErrors,
  isContactComplete,
  signupErrorText,
  toSignupError,
  type SignupError,
  type SignupLang,
} from "@/lib/pro-signup-copy";
import { cn } from "@/lib/utils";
import { usePreferredLanguage } from "@/lib/language-preference";
import { isProAccount } from "@/lib/portal";
import { Logo } from "./Logo";
import { ProShell } from "./ProShell";
import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { trackProRegistration } from "@/lib/meta-pixel";

/** Passwordless Pro entry. Email ownership is verified before any private setup access. */
export function ProSignup({ initialLanguage }: { initialLanguage?: SignupLang | undefined }) {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const ensureWelcome = useServerFn(ensureProviderOnboardingEmail);
  // Language is display-only: switching never touches the entered values below.
  const { language: lang, chooseLanguage } = usePreferredLanguage(initialLanguage);
  const t = SIGNUP_COPY[lang];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SignupError>(null);
  const [showFieldErrors, setShowFieldErrors] = useState(false);
  const [codeError, setCodeError] = useState(false);
  useEffect(() => {
    if (loading || !user || !profile) return;
    // Signed-in visitors never register twice: /provider-setup routes by status
    // (customer -> apply, new/pending -> setup/status, approved -> dashboard).
    if (isProAccount(profile))
      void ensureWelcome({ data: undefined }).catch(() => {});
    void navigate({ to: "/provider-setup", replace: true });
  }, [loading, user, profile, ensureWelcome, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!sent) {
      const fields = contactFieldErrors({ name, email, phone, consent }, lang);
      const firstInvalid = (["name", "email", "phone", "consent"] as const).find((key) => fields[key]);
      if (firstInvalid || !isContactComplete({ name, email, phone, consent })) {
        setShowFieldErrors(true);
        document.getElementById(firstInvalid ? `pro-${firstInvalid}` : "pro-name")?.focus();
        return;
      }
    } else if (!code.trim()) {
      setCodeError(true);
      document.getElementById("pro-code")?.focus();
      return;
    }
    setBusy(true);
    try {
      if (sent) {
        const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: code.trim(),
          type: "email",
        });
        if (verifyError) {
          setError({ key: "codeInvalid" });
          return;
        }
        if (verified.user) await trackProRegistration(verified.user.id).catch(() => {});
        await navigate({ to: "/provider-setup", replace: true });
      } else {
        const { error: authError } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: `${SITE_URL}/auth/callback?role=provider`,
            data: {
              full_name: name.trim(),
              phone: phone.trim(),
              role: "provider",
              signup_flow: "unified_pro",
              terms_accepted_at: new Date().toISOString(),
            },
          },
        });
        if (authError) throw authError;
        // No claim that a user/profile exists until authentication succeeds.
        setSent(true);
      }
    } catch (err) {
      setError(toSignupError(err, "startFailed"));
    } finally {
      setBusy(false);
    }
  }

  const errorText = signupErrorText(error, lang);
  const fieldErrors = showFieldErrors && !sent ? contactFieldErrors({ name, email, phone, consent }, lang) : {};

  function selectLanguage(next: SignupLang) {
    chooseLanguage(next);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", next);
    window.history.replaceState(window.history.state, "", url);
  }

  return (
    <ProShell>
    <div lang={lang} className="grid items-stretch gap-8 py-2 md:py-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
      <aside className="relative hidden min-h-[560px] overflow-hidden rounded-[24px] lg:block">
        <img src={teamAsset.url} alt="" className="gp-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,24,64,.15)_0%,rgba(9,24,64,.85)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-10 text-white">
          <h2 className="text-[34px] font-extrabold leading-tight tracking-[-0.03em]">Grow your business, <span className="gp-hero-accent">your way.</span></h2>
          <ul className="flex flex-col gap-2.5 text-[15px] text-white/90">
            {["Jobs arrive with photos and scope", "No lead fees", "Your hours, radius and prices"].map((t) => (
              <li key={t} className="flex items-center gap-2.5"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 backdrop-blur"><CheckCircle2 className="h-3.5 w-3.5" /></span>{t}</li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex items-start justify-center lg:items-center">
      <main className="gp-glass gp-rise w-full max-w-[480px] rounded-[24px] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <div
            role="group"
            aria-label={t.langGroupLabel}
            className="inline-flex rounded-full border border-border bg-muted p-0.5 text-sm font-semibold"
          >
            {SIGNUP_LANGS.map((l) => (
              <button
                key={l}
                type="button"
                lang={l}
                aria-pressed={lang === l}
                onClick={() => selectLanguage(l)}
                className={cn(
                  "min-h-10 min-w-[5.5rem] rounded-full px-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  lang === l
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t.langNames[l]}
              </button>
            ))}
          </div>
        </div>
        <nav aria-label={lang === "es" ? "Cuenta Pro" : "Pro account"} className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-sm font-semibold">
          <Link to="/pro/login" className="flex min-h-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground">
            {lang === "es" ? "Iniciar sesión" : "Sign in"}
          </Link>
          <Link to="/pro/register" search={{ lang }} aria-current="page" className="flex min-h-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
            {lang === "es" ? "Únete como Pro" : "Join as a Pro"}
          </Link>
        </nav>
        <div className="relative mt-8 overflow-hidden rounded-[22px] p-5 text-white shadow-[0_24px_50px_-28px_rgba(6,20,54,.7)] sm:p-6" style={{ background: "radial-gradient(70% 120% at 100% 0%, rgba(0,168,173,.4) 0, transparent 60%), linear-gradient(135deg,#061436 0%,#1b387b 55%,#006199 100%)" }}>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl" style={{ background: "linear-gradient(120deg,#2453c9,#0a7fc0 50%,#00a8ad)" }}>
              <GpaMark className="w-7" accent="#6ff2ea" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">GetPros Partners</span>
          </div>
          <h1 className="mt-4 text-[clamp(1.6rem,6vw,2rem)] font-extrabold leading-tight tracking-tight">{t.title}</h1>
          <p className="mt-3 inline-flex rounded-full bg-[#b8f84e] px-3 py-1 text-xs font-extrabold text-[#061436]">
            {t.offerDeadline}
          </p>
          <div className="mt-2 flex items-start gap-2 text-sm font-semibold text-[#6ff2ea]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {t.tagline}
          </div>
        </div>
        {user && !isProAccount(profile) ? (
          <div className="mt-6 border-y border-border py-6">
            <p>{t.customerAccount}</p>
            <Button className="mt-4 min-h-11" onClick={() => void supabase.auth.signOut()}>
              {t.signOut}
            </Button>
          </div>
        ) : (
          <>
            <p className="mt-3 text-sm text-muted-foreground">
              {sent ? t.introSent : t.introStart}
            </p>
            <form onSubmit={submit} noValidate className="mt-7 space-y-5">
              {!sent ? (
                <>
                  <ContactField
                    id="pro-name"
                    label={t.nameLabel}
                    placeholder={t.namePlaceholder}
                    value={name}
                    onChange={setName}
                    autoComplete="name"
                    error={fieldErrors.name}
                  />
                  <ContactField
                    id="pro-email"
                    label={t.emailLabel}
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={setEmail}
                    autoComplete="email"
                    type="email"
                    error={fieldErrors.email}
                  />
                  <ContactField
                    id="pro-phone"
                    label={t.phoneLabel}
                    placeholder={t.phonePlaceholder}
                    value={phone}
                    onChange={setPhone}
                    autoComplete="tel"
                    type="tel"
                    error={fieldErrors.phone}
                  />
                  <div>
                    <label className="flex items-start gap-3 text-sm text-muted-foreground">
                      <input
                        id="pro-consent"
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                        aria-invalid={fieldErrors.consent ? true : undefined}
                        aria-describedby={fieldErrors.consent ? "pro-consent-error" : undefined}
                        className={cn(
                          "mt-1 h-4 w-4 shrink-0 accent-primary",
                          fieldErrors.consent && "outline outline-2 outline-offset-2 outline-destructive",
                        )}
                      />
                      <span>
                        {t.consentBefore}
                        {/* New tab so going back never empties the form. */}
                        <Link to="/terms" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary">
                          {t.terms}
                          <span className="sr-only">{t.opensNewTab}</span>
                        </Link>
                        {t.consentAnd}
                        <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary">
                          {t.privacy}
                          <span className="sr-only">{t.opensNewTab}</span>
                        </Link>
                        {t.consentAfter}
                      </span>
                    </label>
                    {fieldErrors.consent && (
                      <p id="pro-consent-error" role="alert" className="mt-1.5 text-sm text-destructive">
                        {fieldErrors.consent}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <ContactField
                  id="pro-code"
                  label={t.codeLabel}
                  placeholder={t.codePlaceholder}
                  value={code}
                  onChange={(value) => {
                    setCodeError(false);
                    setCode(value);
                  }}
                  autoComplete="one-time-code"
                  error={codeError ? t.required : undefined}
                />
              )}
              {errorText && (
                <p role="alert" className="text-sm text-destructive">
                  {errorText}
                </p>
              )}
              <Button
                type="submit"
                className="min-h-12 w-full whitespace-normal text-center"
                disabled={busy || loading}
              >
                {busy ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden />
                    <span className="sr-only">{t.working}</span>
                  </>
                ) : (
                  <ArrowRight aria-hidden />
                )}{" "}
                {sent ? t.verifyContinue : t.continue}
              </Button>
              {sent && (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 w-full whitespace-normal"
                  onClick={() => {
                    setSent(false);
                    setCode("");
                  }}
                >
                  {t.useAnotherEmail}
                </Button>
              )}
              {sent && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full whitespace-normal"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError(null);
                    try {
                      const { error } = await supabase.auth.signInWithOtp({
                        email: email.trim(),
                        options: {
                          shouldCreateUser: false,
                          emailRedirectTo: `${SITE_URL}/auth/callback?role=provider`,
                        },
                      });
                      if (error) throw error;
                    } catch {
                      setError({ key: "resendFailed" });
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {t.resend}
                </Button>
              )}
            </form>
            <p className="mt-7 text-center text-sm text-muted-foreground">
              {t.alreadyPro}{" "}
              <Link
                to="/pro/login"
                search={{ next: "/provider-setup" }}
                className="font-semibold text-primary"
              >
                {t.resume}
              </Link>
            </p>
          </>
        )}
      </main>
      </div>
    </div>
    </ProShell>
  );
}

function ContactField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  error,
  type = "text",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
  error?: string | undefined;
  type?: string;
}) {
  const errorId = `${id}-error`;
  return (
    <label className="block text-sm font-semibold" htmlFor={id}>
      {label}
      <input
        id={id}
        className={cn(
          "gp-input mt-2 font-normal placeholder:text-muted-foreground",
          error && "border-destructive focus:border-destructive",
        )}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        maxLength={200}
      />
      {error && (
        <span id={errorId} role="alert" className="mt-1.5 block font-medium text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}
