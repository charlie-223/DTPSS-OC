import { buildAccountRoleEmail } from "./role-email.ts";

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
  if (!message.includes("&lt;script&gt;alert(1)&lt;/script&gt;")) {
    throw new Error("The HTML email must escape account profile content.");
  }
  if (!message.includes("https://caintadptss.publicsafetyandsecurity.com")) {
    throw new Error("The email must link to the One Cainta sign-in page.");
  }
});
