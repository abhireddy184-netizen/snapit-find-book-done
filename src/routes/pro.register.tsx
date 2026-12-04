import { createFileRoute } from "@tanstack/react-router";
import { ProSignup } from "@/components/getpros/ProSignup";

export const Route = createFileRoute("/pro/register")({
  validateSearch: (search: Record<string, unknown>): { lang?: "en" | "es" } =>
    search["lang"] === "es" ? { lang: "es" } : search["lang"] === "en" ? { lang: "en" } : {},
  head: () => ({
    meta: [
      { title: "Pro sign up — GetPros.ai Partners" },
      { name: "description", content: "Join GetPros as a professional. Create your Pro account and complete your profile for review." },
      { property: "og:title", content: "Pro sign up — GetPros.ai Partners" },
      { property: "og:description", content: "Join GetPros as a professional. Create your Pro account and complete your profile for review." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProRegisterPage,
});

function ProRegisterPage() {
  const { lang } = Route.useSearch();
  return <ProSignup initialLanguage={lang} />;
}