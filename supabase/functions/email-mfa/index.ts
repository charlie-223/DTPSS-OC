import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { mfaAccessState } from "./access.ts";

const headers = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function jsonResponse(status: number, body: Record<string, unknown>, origin: string) {
  const responseHeaders = new Headers(headers);
  if (origin) responseHeaders.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders,
  });
}

function getTokenClaims(token: string): Record<string, unknown> | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
}

function createCode(): string {
  const range = 1_000_000;
  const limit = Math.floor(0x1_0000_0000 / range) * range;
  const value = new Uint32Array(1);
  do {
    crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return String(value[0] % range).padStart(6, "0");
}

async function hashCode(code: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(code));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
}

function base64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function emailMessage(sender: string, recipient: string, code: string): string {
  const html = `<div style="font-family:Arial,sans-serif;color:#233b4d;line-height:1.6"><p><strong>ONE CAINTA</strong></p><h2>Your sign-in security code</h2><p>Enter this code to finish signing in:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px">${code}</p><p>This code expires in 5 minutes. If you did not try to sign in, you can ignore this email.</p></div>`;
  const mime = [
    `From: ${sender}`,
    `To: ${recipient}`,
    "Subject: Your One Cainta sign-in code",
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    html,
  ].join("\r\n");
  return base64Url(mime);
}

