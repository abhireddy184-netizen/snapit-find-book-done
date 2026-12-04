import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthForm } from "@/components/getpros/AuthForm";

export const Route = createFileRoute("/pro/login")({
  validateSearch: (search: Record<string, unknown>): { next?: string } =>
    typeof search["next"] === "string" ? { next: search["next"] as string } : {},
  head: () => ({
    meta: [
      { title: "Pro sign in — GetPros.ai Partners" },
      { name: "description", content: "Sign in to your GetPros Pro account to manage job requests, schedule and business profile." },
      { property: "og:title", content: "Pro sign in — GetPros.ai Partners" },
      { property: "og:description", content: "Sign in to your GetPros Pro account to manage job requests, schedule and business profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProLoginPage,
});

function ProLoginPage() {
  const { next } = Route.useSearch();
  return (
    <AuthForm
      mode="login"
      audience="pro"
      title="Welcome back, Pro"
      subtitle="Sign in to see job requests, your schedule and your business profile."
      redirectTo={next ?? "/provider-dashboard"}
      footer={
        <div className="space-y-1.5">
          <p>New to GetPros? <Link to="/pro/register" search={{ }} className="gp-link">Join as a Pro</Link></p>
          <p className="text-[13px]">Booking a service? <Link to="/login" search={{ redirect: undefined }} className="gp-link">Customer sign in</Link></p>
        </div>
      }
    />
  );
}
