import { buildAccountRoleEmail, shouldSendRoleAssignmentEmail } from "./role-email.ts";

Deno.test("role confirmation is sent after an active role is assigned or changed", () => {
  const transitions = [
    ["pending", "user"],
    ["user", "guest"],
    ["staff", "admin"],
  ];
  if (!transitions.every(([previousRole, nextRole]) => shouldSendRoleAssignmentEmail(previousRole, nextRole))) {
    throw new Error("Every changed active role must trigger a confirmation email.");
  }
});

Deno.test("role confirmation is skipped for pending or unchanged roles", () => {
  if (shouldSendRoleAssignmentEmail("pending", "pending") ||
      shouldSendRoleAssignmentEmail("user", "user") ||
      shouldSendRoleAssignmentEmail("staff", "pending")) {
    throw new Error("No email should be sent for unchanged or pending roles.");
  }
});

Deno.test("role verification email states the approved role and safely encodes user data", () => {
  const raw = buildAccountRoleEmail(
    "One Cainta <noreply@example.com>",
    "resident@example.com",
    "Ana <script>alert(1)</script>",
    "guest",
    "https://caintadptss.publicsafetyandsecurity.com",
  );
  const base64 = raw.replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
  const message = new TextDecoder().decode(bytes);

  if (!message.includes("Guest / Non-Resident")) {
    throw new Error("The email must clearly identify the assigned account role.");
  }
  if (!message.includes("Na-verify na ng Admin")) {
    throw new Error("The email must tell the account holder that the Admin approved the account.");
  }
  if (!message.includes("Congratulations!") || !message.includes("Itinalagang role: Guest / Non-Resident")) {
    throw new Error("The email must congratulate the account holder and clearly state their assigned role.");
  }
  if (!message.includes("&lt;script&gt;alert(1)&lt;/script&gt;")) {
    throw new Error("The HTML email must escape account profile content.");
  }
  if (!message.includes("https://caintadptss.publicsafetyandsecurity.com")) {
    throw new Error("The email must link to the One Cainta sign-in page.");
  }
});