Deno.serve(async request => {
  const origin = request.headers.get("origin") ?? "";
  const appOrigin = (Deno.env.get("APP_ORIGIN") ?? "").replace(/\/+$/, "");
  const allowedOrigins = new Set([
    appOrigin,
    "https://one-cainta-dptss.netlify.app",
    "https://dtpss-oc.vercel.app",
    "https://caintadptss.publicsafetyandsecurity.com",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5500",
    "http://127.0.0.1:5500",
  ].filter(Boolean));

  if (request.method === "OPTIONS") {
    if (!allowedOrigins.has(origin)) return new Response(null, { status: 403 });
    return new Response("ok", { headers: { ...headers, "Access-Control-Allow-Origin": origin } });
  }
  if (request.method !== "POST" || !allowedOrigins.has(origin)) {
    return jsonResponse(403, { error: "Request origin or method is not allowed." }, allowedOrigins.has(origin) ? origin : "");
  }

  const authorization = request.headers.get("authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(401, { error: "An authenticated account session is required." }, origin);
  }

  let body: { action?: unknown; code?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { error: "A valid JSON request body is required." }, origin);
  }
  if (!["status", "send", "verify"].includes(String(body.action))) {
    return jsonResponse(400, { error: "Choose a valid email verification action." }, origin);
  }

  const accessToken = authorization.slice("Bearer ".length);
  let claims: Record<string, unknown> | null;
  try {
    claims = getTokenClaims(accessToken);
  } catch (error) {
    console.error("Unable to read email MFA session claims:", error);
    return jsonResponse(401, { error: "The account session could not be verified." }, origin);
  }
  const sessionId = typeof claims?.session_id === "string" ? claims.session_id : null;
  if (!sessionId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sessionId)) {
    return jsonResponse(401, { error: "The account session is invalid. Sign in again." }, origin);
  }
  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userResult, error: userError } = await caller.auth.getUser(accessToken);
  const user = userResult.user;
  if (userError || !user?.email || !user.email_confirmed_at) {
    return jsonResponse(401, { error: "A valid, email-confirmed account session is required." }, origin);
  }

  const { data: profile, error: profileError } = await admin.from("user_profiles")
    .select("role,account_status")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    console.error("Unable to check account approval before email MFA:", profileError);
    return jsonResponse(500, { error: "Could not verify account approval before sign-in security." }, origin);
  }
  const accessState = mfaAccessState(profile);

  if (body.action === "status") {
    if (accessState !== "eligible") {
      return jsonResponse(200, {
        eligible: false,
        reason: accessState,
        verified: false,
      }, origin);
    }
    const { data: challenge, error } = await admin.from("email_mfa_challenges")
      .select("verified_at,expires_at")
      .eq("user_id", user.id)
      .eq("session_id", sessionId)
      .maybeSingle();
    if (error) {
      console.error("Unable to check email MFA status:", error);
      return jsonResponse(500, { error: "Could not check the email verification status." }, origin);
    }
    const verified = Boolean(challenge?.verified_at);
    return jsonResponse(200, { eligible: true, verified }, origin);
  }

  if (accessState !== "eligible") {
    return jsonResponse(403, {
      error: accessState === "pending_approval"
        ? "Your confirmed email is awaiting Admin approval before sign-in security can be completed."
        : "This account is not approved for workspace access. Contact an Admin.",
    }, origin);
  }

  if (body.action === "send") {
    const secret = Deno.env.get("MFA_OTP_SECRET");
    const gmailClientId = Deno.env.get("GMAIL_CLIENT_ID");
    const gmailClientSecret = Deno.env.get("GMAIL_CLIENT_SECRET");
    const gmailRefreshToken = Deno.env.get("GMAIL_REFRESH_TOKEN");
    const gmailSender = Deno.env.get("GMAIL_SENDER");
    if (!secret || secret.length < 32 || !gmailClientId || !gmailClientSecret ||
        !gmailRefreshToken || !gmailSender || /[\r\n]/.test(gmailSender)) {
      console.error("Email MFA is missing a strong MFA_OTP_SECRET or Gmail OAuth configuration.");
      return jsonResponse(500, { error: "Email security codes are not configured. Contact the site administrator." }, origin);
    }

    const code = createCode();
    const otpHash = await hashCode(code, secret);
    const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const { data: reserved, error: reserveError } = await admin.rpc("request_email_mfa_code", {
      p_user_id: user.id,
      p_session_id: sessionId,
      p_otp_hash: otpHash,
      p_expires_at: expiresAt,
    });
    if (reserveError) {
      const tooSoon = /wait before requesting another/i.test(reserveError.message);
      const rateLimited = /too many email security codes/i.test(reserveError.message);
      if (!tooSoon && !rateLimited) console.error("Unable to reserve email MFA code:", reserveError);
      return jsonResponse(tooSoon || rateLimited ? 429 : 500, {
        error: tooSoon
          ? "Please wait one minute before requesting another code."
          : rateLimited
            ? "Too many codes were requested. Please try again in 10 minutes."
            : "Could not prepare an email security code.",
      }, origin);
    }
    if (reserved !== true) {
      return jsonResponse(200, { verified: true }, origin);
    }

    let tokenResponse: Response;
    try {
      tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: gmailClientId,
          client_secret: gmailClientSecret,
          refresh_token: gmailRefreshToken,
          grant_type: "refresh_token",
        }),
      });
    } catch (error) {
      console.error("Unable to refresh the Gmail access token:", error);
      return jsonResponse(502, { error: "Gmail authentication failed. Try again later." }, origin);
    }
    let tokenResult: { access_token?: string; error?: string; error_description?: string };
    try {
      tokenResult = await tokenResponse.json();
    } catch (error) {
      console.error("Unable to read the Gmail OAuth response:", error);
      return jsonResponse(502, { error: "Gmail did not return valid authentication data." }, origin);
    }
    if (!tokenResponse.ok) {
      const oauthError = typeof tokenResult.error === "string" ? tokenResult.error : "unknown_error";
      console.error("Gmail OAuth token refresh failed:", oauthError, tokenResponse.status);
      const message = oauthError === "invalid_grant"
        ? "Google rejected the saved Gmail authorization. The project owner must reconnect Gmail and update the OAuth refresh token in Supabase."
        : oauthError === "invalid_client"
          ? "Google rejected the Gmail OAuth client. The project owner must check the client ID and secret in Supabase."
          : "Gmail authentication failed. The project owner must check the Gmail OAuth settings in Supabase.";
      return jsonResponse(502, { error: message }, origin);
    }
    if (!tokenResult.access_token) {
      console.error("Gmail OAuth response did not contain an access token.");
      return jsonResponse(502, { error: "Gmail did not issue an access token." }, origin);
    }

    let gmailResponse: Response;
    try {
      gmailResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenResult.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw: emailMessage(gmailSender, user.email, code) }),
      });
    } catch (error) {
      console.error("Unable to contact the Gmail API:", error);
      return jsonResponse(502, { error: "Gmail could not be reached. Wait a minute and try again." }, origin);
    }
    if (!gmailResponse.ok) {
      let gmailError = "";
      try {
        const detail = await gmailResponse.json();
        gmailError = typeof detail?.error?.status === "string"
          ? detail.error.status
          : typeof detail?.error?.errors?.[0]?.reason === "string"
            ? detail.error.errors[0].reason
            : "";
      } catch (error) {
        console.error("Unable to read the Gmail API error response:", error);
      }
      console.error("Gmail API rejected an email MFA message:", gmailError || "unknown_error", gmailResponse.status);
      const message = gmailResponse.status === 403
        ? "Gmail denied permission to send the code. The project owner must check that the Gmail API is enabled and the OAuth grant includes gmail.send."
        : "Gmail could not deliver the security code. The project owner must check the Gmail API and sender settings.";
      return jsonResponse(502, { error: message }, origin);
    }
    return jsonResponse(200, { message: `A security code was sent to ${user.email}. It expires in 5 minutes.` }, origin);
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) {
    return jsonResponse(400, { error: "Enter the 6-digit code from your email." }, origin);
  }
  const secret = Deno.env.get("MFA_OTP_SECRET");
  if (!secret || secret.length < 32) {
    console.error("Email MFA is missing MFA_OTP_SECRET.");
    return jsonResponse(500, { error: "Email security codes are not configured. Contact the site administrator." }, origin);
  }
  const { data: verified, error: verifyError } = await admin.rpc("verify_email_mfa_code", {
    p_user_id: user.id,
    p_session_id: sessionId,
    p_otp_hash: await hashCode(code, secret),
  });
  if (verifyError) {
    console.error("Unable to verify email MFA code:", verifyError);
    return jsonResponse(500, { error: "Could not verify the email security code." }, origin);
  }
  return jsonResponse(200, { verified: verified === true }, origin);
});
