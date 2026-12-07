import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { isProAccount } from "@/lib/portal";

/** UI routing only; server functions and database policies still enforce access. */
export function CustomerPortalGate({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  if (loading || (user && !profile)) return null;
  if (user && isProAccount(profile)) return <Navigate to="/provider-dashboard" replace />;
  return children;
}

/** New customers apply through setup; applicants and approved Pros use the workspace. */
export function ProPortalGate({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  if (loading || (user && !profile)) return null;
  if (user && !isProAccount(profile)) return <Navigate to="/provider-setup" replace />;
  return children;
}
