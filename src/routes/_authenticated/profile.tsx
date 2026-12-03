import { createFileRoute } from "@tanstack/react-router";
import { CustomerProfile } from "@/components/getpros/CustomerProfile";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My profile — GetPros.ai" },
      { name: "description", content: "Your GetPros profile and account details." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { edit?: 1 } =>
    search["edit"] === 1 || search["edit"] === "1" ? { edit: 1 } : {},
  component: ProfileRoute,
});

function ProfileRoute() {
  const { edit } = Route.useSearch();
  return <CustomerProfile edit={edit === 1} />;
}
