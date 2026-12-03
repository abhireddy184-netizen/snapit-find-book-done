import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/getpros/AppShell";

// Live tracking is shown inside each real booking. This old link only points
// customers there — it never shows sample pros or simulated progress.
export const Route = createFileRoute("/tracking/$id")({
  head: () => ({
    meta: [
      { title: "Track your job — GetPros.ai" },
      { name: "description", content: "Follow your GetPros booking from your bookings page." },
      { property: "og:title", content: "Track your job — GetPros.ai" },
      { property: "og:description", content: "Follow your GetPros booking from your bookings page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TrackingPage,
});

function TrackingPage() {
  return (
    <AppShell>
      <div className="mx-auto mt-10 max-w-md surface-card p-6 text-center">
        <h1 className="text-xl font-black">Track your job from your bookings</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Every booking shows its live status, your pro and your receipt. Open it from your bookings.
        </p>
        <Link to="/bookings" className="gp-btn gp-btn-brand mt-4">Go to my bookings</Link>
      </div>
    </AppShell>
  );
}
