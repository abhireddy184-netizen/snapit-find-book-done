import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/getpros/AppShell";
import { AccountFrame } from "@/components/getpros/AccountFrame";
import { BookingHistory } from "@/components/getpros/BookingHistory";
import { useAuth } from "@/lib/auth";
import { CustomerPortalGate } from "@/components/getpros/PortalGates";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({
    meta: [
      { title: "My bookings — GetPros.ai" },
      { name: "description", content: "Track upcoming and past GetPros bookings, receipts and payments." },
      { property: "og:title", content: "My bookings — GetPros.ai" },
      { property: "og:description", content: "View your GetPros bookings and orders in one history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BookingsPage,
});

function BookingsPage() {
  const { user } = useAuth();
  return (
    <CustomerPortalGate>
      <AppShell>
        <AccountFrame title="My bookings">
          <BookingHistory userId={user?.id} />
        </AccountFrame>
      </AppShell>
    </CustomerPortalGate>
  );
}
