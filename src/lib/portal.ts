export type PortalProfile = {
  role: "customer" | "provider";
  is_provider: boolean;
};

/**
 * A Pro applicant uses the Pro workspace even before admin approval.
 * Approval and verification remain separate; this only chooses the portal.
 */
export function isProAccount(profile: PortalProfile | null | undefined): boolean {
  return Boolean(profile && (profile.role === "provider" || profile.is_provider));
}
