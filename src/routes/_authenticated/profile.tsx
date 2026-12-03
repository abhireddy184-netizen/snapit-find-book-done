import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "./dashboard";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My profile — GetPros.ai" },
      { name: "description", content: "Your GetPros profile and account details." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <Dashboard initialTab="profile" />,
});
