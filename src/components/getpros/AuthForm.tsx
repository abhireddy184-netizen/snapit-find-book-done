import teamAsset from "@/assets/getpros-founding-pros-team.jpg.asset.json";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { User, Briefcase, Mail, Lock, ArrowRight, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Logo } from "./Logo";
import { AppShell } from "./AppShell";
import { supabase } from "@/integrations/supabase/client";
import { PasswordChecklist } from "./PasswordChecklist";
import { passwordError } from "@/lib/password-policy";
import { usePwnedCheck, isWeakPasswordError, LEAKED_PASSWORD_MESSAGE } from "@/lib/use-pwned-check";
import { SITE_URL } from "@/lib/brand";
import { startOAuth } from "@/lib/oauth-intent";
import { notifyNewAccount } from "@/lib/account-notify.functions";
import { cn } from "@/lib/utils";

type Role = "customer" | "provider";

export function AuthForm({
  mode,
  title,
  subtitle,
  footer,
  redirectTo,
  initialRole = "customer",
  topNotice,
}: {
  mode: "login" | "register";
  title: string;
  subtitle: string;
  footer: ReactNode;
  redirectTo?: string | undefined;
  initialRole?: Role;
  topNotice?: string | undefined;
}) {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>(initialRole);
  // Follow in-app navigation between /register and /register?role=provider.
  useEffect(() => setRole(initialRole), [initialRole]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [exists, setExists] = useState(false);
  const [socialBusy, setSocialBusy] = useState<string | null>(null);
  const [serverLeaked, setServerLeaked] = useState<string | null>(null);
  const pwnedStatus = usePwnedCheck(mode === "register" ? password : "");
  const breach = serverLeaked !== null && serverLeaked === password ? "leaked" : pwnedStatus;
  const [conflict, setConflict] = useState<Role | null>(null);
  const [waitingCheck, setWaitingCheck] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!waitingCheck || breach === "pending") return;
    setWaitingCheck(false);
    if (breach === "leaked") setFieldErrors({ password: LEAKED_PASSWORD_MESSAGE });
    else formRef.current?.requestSubmit();
  }, [waitingCheck, breach]);
  useEffect(() => {
    if (mode !== "register") return;
    const c = new URLSearchParams(window.location.search).get("conflict");
    if (c === "customer" || c === "provider") setConflict(c);
  }, [mode]);

  async function retryWithOtherAccount() {
    setConflict(null);
    await supabase.auth.signOut();
    void handleSocial("google");
  }

  async function handleSocial(provider: "google" | "apple") {
    setError(null);
    setNotice(null);
    setSocialBusy(provider);
    try {
      const result = await startOAuth(provider, {
        role: mode === "register" ? role : null,
        redirect: redirectTo,
      });
      if (result.redirected) return;
      // Popup flow (e.g. in-editor preview): session already set.
      window.location.assign("/auth/callback");
    } catch (err) {
      setError(err instanceof Error ? err.message : `${provider} sign-in failed. Please try again.`);
      setSocialBusy(null);
    }
  }


  async function goAfterAuth(userId: string) {
    const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
    if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
      const path = redirectTo.split(/[?#]/)[0];
      const mismatch =
        (path === "/provider-dashboard" && data?.role !== "provider") ||
        (path === "/dashboard" && data?.role === "provider");
      if (!mismatch) {
        window.location.assign(redirectTo);
        return;
      }
    }
    const target = data?.role === "provider" ? "/provider-setup" : "/dashboard";
    await navigate({ to: target });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setExists(false);
    setFieldErrors({});

    if (mode === "register") {
      const fe: { name?: string; email?: string; password?: string } = {};
      if (!fullName.trim()) fe.name = "Please enter your full name.";
      else if (fullName.trim().length < 2) fe.name = "Please enter your full name.";
      if (!email.trim()) fe.email = "Please enter your email address.";
      else if (!/^\S+@\S+\.\S+$/.test(email)) fe.email = "Please enter a valid email address.";
      if (!password) fe.password = "Please enter a password.";
      else if (passwordError(password)) fe.password = "Password doesn't meet all requirements yet.";
      if (!fe.password && breach === "leaked") fe.password = LEAKED_PASSWORD_MESSAGE;
      if (fe.name || fe.email || fe.password) {
        setFieldErrors(fe);
        const formEl = (e.target as HTMLElement).closest("form");
        setTimeout(() => formEl?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus(), 0);
        return;
      }
      if (breach === "pending") {
        // Leaked-password check still running: wait, then auto-submit.
        setWaitingCheck(true);
        return;
      }
    }

    if (mode === "register" && fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mode === "register") {
      const pwIssue = passwordError(password);
      if (pwIssue) {
        setError(pwIssue);
        return;
      }
    } else if (password.length < 6) {
      setError("Please enter your password.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${SITE_URL}/login?confirmed=1`,
            data: { full_name: fullName.trim(), role },
          },
        });
        if (signUpError) {
          if (isWeakPasswordError(signUpError)) {
            setServerLeaked(password);
            setFieldErrors({ password: LEAKED_PASSWORD_MESSAGE });
            return;
          }
          throw signUpError;
        }
        // Repeat sign-up for an existing email: the auth service returns a
        // placeholder user with no identities, no session and sends no email.
        if (!data.session && data.user && (data.user.identities?.length ?? 0) === 0) {
          setExists(true);
          return;
        }
        if (data.user) void notifyNewAccount({ data: { userId: data.user.id } }).catch(() => {});
        if (!data.session) {
          setNotice("Account created. Check your email to confirm your address, then log in.");
          return;
        }
        setNotice("Account created! Taking you to your dashboard…");
        await goAfterAuth(data.session.user.id);
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        setNotice("Welcome back! Loading your dashboard…");
        await goAfterAuth(data.user.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell>
      <div className="grid items-stretch gap-8 py-2 md:py-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
        <aside className="relative hidden min-h-[560px] overflow-hidden rounded-[24px] lg:block">
          <img src={teamAsset.url} alt="" className="gp-kenburns absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,24,64,.15)_0%,rgba(9,24,64,.85)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-10 text-white">
            <h2 className="text-[34px] font-extrabold leading-tight tracking-[-0.03em]">Home services, <span className="gp-hero-accent">handled.</span></h2>
            <ul className="flex flex-col gap-2.5 text-[15px] text-white/90">
              {["Verified, approved pros", "Clear price before you book", "Track every booking in one place"].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 backdrop-blur"><CheckCircle2 className="h-3.5 w-3.5" /></span>{t}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="flex items-start justify-center lg:items-center">
          <div className="gp-glass gp-rise w-full max-w-[480px] rounded-[24px] p-5 sm:p-8">
          <div className="mb-5"><Logo /></div>
          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.03em] md:text-[32px]">{title}</h1>
          <p className="mt-1 text-[14.5px] text-muted-foreground">{subtitle}</p>

          {mode === "register" && (
            <>
              <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-muted/60 p-1">
                <RoleTab active={role === "customer"} onClick={() => setRole("customer")} icon={User} label="Customer" />
                <RoleTab active={role === "provider"} onClick={() => setRole("provider")} icon={Briefcase} label="Service Provider" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {role === "customer" ? "Sign up as a Customer — book trusted local pros." : "Sign up as a Service Provider — grow your business."}
              </p>
            </>
          )}

          {topNotice && (
            <div className="mt-6 flex items-start gap-2 rounded-xl border border-mint/40 bg-mint/20 px-3 py-2.5 text-xs font-medium text-mint-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{topNotice}</span>
            </div>
          )}
          <form ref={formRef} onSubmit={handleSubmit} noValidate={mode === "register"} className="mt-6 space-y-3">
            {mode === "register" && (
              <Field icon={User} label="Full name" placeholder="Full name" value={fullName} onChange={(v) => { setFullName(v); if (fieldErrors.name) setFieldErrors((f) => ({ ...f, name: undefined })); }} autoComplete="name" error={fieldErrors.name} />
            )}
            <Field icon={Mail} label="Email address" placeholder="Email address" type="email" value={email} onChange={(v) => { setEmail(v); if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined })); }} autoComplete="email" error={fieldErrors.email} />
            <Field
              icon={Lock}
              label="Password"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(v) => { setPassword(v); if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined })); }}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              error={fieldErrors.password}
            />
            {mode === "register" && <PasswordChecklist value={password} breach={breach} />}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs font-medium text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
              </div>
            )}
            {conflict && (
              <div role="status" className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-3 text-xs font-medium text-foreground">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    {conflict === "provider"
                      ? "This Google account is already registered as a Service Provider. Log in as a provider, or use a different Google account to sign up as a Customer."
                      : "This Google account is already registered as a Customer. Log in as a customer, or use a different Google account to sign up as a Service Provider."}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => void navigate({ to: conflict === "provider" ? "/provider-dashboard" : "/dashboard" })} className="flex min-h-11 items-center justify-center rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground">
                    {conflict === "provider" ? "Continue as Provider" : "Continue as Customer"}
                  </button>
                  <button type="button" onClick={() => void retryWithOtherAccount()} className="flex min-h-11 items-center justify-center rounded-xl border border-primary/40 bg-card px-3 text-sm font-semibold text-primary">
                    Use a different Google account
                  </button>
                </div>
              </div>
            )}
            {exists && (
              <div role="status" className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-3 text-xs font-medium text-foreground">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>An account with this email already exists. Log in or reset your password.</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link to="/login" search={{ redirect: redirectTo }} className="flex min-h-11 items-center justify-center rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground">
                    Log in
                  </Link>
                  <Link to="/reset-password" className="flex min-h-11 items-center justify-center rounded-xl border border-primary/40 bg-card px-3 text-sm font-semibold text-primary">
                    Reset password
                  </Link>
                </div>
              </div>
            )}
            {notice && (
              <div className="flex items-start gap-2 rounded-xl border border-mint/40 bg-mint/20 px-3 py-2.5 text-xs font-medium text-mint-ink">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{notice}</span>
              </div>
            )}

            <button type="submit" disabled={busy || waitingCheck} className="gp-btn gp-btn-cta gp-btn-lg mt-2 w-full">
              {waitingCheck ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking password…
                </>
              ) : busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {mode === "login" ? "Logging in…" : "Creating account…"}
                </>
              ) : (
                <>
                  {mode === "login" ? "Sign In" : "Create account"}
                </>
              )}
            </button>
            {mode === "register" && (
              <p className="pt-1 text-center text-xs text-muted-foreground">
                By creating an account, you agree to our{" "}
                <Link to="/terms" className="font-semibold text-primary hover:underline">Terms of Service</Link> and{" "}
                <Link to="/privacy" className="font-semibold text-primary hover:underline">Privacy Policy</Link>
              </p>
            )}
            {mode === "login" && (
              <p className="pt-1 text-center text-xs">
                <Link to="/reset-password" className="font-semibold text-primary hover:underline">
                  Forgot your password?
                </Link>
              </p>
            )}
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" /> or continue with <div className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
            <SocialBtn provider="google" busy={socialBusy} onClick={() => void handleSocial("google")} />
            <SocialBtn provider="apple" busy={socialBusy} onClick={() => void handleSocial("apple")} />
          </div>
          {mode === "register" && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Signing up as a {role === "provider" ? "Service Provider" : "Customer"}.
            </p>
          )}

          <div className="mt-6 text-center text-[14px] text-muted-foreground">{footer}</div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function RoleTab({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[13px] font-semibold transition-all min-[400px]:gap-2 min-[400px]:px-3 min-[400px]:text-sm",
        active ? "bg-card text-primary shadow-sm" : "text-muted-foreground"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="text-center leading-tight">{label}</span>
    </button>
  );
}

