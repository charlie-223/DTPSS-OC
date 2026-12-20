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
  const subject = "Congratulations! Your One Cainta account is verified";
  const text = [
    `Hello ${safeName},`,
    "",
    "Congratulations! Na-verify na ng Admin ang iyong One Cainta account.",
    `Itinalagang role: ${roleLabel}`,
    "",
    "Maaari ka nang mag-sign in. Magpapadala ng security code sa iyong email sa bawat pag-sign in.",
    `Buksan ang One Cainta: ${appOrigin}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#233b4d;line-height:1.6"><p><strong>ONE CAINTA</strong></p><h2>Congratulations! Verified na ang iyong account</h2><p>Hello ${escapeHtml(safeName)},</p><p>Na-verify na ng Admin ang iyong One Cainta account.</p><p>Itinalagang role: <strong>${escapeHtml(roleLabel)}</strong></p><p>Maaari ka nang mag-sign in. Magpapadala ng security code sa iyong email sa bawat pag-sign in.</p><p><a href="${escapeHtml(appOrigin)}">Buksan ang One Cainta</a></p></div>`;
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
