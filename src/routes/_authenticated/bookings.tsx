import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/getpros/AppShell";
import { AccountFrame } from "@/components/getpros/AccountFrame";
import { BookingHistory } from "@/components/getpros/BookingHistory";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({
    meta: [
      { title: "My bookings — GetPros.ai" },
      { name: "description", content: "Track upcoming and past GetPros bookings, receipts and payments." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BookingsPage,
});

function BookingsPage() {
  const { user } = useAuth();
  return (
    <AppShell>
      <AccountFrame title="My bookings">
        <BookingHistory userId={user?.id} />
      </AccountFrame>
    </AppShell>
  );
}