function Field({
  icon: Icon,
  placeholder,
  type = "text",
  value,
  onChange,
  autoComplete,
  label,
  error,
}: {
  icon: React.ComponentType<{ className?: string }>;
  placeholder: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  label?: string;
  error?: string | undefined;
}) {
  const id = useId();
  const errId = `${id}-err`;
  const box = (
    <label htmlFor={id} className="gp-input flex items-center gap-2">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <input
        id={id}
        type={type}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errId : undefined}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
    </label>
  );
  const err = error ? (
    <p id={errId} role="alert" className="text-xs font-medium text-destructive">{error}</p>
  ) : null;
  if (!label) return err ? <div className="space-y-1.5">{box}{err}</div> : box;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-foreground">
        {label}
      </label>
      {box}
      {err}
    </div>
  );
}

function SocialBtn({ provider, busy, onClick }: { provider: "google" | "apple"; busy: string | null; onClick: () => void }) {
  const label = provider === "google" ? "Google" : "Apple";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy !== null}
      className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted/50 disabled:opacity-60"
    >
      {busy === provider ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : provider === "google" ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
          <path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66zM14.1 5.84c.63-.77 1.06-1.83.94-2.89-.91.04-2.02.61-2.67 1.37-.58.67-1.09 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.28z" />
        </svg>
      )}
      Continue with {label}
    </button>
  );
}
