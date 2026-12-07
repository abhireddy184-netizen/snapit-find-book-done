import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/getpros/AppShell";
import { AccountFrame } from "@/components/getpros/AccountFrame";
import { ProfileHub, EditProfile } from "@/components/getpros/ProfileHub";
import { DeleteAccountButton } from "./dashboard";
import { SavedAddresses } from "@/components/getpros/SavedAddresses";
import { CustomerPortalGate } from "@/components/getpros/PortalGates";

export const Route = createFileRoute("/_authenticated/profile")({
  validateSearch: (search: Record<string, unknown>): { edit?: number; addresses?: number } => ({
    ...(search["edit"] === 1 || search["edit"] === "1" ? { edit: 1 } : {}),
    ...(search["addresses"] === 1 || search["addresses"] === "1" ? { addresses: 1 } : {}),
  }),
  head: () => ({
    meta: [
      { title: "My profile — GetPros.ai" },
      { name: "description", content: "Your GetPros profile and account details." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { edit, addresses } = Route.useSearch();
  return (
    <CustomerPortalGate>
      <AppShell>
        {addresses ? (
          <AccountFrame title="Saved addresses"><SavedAddresses /></AccountFrame>
        ) : edit ? (
          <AccountFrame title="Personal details"><EditProfile /></AccountFrame>
        ) : (
          <AccountFrame title="My profile" hub><ProfileHub extra={<DeleteAccountButton />} /></AccountFrame>
        )}
      </AppShell>
    </CustomerPortalGate>
  );
}
