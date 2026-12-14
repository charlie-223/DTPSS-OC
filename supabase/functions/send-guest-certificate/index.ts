import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function jsonResponse(status: number, body: Record<string, unknown>, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin },
  });
}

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

function certificateMessage(sender: string, recipient: string, fullName: string, programTitle: string, code: string, origin: string) {
  const subject = "Your One Cainta Guest participation certificate";
  const verificationUrl = `${origin}/?verifyGuestCertificate=${encodeURIComponent(code)}`;
  const text = [
    `Hello ${fullName},`,
    "",
    `Your Guest Participant / Non-Resident certificate for ${programTitle} is ready.`,
    "This certificate records participation only; it is not proof of residency or Barangay membership.",
    "",
    `Verify the certificate: ${verificationUrl}`,
    `Verification code: ${code}`,
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;color:#233b4d;line-height:1.6"><p><strong>ONE CAINTA · DISASTER PREPAREDNESS</strong></p><h2>Your Guest participation certificate is ready</h2><p>Hello ${escapeHtml(fullName)},</p><p>Your Guest Participant / Non-Resident certificate for <strong>${escapeHtml(programTitle)}</strong> has been issued.</p><p>This certificate records participation only. It is not proof of Cainta residency or Barangay membership.</p><p><a href="${escapeHtml(verificationUrl)}">Verify this certificate</a></p><p>Verification code: <code>${escapeHtml(code)}</code></p></div>`;
  const safeSubject = `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(subject)))}?=`;
  const boundary = `one-cainta-${crypto.randomUUID()}`;
  const mime = [
    `From: ${sender}`,
    `To: ${recipient}`,
    `Subject: ${safeSubject}`,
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

Deno.serve(async request => {
  const origin = request.headers.get("origin") ?? "";
  const configuredOrigin = (Deno.env.get("APP_ORIGIN") ?? "").replace(/\/+$/, "");
  const allowedOrigins = new Set([
    configuredOrigin,
    "https://dtpss-oc.vercel.app",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
  ].filter(Boolean));
  if (request.method === "OPTIONS") {
    if (!allowedOrigins.has(origin)) return new Response(null, { status: 403 });
    return new Response("ok", { headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin } });
  }
  if (request.method !== "POST" || !allowedOrigins.has(origin)) {
    return jsonResponse(403, { error: "Request origin or method is not allowed." }, origin);
  }

  const authorization = request.headers.get("authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const gmailClientId = Deno.env.get("GMAIL_CLIENT_ID");
  const gmailClientSecret = Deno.env.get("GMAIL_CLIENT_SECRET");
  const gmailRefreshToken = Deno.env.get("GMAIL_REFRESH_TOKEN");
  const gmailSender = Deno.env.get("GMAIL_SENDER");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey) {
    return jsonResponse(401, { error: "An authenticated Guest session is required." }, origin);
  }
  if (!gmailClientId || !gmailClientSecret || !gmailRefreshToken || !gmailSender) {
    return jsonResponse(503, {
      error: "Certificate email is not configured. Set the Gmail OAuth secrets in Supabase before sending email copies.",
    }, origin);
  }

  let body: { verificationCode?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { error: "A valid JSON request body is required." }, origin);
  }
  const verificationCode = typeof body.verificationCode === "string" ? body.verificationCode : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(verificationCode)) {
    return jsonResponse(400, { error: "Provide a valid Guest certificate verification code." }, origin);
  }

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userResult, error: userError } = await caller.auth.getUser(authorization.slice("Bearer ".length));
  if (userError || !userResult.user?.email_confirmed_at) {
    return jsonResponse(401, { error: "A verified Guest session is required." }, origin);
  }
  const { data: profile, error: profileError } = await caller.from("user_profiles")
    .select("id,email,full_name,role").eq("id", userResult.user.id).single();
  if (profileError || profile?.role !== "guest" || profile.email !== userResult.user.email) {
    return jsonResponse(403, { error: "Only the verified Guest certificate owner can email a certificate copy." }, origin);
  }
  const { data: certificate, error: certificateError } = await caller.from("guest_certificates")
    .select("verification_code,training_program_id,full_name")
    .eq("verification_code", verificationCode)
    .eq("user_id", userResult.user.id)
    .maybeSingle();
  if (certificateError || !certificate) {
    return jsonResponse(404, { error: "This Guest certificate is not available to your account." }, origin);
  }
  const { data: program, error: programError } = await caller.from("workspace_records")
    .select("payload").eq("collection", "programs").eq("record_id", certificate.training_program_id).maybeSingle();
  if (programError || !program?.payload?.title) {
    console.error("Unable to load certificate program title:", programError?.message);
    return jsonResponse(500, { error: "The certificate program details could not be loaded." }, origin);
  }
  const { error: reservationError } = await caller.rpc("reserve_guest_certificate_email", {
    p_verification_code: verificationCode,
  });
  if (reservationError) {
    return jsonResponse(429, { error: reservationError.message }, origin);
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: gmailClientId,
      client_secret: gmailClientSecret,
      refresh_token: gmailRefreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!tokenResponse.ok) {
    console.error("Gmail OAuth token refresh failed with status:", tokenResponse.status);
    return jsonResponse(502, { error: "Gmail authentication failed. Verify the Gmail OAuth secrets." }, origin);
  }
  const tokenResult: { access_token?: string } = await tokenResponse.json();
  if (!tokenResult.access_token) {
    return jsonResponse(502, { error: "Gmail did not issue an access token." }, origin);
  }
  const gmailResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenResult.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      raw: certificateMessage(
        gmailSender,
        profile.email,
        certificate.full_name,
        program.payload.title,
        verificationCode,
        origin,
      ),
    }),
  });
  if (!gmailResponse.ok) {
    console.error("Gmail API rejected a Guest certificate email with status:", gmailResponse.status);
    return jsonResponse(502, { error: "Gmail rejected the certificate email. Check the Gmail API and sender settings." }, origin);
  }
  return jsonResponse(200, { sent: true }, origin);
});
