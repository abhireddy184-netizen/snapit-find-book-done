import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AuthForm } from "@/components/getpros/AuthForm";

export const Route = createFileRoute("/register")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search['redirect'] === "string" ? (search['redirect'] as string) : undefined,
    role: search['role'] === "provider" ? ("provider" as const) : undefined,
    ...(search['lang'] === "es" ? { lang: "es" as const } : search['lang'] === "en" ? { lang: "en" as const } : {}),
  }),
  beforeLoad: ({ search }) => {
    if (search.role === "provider") {
      throw redirect({ to: "/pro/register", search: "lang" in search ? { lang: search.lang } : {}, replace: true });
    }
  },
  head: () => ({
    meta: [
      { title: "Customer sign up — GetPros.ai" },
      { name: "description", content: "Create your GetPros customer account." },
      { property: "og:title", content: "Customer sign up — GetPros.ai" },
      { property: "og:description", content: "Create your GetPros customer account." },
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
  const { redirect } = Route.useSearch();
  return (
    <AuthForm
      mode="register"
      title="Create your account"
      subtitle="Show it. Tell us. Get it fixed. Get started in seconds."
      initialRole="customer"
      redirectTo={redirect}
      footer={<p>Already have an account? <Link to="/login" search={{ redirect: undefined }} className="font-semibold text-primary">Log in</Link></p>}
    />
  );
}
