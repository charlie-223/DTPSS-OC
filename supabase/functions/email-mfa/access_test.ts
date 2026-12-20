import { mfaAccessState } from "./access.ts";

Deno.test("email OTP eligibility requires an approved active role", () => {
  if (mfaAccessState({ role: "pending", account_status: "active" }) !== "pending_approval") {
    throw new Error("Pending accounts must wait for Admin approval before email OTP.");
  }
  if (mfaAccessState({ role: "user", account_status: "active" }) !== "eligible") {
    throw new Error("An active Resident role should be eligible for email OTP.");
  }
  if (mfaAccessState({ role: "guest", account_status: "active" }) !== "eligible") {
    throw new Error("An active Guest role should be eligible for email OTP.");
  }
  if (mfaAccessState({ role: "staff", account_status: "inactive" }) !== "access_unavailable") {
    throw new Error("Inactive accounts must not receive email OTP.");
  }
  if (mfaAccessState(null) !== "profile_missing") {
    throw new Error("Accounts without a verified profile must be denied.");
  }
});
