const eligibleRoles = new Set(["user", "guest", "staff", "admin", "super_admin"]);

export type MfaProfile = {
  role?: unknown;
  account_status?: unknown;
} | null;

export function mfaAccessState(profile: MfaProfile) {
  if (!profile) return "profile_missing";
  if (profile.role === "pending") return "pending_approval";
  if (!eligibleRoles.has(String(profile.role)) || profile.account_status !== "active") {
    return "access_unavailable";
  }
  return "eligible";
}
