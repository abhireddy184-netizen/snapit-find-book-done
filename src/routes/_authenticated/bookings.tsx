import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "./dashboard";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({
    meta: [
      { title: "My bookings — GetPros.ai" },
      { name: "description", content: "Track upcoming and past GetPros bookings, receipts and payments." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <Dashboard initialTab="bookings" />,
});
