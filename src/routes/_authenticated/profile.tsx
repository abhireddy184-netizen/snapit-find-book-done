import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/getpros/AppShell";
import { AccountFrame } from "@/components/getpros/AccountFrame";
import { ProfileHub, EditProfile } from "@/components/getpros/ProfileHub";
import { DeleteAccountButton } from "./dashboard";

export const Route = createFileRoute("/_authenticated/profile")({
  validateSearch: (search: Record<string, unknown>): { edit?: number } =>
    search["edit"] === 1 || search["edit"] === "1" ? { edit: 1 } : {},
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
  const { edit } = Route.useSearch();
  return (
    <AppShell>
      {edit ? (
        <AccountFrame title="Personal details"><EditProfile /></AccountFrame>
      ) : (
        <AccountFrame title="My profile" hub><ProfileHub extra={<DeleteAccountButton />} /></AccountFrame>
      )}
    </AppShell>
  );
}
