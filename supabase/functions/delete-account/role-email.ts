export type ApprovedRole = "user" | "guest" | "staff" | "admin";

export function shouldSendRoleAssignmentEmail(previousRole: string, nextRole: string) {
  return nextRole !== "pending" && previousRole !== nextRole;
}

const roleLabels: Record<ApprovedRole, string> = {
  user: "Resident",
  guest: "Guest / Non-Resident",
  staff: "Staff / Instructor",
  admin: "Admin",
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function base64Url(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function buildAccountRoleEmail(
  sender: string,
  recipient: string,
  fullName: string,
  role: ApprovedRole,
  appOrigin: string,
) {
  const roleLabel = roleLabels[role];
  const safeName = fullName.replace(/[\r\n]/g, " ").slice(0, 100) || "One Cainta account holder";
  const subject = "Your One Cainta account has been verified";
  const text = [
    `Hello ${safeName},`,
    "",
    "An Admin has verified your One Cainta account.",
    `Assigned role: ${roleLabel}`,
    "",
    "You can now sign in. A security code will be sent to your email for each new sign-in.",
    `Open One Cainta: ${appOrigin}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#233b4d;line-height:1.6"><p><strong>ONE CAINTA</strong></p><h2>Your account has been verified</h2><p>Hello ${escapeHtml(safeName)},</p><p>An Admin has verified your One Cainta account.</p><p>Your assigned role: <strong>${escapeHtml(roleLabel)}</strong></p><p>You can now sign in. A security code will be sent to your email for each new sign-in.</p><p><a href="${escapeHtml(appOrigin)}">Open One Cainta</a></p></div>`;
  const boundary = `one-cainta-${crypto.randomUUID()}`;
  const mime = [
    `From: ${sender}`,
    `To: ${recipient}`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    text,
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    html,
    `--${boundary}--`,
  ].join("\r\n");
  return base64Url(mime);
}
