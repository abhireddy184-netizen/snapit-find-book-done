import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthForm } from "@/components/getpros/AuthForm";
import { ProSignup } from "@/components/getpros/ProSignup";

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search['redirect'] === "string" ? (search['redirect'] as string) : undefined,
    role: search['role'] === "provider" ? ("provider" as const) : undefined,
    ...(search['lang'] === "es" ? { lang: "es" as const } : search['lang'] === "en" ? { lang: "en" as const } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Sign up — GetPros.ai" },
      { name: "description", content: "Create your GetPros account as a customer or service provider." },
      { property: "og:title", content: "Sign up — GetPros.ai" },
      { property: "og:description", content: "Create your GetPros account as a customer or service provider." },
      { name: "twitter:title", content: "Sign up — GetPros.ai" },
      { name: "twitter:description", content: "Create your GetPros account as a customer or service provider." },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const search = Route.useSearch();
  const { redirect, role } = search;
  const lang = "lang" in search ? search.lang : undefined;
  if (role === "provider") return <ProSignup initialLanguage={lang} />;
  return (
    <AuthForm
      mode="register"
      title={role === "provider" ? "Join GetPros as a pro" : "Create your account"}
      subtitle={
        role === "provider"
          ? "Create your account to grow your business — next you'll add your services, area and availability."
          : "Show it. Tell us. Get it fixed. Get started in seconds."
      }
      initialRole={role ?? "customer"}
      redirectTo={redirect}
      footer={<p>Already have an account? <Link to="/login" search={{ redirect: undefined }} className="font-semibold text-primary">Log in</Link></p>}
    />
  );
}
