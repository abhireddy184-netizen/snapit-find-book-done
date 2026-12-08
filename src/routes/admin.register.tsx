import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthForm } from "@/components/getpros/AuthForm";

export const Route = createFileRoute("/admin/register")({
  head: () => ({ meta: [{ title: "Accept admin invitation — GetPros.ai" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminRegisterPage,
});

function AdminRegisterPage() {
  return (
    <AuthForm
      mode="register"
      audience="admin"
      title="Accept your admin invitation"
      subtitle="Create your account with the email you were invited with, confirm it, then sign in. Admin access is only granted to that confirmed email."
      footer={<p className="text-[13px]">Already have an account? <Link to="/admin/login" className="gp-link">Admin sign in</Link></p>}
    />
  );
}
