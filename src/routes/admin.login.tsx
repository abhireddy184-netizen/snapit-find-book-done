import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthForm } from "@/components/getpros/AuthForm";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Admin sign in — GetPros.ai" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  return (
    <AuthForm
      mode="login"
      audience="admin"
      title="Admin sign in"
      subtitle="For the GetPros team only. Your access is checked on every action."
      footer={<p className="text-[13px]">Not an admin? <Link to="/login" search={{ redirect: undefined }} className="gp-link">Customer sign in</Link> · <Link to="/pro/login" className="gp-link">Pro sign in</Link></p>}
    />
  );
}
