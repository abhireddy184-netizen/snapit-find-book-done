import { ORGANIZATION_JSONLD } from "@/lib/brand";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthForm } from "@/components/getpros/AuthForm";
import { safeInternalPath } from "@/lib/security-inputs";
import { isProAccount } from "@/lib/portal";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string; next?: string; confirmed?: "1" } => ({
    redirect: safeInternalPath(search['redirect']) ?? undefined,
    next: safeInternalPath(search['next']) ?? undefined,
    confirmed: search['confirmed'] === 1 || search['confirmed'] === "1" ? ("1" as const) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Log in — GetPros.ai" },
      { name: "description", content: "Log in to your GetPros customer account." },
      { property: "og:title", content: "Log in — GetPros.ai" },
      { property: "og:description", content: "Log in to your GetPros customer account." },
      { name: "twitter:title", content: "Log in — GetPros.ai" },
      { name: "twitter:description", content: "Log in to your GetPros customer account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    scripts: [ORGANIZATION_JSONLD],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect, next, confirmed } = Route.useSearch();
  const navigate = useNavigate();
  useEffect(() => {
    if (!confirmed) return;
    let active = true;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!active || !data.user) return;
      const { data: p } = await supabase.from("profiles").select("role, is_provider").eq("id", data.user.id).maybeSingle();
      if (!active) return;
      void navigate({ to: isProAccount(p) ? "/provider-dashboard" : "/dashboard", replace: true });
    });
    return () => { active = false; };
  }, [confirmed, navigate]);
  return (
    <AuthForm
      mode="login"
      title="Welcome back"
      subtitle="Log in to browse services and manage your customer account."
      redirectTo={next ?? redirect}
      topNotice={confirmed ? "Your email is confirmed. Log in to continue." : undefined}
      footer={
        <div className="space-y-1.5">
          <p>New here? <Link to="/register" search={{ redirect: undefined, role: undefined }} className="gp-link">Create an account</Link></p>
          <p className="text-[13px]">Are you a service pro? <Link to="/pro/login" className="gp-link">Pro sign in</Link></p>
        </div>
      }
    />
  );
}
