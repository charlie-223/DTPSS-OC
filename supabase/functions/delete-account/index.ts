import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildAccountRoleEmail, shouldSendRoleAssignmentEmail, type ApprovedRole } from "./role-email.ts";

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

async function sendRoleAssignmentEmail(
  sender: string,
  recipient: string,
  fullName: string,
  role: ApprovedRole,
  appOrigin: string,
) {
  const clientId = Deno.env.get("GMAIL_CLIENT_ID");
  const clientSecret = Deno.env.get("GMAIL_CLIENT_SECRET");
  const refreshToken = Deno.env.get("GMAIL_REFRESH_TOKEN");
  if (!clientId || !clientSecret || !refreshToken || !sender) {
    return "Gmail notifications are not configured. Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, and GMAIL_SENDER in Supabase secrets.";
  }

  let tokenResponse: Response;
  try {
    tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
  } catch (error) {
    console.error("Gmail OAuth token refresh request failed:", error);
    return "Gmail could not be reached to send the role confirmation email.";
  }
  if (!tokenResponse.ok) {
    console.error("Gmail OAuth token refresh failed with status:", tokenResponse.status);
    return "Gmail authentication failed. Verify the Gmail OAuth secrets.";
  }
  let tokenResult: { access_token?: string };
  try {
    tokenResult = await tokenResponse.json();
  } catch (error) {
    console.error("Gmail OAuth response could not be read:", error);
    return "Gmail returned an invalid authentication response.";
  }
  if (!tokenResult.access_token) {
    console.error("Gmail OAuth response did not contain an access token.");
    return "Gmail did not issue an access token.";
  }

  let gmailResponse: Response;
  try {
    gmailResponse = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenResult.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        raw: buildAccountRoleEmail(sender, recipient, fullName, role, appOrigin),
      }),
    });
  } catch (error) {
    console.error("Gmail role confirmation request failed:", error);
    return "Gmail could not be reached to send the role confirmation email.";
  }
  if (!gmailResponse.ok) {
    console.error("Gmail API rejected a role confirmation email with status:", gmailResponse.status);
    return "Gmail rejected the role confirmation email. Check the Gmail API and sender settings.";
  }
  let messageId = "";
  try {
    const result: unknown = await gmailResponse.json();
    if (result && typeof result === "object" && "id" in result && typeof result.id === "string") {
      messageId = result.id;
    }
  } catch (error) {
    console.error("Gmail accepted the role confirmation email, but its message ID could not be read:", error);
  }
  console.info("Gmail accepted a role confirmation email.", {
    messageId: messageId || "unavailable",
  });
  return null;
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") ?? "";
  const configuredOrigin = (Deno.env.get("APP_ORIGIN") ?? "").replace(/\/+$/, "");
  const allowedOrigins = new Set([
    configuredOrigin,
    "https://caintadptss.publicsafetyandsecurity.com",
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
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(401, { error: "An authenticated Admin session is required." }, origin);
  }

  let body: { action?: unknown; userId?: unknown; role?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse(400, { error: "A valid JSON request body is required." }, origin);
  }
  const action = body.action;
  const userId = typeof body.userId === "string" ? body.userId : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (action !== "delete" && action !== "update-role" && action !== "resend-role-email") {
    return jsonResponse(400, { error: "Choose a supported account action." }, origin);
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return jsonResponse(400, { error: "Provide a valid workspace account ID." }, origin);
  }
  if (!password || password.length > 1024) {
    return jsonResponse(400, { error: "Enter your Admin password to confirm this change." }, origin);
  }
  const requestedRole = typeof body.role === "string" ? body.role : "";
  if (action === "update-role" &&
      !["pending", "user", "guest", "staff", "admin"].includes(requestedRole)) {
    return jsonResponse(400, { error: "Choose a valid workspace role." }, origin);
  }

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userResult, error: userError } = await caller.auth.getUser(authorization.slice("Bearer ".length));
  if (userError || !userResult.user) {
    return jsonResponse(401, { error: "The administrator session is invalid or expired." }, origin);
  }
  if (userResult.user.id === userId) {
    const ownAccountError = action === "resend-role-email"
      ? "You cannot resend a role confirmation email to your own Admin account."
      : action === "update-role" ? "You cannot change your own Admin role." : "You cannot delete your own signed-in account.";
    return jsonResponse(400, { error: ownAccountError }, origin);
  }
  const { data: callerProfile, error: callerProfileError } = await caller.from("user_profiles")
    .select("role").eq("id", userResult.user.id).single();
  if (callerProfileError || callerProfile?.role !== "admin") {
    return jsonResponse(403, { error: "Only an Admin can manage workspace accounts." }, origin);
  }

  const passwordVerifier = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: passwordError } = await passwordVerifier.auth.signInWithPassword({
    email: userResult.user.email ?? "",
    password,
  });
  if (passwordError) {
    return jsonResponse(401, { error: "The Admin password is incorrect. Check it and try again." }, origin);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: targetProfile, error: targetProfileError } = await adminClient.from("user_profiles")
    .select("role,full_name").eq("id", userId).single();
  if (targetProfileError || !targetProfile) {
    return jsonResponse(404, { error: "The workspace account could not be found." }, origin);
  }
  if (action === "resend-role-email") {
    if (!["user", "guest", "staff", "admin"].includes(targetProfile.role)) {
      return jsonResponse(400, { error: "Only an account with an assigned role can receive a role confirmation email." }, origin);
    }
    const { data: targetAuth, error: targetAuthError } = await adminClient.auth.admin.getUserById(userId);
    const recipient = targetAuth?.user?.email;
    if (targetAuthError || !recipient) {
      console.error("Unable to resolve the account email for a role confirmation resend:", targetAuthError?.message ?? "Email not found");
      return jsonResponse(502, { error: "The account's registered sign-in email could not be found." }, origin);
    }
    let emailError: string | null;
    try {
      emailError = await sendRoleAssignmentEmail(
        Deno.env.get("GMAIL_SENDER") ?? "",
        recipient,
        targetProfile.full_name ?? "",
        targetProfile.role as ApprovedRole,
        configuredOrigin || "https://caintadptss.publicsafetyandsecurity.com",
      );
    } catch (error) {
      console.error("Role confirmation email resend failed:", error);
      emailError = "An unexpected email delivery error occurred. Verify the Gmail configuration and retry.";
    }
    if (emailError) {
      return jsonResponse(502, { error: emailError, email_sent: false }, origin);
    }
    return jsonResponse(200, {
      message: "Role confirmation email sent to the account's registered sign-in email.",
      role: targetProfile.role,
      email_sent: true,
    }, origin);
  }
  if (action === "update-role") {
    if (userId === userResult.user.id) {
      return jsonResponse(400, { error: "You cannot change your own Admin role." }, origin);
    }
    const { data: updatedProfile, error: roleError } = await adminClient.from("user_profiles")
      .update({ role: requestedRole }).eq("id", userId).select("id,role").single();
    if (roleError || !updatedProfile) {
      console.error("Unable to update workspace account role:", roleError?.message ?? "Profile not found");
      return jsonResponse(400, { error: roleError?.message ?? "The account role could not be updated." }, origin);
    }
    if (!shouldSendRoleAssignmentEmail(targetProfile.role, updatedProfile.role)) {
      return jsonResponse(200, {
        message: "Workspace account role updated.",
        role: updatedProfile.role,
        email_sent: false,
        email_required: false,
      }, origin);
    }

    const { data: targetAuth, error: targetAuthError } = await adminClient.auth.admin.getUserById(userId);
    const recipient = targetAuth?.user?.email;
    if (targetAuthError || !recipient) {
      return jsonResponse(502, {
        error: "The role was updated, but the account's registered sign-in email could not be found.",
        role_updated: true,
        role: updatedProfile.role,
        email_sent: false,
        email_required: true,
      }, origin);
    }
    const appOrigin = configuredOrigin || "https://caintadptss.publicsafetyandsecurity.com";
    let emailError: string | null;
    try {
      emailError = await sendRoleAssignmentEmail(
        Deno.env.get("GMAIL_SENDER") ?? "",
        recipient,
        targetProfile.full_name ?? "",
        updatedProfile.role as ApprovedRole,
        appOrigin,
      );
    } catch (error) {
      console.error("Role confirmation email failed after the account role was updated:", error);
      emailError = "An unexpected email delivery error occurred. Verify the Gmail configuration and retry.";
    }
    if (emailError) {
      return jsonResponse(502, {
        error: `The role was updated, but the role confirmation email could not be sent. ${emailError}`,
        role_updated: true,
        role: updatedProfile.role,
        email_sent: false,
        email_required: true,
      }, origin);
    }
    return jsonResponse(200, {
      message: "Workspace account role updated and confirmation email sent.",
      role: updatedProfile.role,
      email_sent: true,
      email_required: true,
    }, origin);
  }

  if (targetProfile.role === "admin") {
    return jsonResponse(400, { error: "Change this account's role before deleting it. Admin accounts cannot be deleted directly." }, origin);
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
  if (deleteError) {
    console.error("Unable to delete workspace account:", deleteError.message);
    return jsonResponse(500, { error: "The account could not be deleted. Try again or contact the project owner." }, origin);
  }
  return jsonResponse(200, { message: "Workspace account deleted." }, origin);
});
