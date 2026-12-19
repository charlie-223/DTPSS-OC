import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildPersonalAnalytics } from "./analytics.ts";
import { scoreAttempt } from "./scoring.ts";
import { approvedCategories, preparednessTopic } from "./safety.ts";

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
type ChatLanguage = "en" | "fil";
type WorkspaceRecord = {
  collection: string;
  record_id: string;
  payload: Json;
};
type AssessmentRow = {
  id: string;
  resident_id: string;
  participant_id: string | null;
  scenario_id: string;
  hazard: string;
  accuracy_score: number;
  response_score: number;
  response_time_seconds: number;
  procedural_score: number | null;
  final_score: number;
  readiness_class: string;
  knowledge_gaps: Json;
  feedback: string;
  feedback_source: string;
  created_at: string;
};
type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};
type KabalikatDatabase = {
  public: {
    Tables: {
      workspace_records: Table<WorkspaceRecord>;
      user_profiles: Table<{ id: string; role: string }>;
      ai_assessments: Table<AssessmentRow, Omit<AssessmentRow, "id" | "created_at">>;
      community_emergency_resources: Table<{
        id: string;
        resource_type: "evacuation_center" | "hotline";
        title: string;
        barangay: string | null;
        address: string | null;
        phone: string | null;
        details: string | null;
        source_url: string;
        is_verified: boolean;
      }>;
    };
    Views: Record<never, never>;
    Functions: {
      consume_kabalikat_ai_request: {
        Args: { p_user_id: string; p_action: string };
        Returns: boolean;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function numberInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function lines(value: unknown) {
  return typeof value === "string"
    ? value.split(/\r?\n/).map(line => line.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean)
    : [];
}

function hasPersonalContactDetails(value: string) {
  return /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(value) ||
    /(?:\+?63|0)\s*9(?:[\s()-]*\d){9}/.test(value);
}

async function consumeQuota(
  service: SupabaseClient<KabalikatDatabase>,
  userId: string,
  action: string,
  origin: string,
) {
  const { data: allowed, error } = await service.rpc("consume_kabalikat_ai_request", {
    p_user_id: userId,
    p_action: action,
  });
  if (error) {
    console.error("Unable to check KABALIKAT AI rate limit:", error.message);
    return jsonResponse(503, { error: "KABALIKAT AI rate limits are not configured. Contact the system administrator." }, origin);
  }
  if (!allowed) {
    return jsonResponse(429, { error: "KABALIKAT AI request limit reached. Please try again later." }, origin);
  }
  return null;
}

function localEmergencyDirectoryQuestion(question: string) {
  return /\b(evacuation cent(?:er|re)s?|shelter|sentro(?: ng)? paglikas|hotlines?|hot line|emergency number|barangay number|pinakamalapit|evacuation site|evacuation route|safe route|routes?|ruta|daan|numero ng emergency|saan lilikas|saan ang evacuation)\b/i
    .test(question);
}

function detectChatLanguage(question: string): ChatLanguage {
  return /[\u00C0-\u024F]|[^\x00-\x7F]/.test(question) ||
    /\b(ako|ang|ano|ba|bakit|dapat|din|gusto|ito|iyong|ko|kung|may|mo|mga|namin|niyo|paano|para|rin|saan|tungkol|wala|yung|lindol|bagyo|baha|sunog)\b/i.test(question)
    ? "fil"
    : "en";
}

function workspacePayloadText(payload: Json | null | undefined, keys: string[]) {
  if (!isRecord(payload)) return "";
  return keys.map(key => {
    const value = payload[key];
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      return `${key}: ${String(value)}`;
    }
    return "";
  }).filter(Boolean).join(", ");
}

async function buildOwnAccountContext(
  profile: { role: string },
  userId: string,
  caller: SupabaseClient<KabalikatDatabase>,
  service: SupabaseClient<KabalikatDatabase>,
) {
  const role = profile.role;
  if (role === "user") {
    const [
      participantResult,
      programResult,
      scenarioResult,
      assessmentResult,
      feedbackResult,
      householdResult,
      checkinResult,
    ] = await Promise.all([
      service.from("workspace_records").select("record_id,payload").eq("collection", "participants").eq("payload->>userId", userId).limit(100),
      caller.from("workspace_records").select("record_id,payload").eq("collection", "programs").limit(200),
      caller.from("workspace_records").select("record_id,payload").eq("collection", "scenarios").limit(200),
      service.from("ai_assessments").select("hazard,accuracy_score,response_score,procedural_score,final_score,readiness_class,knowledge_gaps,feedback,created_at").eq("resident_id", userId).order("created_at", { ascending: false }).limit(20),
      service.from("workspace_records").select("record_id,payload").eq("collection", "trainingFeedback").eq("payload->>userId", userId).limit(100),
      service.from("workspace_records").select("payload").eq("collection", "residentHouseholds").eq("payload->>userId", userId).limit(1),
      service.from("workspace_records").select("payload").eq("collection", "residentCheckins").eq("payload->>userId", userId).order("record_id", { ascending: false }).limit(20),
    ]);

    const participants = (participantResult.data || [])
      .filter(record => isRecord(record.payload))
      .map(record => ({ id: record.record_id, payload: record.payload as Record<string, Json> }));
    const participantIds = new Set(participants.map(record => record.id));
    const ownEvaluationsResult = await service.from("workspace_records")
      .select("record_id,payload")
      .eq("collection", "evaluations")
      .limit(1000);
    const ownEvaluations = (ownEvaluationsResult.data || [])
      .filter(record => isRecord(record.payload) &&
        participantIds.has(String(record.payload.participantId || "")))
      .map(record => workspacePayloadText(record.payload, ["participantId", "score", "rating", "average", "status", "date", "feedback", "safety", "teamwork", "response", "notes"]));

    const ownSessions = participants.map(record =>
      workspacePayloadText(record.payload, ["programId", "status", "name", "phone", "date", "attendance"])
    ).filter(Boolean);
    const availablePrograms = (programResult.data || [])
      .filter(record => isRecord(record.payload) &&
        record.payload.status === "Scheduled")
      .map(record => workspacePayloadText(record.payload, ["title", "disasterType", "date", "time", "location", "capacity", "status", "instructorId"]))
      .filter(Boolean);
    const availableScenarios = (scenarioResult.data || [])
      .filter(record => isRecord(record.payload))
      .map(record => workspacePayloadText(record.payload, ["title", "hazard", "severity", "duration", "affectedZone"]))
      .filter(Boolean);
    const practiceResults = (assessmentResult.data || []).map(row =>
      `hazard=${row.hazard || "General"}, score=${row.final_score ?? "none"}, readiness=${row.readiness_class || "none"}, accuracy=${row.accuracy_score ?? "none"}, response=${row.response_score ?? "none"}, procedure=${row.procedural_score ?? "none"}, date=${row.created_at || "unknown"}`
    );
    const feedback = (feedbackResult.data || [])
      .filter(record => isRecord(record.payload))
      .map(record => workspacePayloadText(record.payload, ["programId", "rating", "comments", "createdAt"]))
      .filter(Boolean);
    const household = householdResult.data?.[0]?.payload && isRecord(householdResult.data[0].payload)
      ? workspacePayloadText(householdResult.data[0].payload, ["safetyStatus", "barangay", "priorityNeeds", "completedLessons", "emergencyContact"])
      : "";
    const checkins = (checkinResult.data || [])
      .filter(record => isRecord(record.payload))
      .map(record => workspacePayloadText(record.payload, ["status", "barangay", "needsAssistance", "checkedInAt", "message"]))
      .filter(Boolean);

    return [
      "Account scope: Resident. Use only this resident's own data.",
      `Own training sessions/enrollment records: ${ownSessions.length ? ownSessions.join("; ") : "none"}.`,
      `Own instructor evaluations: ${ownEvaluations.length ? ownEvaluations.join("; ") : "none"}.`,
      `Own practice results: ${practiceResults.length ? practiceResults.join("; ") : "none"}.`,
      `Own training feedback: ${feedback.length ? feedback.join("; ") : "none"}.`,
      `Own household profile/check-ins: ${[household, checkins.join("; ")].filter(Boolean).join(" | ") || "none"}.`,
      `Available public training programs: ${availablePrograms.length ? availablePrograms.join("; ") : "none"}.`,
      `Available public simulation scenarios: ${availableScenarios.length ? availableScenarios.join("; ") : "none"}.`,
      "Privacy rule: Never name or reveal another resident, participant, staff account, or administrator.",
    ].join("\n");
  }

  if (role === "staff") {
    const [programResult, scenarioResult] = await Promise.all([
      caller.from("workspace_records").select("record_id,payload").eq("collection", "programs").limit(500),
      caller.from("workspace_records").select("record_id,payload").eq("collection", "scenarios").limit(500),
    ]);
    const assignedPrograms = (programResult.data || [])
      .filter(record => isRecord(record.payload) && String(record.payload.instructorId || "") === userId)
      .map(record => workspacePayloadText(record.payload, ["title", "disasterType", "date", "time", "location", "status", "capacity"]))
      .filter(Boolean);
    const assignedScenarioIds = new Set((programResult.data || [])
      .filter(record => isRecord(record.payload) && String(record.payload.instructorId || "") === userId)
      .map(record => isRecord(record.payload) ? String(record.payload.scenarioId || "") : "")
      .filter(Boolean));
    const assignedScenarios = (scenarioResult.data || [])
      .filter(record => assignedScenarioIds.has(record.record_id))
      .map(record => workspacePayloadText(record.payload, ["title", "hazard", "severity", "duration", "affectedZone"]))
      .filter(Boolean);
    return [
      "Account scope: Staff/Instructor. Use only this staff account's assigned work.",
      `Assigned training programs: ${assignedPrograms.length ? assignedPrograms.join("; ") : "none"}.`,
      `Assigned simulation scenarios: ${assignedScenarios.length ? assignedScenarios.join("; ") : "none"}.`,
      "Privacy rule: Do not reveal unrelated resident names or records. Summarize only aggregate or operational information needed for assigned work.",
    ].join("\n");
  }

  const [programResult, scenarioResult, participantResult] = await Promise.all([
    service.from("workspace_records").select("record_id,payload").eq("collection", "programs").limit(500),
    service.from("workspace_records").select("record_id,payload").eq("collection", "scenarios").limit(500),
    service.from("workspace_records").select("record_id,payload").eq("collection", "participants").limit(1000),
  ]);
  const programs = (programResult.data || []).length;
  const scheduled = (programResult.data || []).filter(record => isRecord(record.payload) && record.payload.status === "Scheduled").length;
  const scenarios = (scenarioResult.data || []).length;
  const enrolled = (participantResult.data || []).filter(record => isRecord(record.payload) && record.payload.status === "Confirmed").length;
  return [
    "Account scope: Admin. Provide role-safe workspace summaries, not personal details of named residents or staff.",
    `Aggregate workspace data: ${programs} programs, ${scheduled} scheduled, ${scenarios} simulations, ${enrolled} confirmed enrollments.`,
  ].join("\n");
}
function generalPreparednessFallback(question: string, language: ChatLanguage) {
  const filipino = language === "fil";
  if (preparednessTopic(question) === "go-bag" ||
      (filipino && /\bgo[- ]?bag\b|emerhensyang bag|bag.*emerhens/i.test(question))) {
    return filipino
      ? "Para sa Go-Bag: maghanda ng maikling pagkain at tubig, first-aid kit, gamot, flashlight at spare batteries, kapote o payong, spare clothes, whistle, dokumento sa waterproof pouch, power bank, at emergency contacts. Panatilihing nasa madaling abutin at suriin/ipalit ang supply kada kalahating taon."
      : "For a Go-Bag, prepare drinking water, ready-to-eat food, a first-aid kit, medicines, flashlight and spare batteries, rain gear, spare clothing, a whistle, waterproof copies of important documents, a power bank, and emergency contacts. Keep it accessible and replace expired supplies regularly.";
  }
  if (preparednessTopic(question) === "earthquake" ||
      (filipino && /\blindol\b/i.test(question))) {
    return filipino
      ? "Sa lindol: gawin ang Drop, Cover, at Hold On. Magtago sa ilalim ng matibay na mesa at protektahan ang ulo at leeg. Huwag tumakbo palabas habang nanginginig. Pag humupa ang pagyanig, lumabas nang maingat, sundan ang opisyal na evacuation route, at mag-ingat sa sirang linya at gusali. Kung may agarang panganib sa buhay, tawagan ang 911."
      : "During an earthquake, Drop, Cover, and Hold On. Take cover under sturdy furniture and protect your head and neck. Do not run outside while shaking. After shaking stops, evacuate carefully using an official route and watch for damaged structures or utility lines. For immediate life-threatening danger, call 911.";
  }
  if (preparednessTopic(question) === "fire" ||
      (filipino && /\bsunog|usok\b/i.test(question))) {
    return filipino
      ? "Sa sunog: buksan ang alarma, lumabas nang mabilis at maayos, at pumunta sa paunang itinalagang assembly area. Isara ang pintong dinaanan kung ligtas, huwag gumamit ng elevator, at huwag bumalik para kumuha ng gamit. Kung puno ng usok ang daan, gumapang kung kailangan at lumayo sa sunog. Tawagan ang 911 para sa aktwal na emergency."
      : "During a fire, activate the alarm, evacuate quickly and calmly, and go to the designated assembly area. Close doors only if it is safe, never use elevators, and do not return for belongings. If smoke is heavy, keep low and move away from the fire. Call 911 for an actual emergency.";
  }
  if (preparednessTopic(question) === "flood-or-typhoon" ||
      (filipino && /\bbaha|bagyo\b/i.test(question))) {
    return filipino
      ? "Para sa baha o bagyo: makinig sa opisyal na banta at pre-emptive evacuation advisory. Ilipat sa mas mataas at ligtas na lugar, ilayo ang mahahalagang gamit at gamit sa emergency sa panganib, at huwag tumawid sa rumaragasang baha. Huwag maglakad o magmaneho sa hindi alam na lalim ng tubig. Sundan ang municipal at BDRRMC updates."
      : "For floods or typhoons, follow official warnings and pre-emptive evacuation instructions. Move to higher ground or a designated safe area, protect essential supplies, and never enter moving or unknown floodwater. Do not walk or drive through flooded roads. Follow Municipality of Cainta and BDRRMC updates.";
  }
  if (preparednessTopic(question) === "family-emergency-plan" ||
      (filipino && /\bpamilya|tahanan|meeting point|emergency plan\b/i.test(question))) {
    return filipino
      ? "Gumawa ng family emergency plan: tukuyin ang dalawang meeting point, emergency contact at out-of-town contact, paraan ng komunikasyon kapag walang signal, mga evacuation route, at listahan ng special needs at gamot ng bawat miyembro. Maghanda ng Go-Bag at regular na mag-simulate kasama ang pamilya."
      : "Create a family emergency plan: identify two meeting points, an emergency contact and an out-of-area contact, communication methods if signal is unavailable, evacuation routes, and special needs or medicines for each household member. Prepare a Go-Bag and practice the plan regularly.";
  }
  return filipino
    ? "Makakatulong ang maikling preparedness steps: malaman ang opisyal na evacuation route, maghanda ng Go-Bag, itala ang emergency contacts, at makinig sa Municipality of Cainta at BDRRMC advisories. Para sa agarang life-threatening emergency, tawagan ang 911."
    : "Use these preparedness steps: know official evacuation routes, prepare a Go-Bag, save emergency contacts, and follow Municipality of Cainta and BDRRMC advisories. For immediate life-threatening danger, call 911.";
}

function isAccountQuestion(question: string) {
  return /\b(my|mine|own|account|my results|my score|my history|my training|my sessions|my performance|my enrollment)\b|\b(ko|kong|akin|aking|sarili)\b/i.test(question);
}

function isPersonalAnalyticsQuestion(question: string) {
  const asksForAnalytics = /\b(analytics|analysis|chart|charts|graph|graphs|progress|trend|trends|readiness|knowledge gaps?|score|scores|result|results|performance|score history|performance report)\b|\b(analitika|graph|grap|tsart|pag-unlad|kahandaan|kaalaman|iskor|puntos|marka|resulta|pagganap)\b/i.test(question);
  if (!asksForAnalytics) return false;
  return isAccountQuestion(question) ||
    /\b(show|display|give|view|see|ipakita|ibigay|tingnan)\b.{0,50}\b(analytics|chart|charts|graph|graphs|progress|trend|readiness|knowledge gaps?|score history)\b/i.test(question);
}

function accountContextFallback(question: string, accountContext: string, language: ChatLanguage) {
  if (!isAccountQuestion(question)) return null;
  const lower = question.toLowerCase();
  const lines = accountContext.split("\n").filter(Boolean);
  let relevant = lines.filter(line => {
    if (/\b(performance|evaluation|practice|result|score|marka|nakuha)\b/i.test(lower)) {
      return /Own instructor evaluations|Own practice results|Own training feedback/i.test(line);
    }
    if (/\b(available|join|salihan|browse|upcoming|training|program|simulation|scenario)\b/i.test(lower)) {
      return /Own training|Available public training|Available public simulation/i.test(line);
    }
    if (/\b(history|session|enrolled|joined|kasaysayan)\b/i.test(lower)) {
      return /Own training sessions|Own household|Own training feedback/i.test(line);
    }
    return /Account scope|Own training sessions|Own instructor evaluations|Available public training|Available public simulation/i.test(line);
  });
  if (!relevant.length) relevant = lines;
  const label = language === "fil"
    ? "Narito ang impormasyon mula sa iyong sariling account:"
    : "Here is information from your own account:";
  return `${label}\n${relevant.join("\n")}`;
}

function localReportSummary(
  reportCount: number,
  evaluationCount: number,
  residentCount: number,
  hazards: string[],
  gaps: string[],
) {
  return [
    `Field reports recorded: ${reportCount}.`,
    `Evaluations represented: ${evaluationCount} across ${residentCount} residents.`,
    `Hazard categories: ${hazards.join(", ") || "none recorded"}.`,
    `Aggregate learning areas: ${gaps.join(", ") || "none recorded"}.`,
    "Draft based only on submitted aggregate records; authorized staff must review and verify it before official use.",
  ].join(" ");
}

async function localEmergencyDirectoryAnswer(
  question: string,
  service: SupabaseClient<KabalikatDatabase>,
  origin: string,
  language: ChatLanguage,
) {
  const copy = language === "fil"
    ? {
      empty: "Wala pang tumutugmang impormasyong lokal na beripikado sa directory. Huwag umasa sa hindi beripikadong lokasyon o numero; tingnan ang opisyal na anunsyo ng Cainta/BDRRMC. Kung may agarang panganib sa buhay, tumawag sa 911 at sundin ang tagubilin ng responders.",
      unavailable: "Pansamantalang hindi available ang beripikadong lokal na directory. Makipag-ugnayan sa opisyal na Cainta/BDRRMC channels; tumawag sa 911 kung may agarang panganib.",
      hotline: "Hotline",
      center: "Sentro ng paglikas",
      barangay: "Barangay",
      address: "Address",
      contact: "Contact",
      details: "Detalye",
      source: "Opisyal na mapagkukunan",
      listIntro: "Mga beripikadong lokal na tala mula sa directory:",
      nearest: " Hindi ko matutukoy kung alin ang pinakamalapit dahil wala akong lokasyon mo; tingnan ang address at kumonsulta sa opisyal na lokal na gabay.",
      route: " Walang beripikadong ruta sa directory na ito; sundin ang opisyal na lokal na evacuation instructions.",
      safety: " Sundin ang pinakabagong tagubilin ng responders; tumawag sa 911 kung may agarang panganib.",
    }
    : {
      empty: "There are no matching verified local details in the directory yet. Do not rely on unverified locations or numbers; check official Cainta/BDRRMC announcements. If someone is in immediate danger, call 911 and follow responders' instructions.",
      unavailable: "The verified local emergency directory is temporarily unavailable. Contact official Cainta/BDRRMC channels; call 911 if someone is in immediate danger.",
      hotline: "Hotline",
      center: "Evacuation center",
      barangay: "Barangay",
      address: "Address",
      contact: "Contact",
      details: "Details",
      source: "Official source",
      listIntro: "Verified local directory entries:",
      nearest: " I can't determine which location is nearest without your location; check the address and consult official local guidance.",
      route: " No verified route is listed in this directory; follow official local evacuation instructions.",
      safety: " Follow the latest instructions from responders; call 911 if someone is in immediate danger.",
    };
  const { data: resources, error } = await service.from("community_emergency_resources")
    .select("resource_type,title,barangay,address,phone,details,source_url")
    .eq("is_verified", true)
    .order("resource_type")
    .order("title")
    .limit(30);
  if (error) {
    console.error("Unable to load verified local emergency resources:", error.message);
    return jsonResponse(503, { error: copy.unavailable }, origin);
  }

  const asksForHotline = /\b(hotlines?|hot line|emergency number|barangay number|numero ng emergency)\b/i.test(question);
  const asksForCenter = /\b(evacuation cent(?:er|re)s?|shelter|sentro(?: ng)? paglikas|evacuation site|pinakamalapit|saan lilikas|saan ang evacuation)\b/i.test(question);
  const asksForRoute = /\b(evacuation route|safe route|routes?|ruta|daan)\b/i.test(question);
  const matchingResources = (resources || []).filter(resource =>
    (!asksForHotline && !asksForCenter) ||
    (asksForHotline && resource.resource_type === "hotline") ||
    (asksForCenter && resource.resource_type === "evacuation_center")
  );
  if (!matchingResources.length) {
    return jsonResponse(200, {
      answer: copy.empty,
      source: "verified-local-directory-empty",
    }, origin);
  }

  const asksNearest = /\b(nearest|closest|pinakamalapit)\b/i.test(question);
  const entries = matchingResources.map(resource => [
    `${resource.resource_type === "hotline" ? copy.hotline : copy.center}: ${resource.title}`,
    resource.barangay ? `${copy.barangay}: ${resource.barangay}` : "",
    resource.address ? `${copy.address}: ${resource.address}` : "",
    resource.phone ? `${copy.contact}: ${resource.phone}` : "",
    resource.details ? `${copy.details}: ${resource.details}` : "",
    `${copy.source}: ${resource.source_url}`,
  ].filter(Boolean).join(" · "));
  const nearestNote = asksNearest
    ? copy.nearest
    : "";
  const routeNote = asksForRoute
    ? copy.route
    : "";
  return jsonResponse(200, {
    answer: `${copy.listIntro}\n${entries.join("\n")}${nearestNote}${routeNote}${copy.safety}`,
    source: "verified-local-directory",
  }, origin);
}

async function handleAssessment(
  body: Record<string, unknown>,
  userId: string,
  caller: SupabaseClient<KabalikatDatabase>,
  service: SupabaseClient<KabalikatDatabase>,
  origin: string,
) {
  const scenarioId = typeof body.scenarioId === "string" ? body.scenarioId.trim() : "";
  const selectedOption = typeof body.selectedOption === "string" ? body.selectedOption.trim() : "";
  const responseTimeSeconds = body.responseTimeSeconds;
  if (!scenarioId || scenarioId.length > 100 || !selectedOption || selectedOption.length > 500 ||
      !numberInRange(responseTimeSeconds, 0, 300)) {
    return jsonResponse(400, { error: "Provide a valid scenario answer and response time." }, origin);
  }

  const { data: scenarioRecord, error: scenarioError } = await service.from("workspace_records")
    .select("payload")
    .eq("collection", "scenarios")
    .eq("record_id", scenarioId)
    .single();
  if (scenarioError || !scenarioRecord || !isRecord(scenarioRecord.payload)) {
    console.error("Unable to load the scenario for KABALIKAT assessment:", scenarioError?.message);
    return jsonResponse(404, { error: "This simulation scenario could not be found." }, origin);
  }
  const scenario = scenarioRecord.payload;
  const options = lines(scenario.decisionOptions);
  const correctDecision = typeof scenario.correctDecision === "string" ? scenario.correctDecision.trim() : "";
  if (!options.some(option => option === selectedOption) || !options.includes(correctDecision)) {
    return jsonResponse(400, { error: "This scenario does not have a valid scoring answer configured." }, origin);
  }

  const decisionWindow = numberInRange(scenario.decisionWindowSeconds, 5, 300)
    ? scenario.decisionWindowSeconds
    : 30;
  const expectedSteps = lines(scenario.proceduralSteps);
  const received = Array.isArray(body.completedStepIndexes) ? body.completedStepIndexes : [];
  let stepIndexes: number[] = [];
  if (expectedSteps.length) {
    stepIndexes = received.filter(
      (index): index is number => numberInRange(index, 0, expectedSteps.length - 1),
    );
    if (stepIndexes.length !== received.length ||
        stepIndexes.length > expectedSteps.length ||
        new Set(stepIndexes).size !== stepIndexes.length) {
      return jsonResponse(400, { error: "The ordered procedure response is invalid." }, origin);
    }
  } else if (received.length) {
        return jsonResponse(400, { error: "This scenario has no scored procedure steps." }, origin);
  }
  const scores = scoreAttempt(
        selectedOption === correctDecision,
        responseTimeSeconds,
        decisionWindow,
        expectedSteps.length,
        stepIndexes,
  );
  const { accuracyScore, responseScore, proceduralScore, finalScore, readinessClass, knowledgeGaps } = scores;

  let participantId: string | null = null;
  const { data: enrollments, error: enrollmentError } = await caller.from("workspace_records")
    .select("record_id,payload")
    .eq("collection", "participants")
    .eq("payload->>userId", userId)
    .eq("payload->>status", "Confirmed");
  if (enrollmentError) {
    console.error("Unable to link KABALIKAT assessment to the resident's enrollment:", enrollmentError.message);
    return jsonResponse(500, { error: "The assessment could not be linked to your training record." }, origin);
  }
  const { data: programs, error: programsError } = await caller.from("workspace_records")
    .select("payload")
    .eq("collection", "programs");
  if (programsError) {
    console.error("Unable to load programs for KABALIKAT assessment:", programsError.message);
    return jsonResponse(500, { error: "Training details could not be loaded for the assessment." }, origin);
  }
  const matchingProgramIds = new Set((programs || [])
    .filter(record => isRecord(record.payload) && record.payload.scenarioId === scenarioId)
    .map(record => isRecord(record.payload) ? record.payload.id : null));
  participantId = enrollments?.find(enrollment =>
    isRecord(enrollment.payload) && matchingProgramIds.has(enrollment.payload.programId)
  )?.record_id || null;

  const hazard = String(scenario.hazard || "this hazard").slice(0, 80);
  const configuredFeedback = String(scenario.decisionFeedback || "").trim().slice(0, 500);
  const feedback = [
    `Accuracy ${accuracyScore}/100.`,
    accuracyScore < 70
      ? `Review the safe decision configured for ${hazard}.${configuredFeedback ? ` ${configuredFeedback}` : ""}`
      : "Your decision met the configured accuracy threshold.",
    `Response-time rubric ${responseScore}/100.`,
    responseScore < 70 ? "Practice recognizing the hazard early; never trade safety for speed." : "",
    proceduralScore === null
      ? "Procedural adherence was not configured for this scenario."
      : `Procedural adherence ${proceduralScore}/100.${proceduralScore < 70 ? " Review the configured steps and practice them in order." : ""}`,
    knowledgeGaps.length ? `Learning areas to review: ${knowledgeGaps.join(", ")}.` : "No gaps were detected by the configured rubric.",
    "Practice result only; not a guarantee of real-world readiness.",
  ].filter(Boolean).join(" ");
  const { data: savedAssessment, error: saveError } = await service.from("ai_assessments")
    .insert({
      resident_id: userId,
      participant_id: participantId,
      scenario_id: scenarioId,
      hazard: String(scenario.hazard || "General preparedness").slice(0, 80),
      accuracy_score: accuracyScore,
      response_score: responseScore,
      response_time_seconds: responseTimeSeconds,
      procedural_score: proceduralScore,
      final_score: finalScore,
      readiness_class: readinessClass,
      knowledge_gaps: knowledgeGaps,
      feedback,
      feedback_source: "rubric",
    })
    .select("id,scenario_id,hazard,accuracy_score,response_score,response_time_seconds,procedural_score,final_score,readiness_class,knowledge_gaps,feedback,created_at")
    .single();
  if (saveError) {
    console.error("Unable to store KABALIKAT assessment:", saveError.message);
    return jsonResponse(500, { error: "The assessment score could not be saved." }, origin);
  }
  return jsonResponse(200, {
    assessment: savedAssessment,
    feedbackSource: "rubric",
    note: "This automated training rubric is not a validated machine-learning model and does not guarantee real-world readiness.",
  }, origin);
}

Deno.serve(async request => {
  const origin = request.headers.get("origin") ?? "";
  const configuredOrigin = (Deno.env.get("APP_ORIGIN") ?? "").replace(/\/+$/, "");
  const allowedOrigins = new Set([
    configuredOrigin,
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
    return jsonResponse(401, { error: "An authenticated workspace account is required." }, origin);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!isRecord(parsed)) return jsonResponse(400, { error: "A valid JSON object is required." }, origin);
    body = parsed;
  } catch {
    return jsonResponse(400, { error: "A valid JSON request body is required." }, origin);
  }
  const action = body.action;
  if (!["chat", "assess", "report-summary"].includes(String(action))) {
    return jsonResponse(400, { error: "Choose a supported KABALIKAT AI action." }, origin);
  }

  const token = authorization.slice("Bearer ".length);
  const caller = createClient<KabalikatDatabase>(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userResult, error: userError } = await caller.auth.getUser(token);
  if (userError || !userResult.user) {
    return jsonResponse(401, { error: "The workspace session is invalid or expired." }, origin);
  }
  const { data: profile, error: profileError } = await caller.from("user_profiles")
    .select("role").eq("id", userResult.user.id).single();
  if (profileError || !["admin", "staff", "user"].includes(profile?.role || "")) {
    return jsonResponse(403, { error: "An active Resident, Staff, or Admin account is required." }, origin);
  }
  const service = createClient<KabalikatDatabase>(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (action === "assess") {
    if (profile.role !== "user") {
      return jsonResponse(403, { error: "Simulation scoring is available only to signed-in Resident accounts." }, origin);
    }
    const quotaError = await consumeQuota(service, userResult.user.id, "assess", origin);
    if (quotaError) return quotaError;
    return await handleAssessment(body, userResult.user.id, caller, service, origin);
  }

  if (action === "chat") {
    const question = typeof body.question === "string" ? body.question.trim() : "";
    if (!question || question.length > 1000) {
      return jsonResponse(400, { error: "Enter a question of 1–1,000 characters." }, origin);
    }
    const language = detectChatLanguage(question);
    if (hasPersonalContactDetails(question)) {
      return jsonResponse(400, { error: "For privacy, remove email addresses and phone numbers before asking." }, origin);
    }
    const quotaError = await consumeQuota(service, userResult.user.id, "chat", origin);
    if (quotaError) return quotaError;
    if (localEmergencyDirectoryQuestion(question)) {
      return await localEmergencyDirectoryAnswer(question, service, origin, language);
    }
    if (isPersonalAnalyticsQuestion(question)) {
      if (profile.role !== "user") {
        return jsonResponse(403, {
          error: "Personal resident analytics are available only in the signed-in Resident account.",
        }, origin);
      }
      const { data: assessments, error: assessmentsError } = await caller.from("ai_assessments")
        .select("hazard,accuracy_score,response_score,procedural_score,final_score,readiness_class,knowledge_gaps,created_at")
        .eq("resident_id", userResult.user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (assessmentsError) {
        console.error("Unable to load the authenticated resident's own KABALIKAT analytics:", assessmentsError);
        return jsonResponse(500, { error: "Could not load your private KABALIKAT analytics." }, origin);
      }
      const analytics = buildPersonalAnalytics(assessments || []);
      const answer = analytics.assessmentCount
        ? language === "fil"
          ? `Narito ang pribado mong KABALIKAT practice analytics mula sa ${analytics.assessmentCount} na simulation. Ikaw lang ang account na pinanggalingan ng mga datos na ito. Ang readiness labels ay gabay lamang batay sa scoring rubric, hindi garantiya ng kahandaan sa totoong sakuna.`
          : `Here are your private KABALIKAT practice analytics from ${analytics.assessmentCount} simulation(s). These results are scoped to your signed-in account. Readiness labels are rubric-based guidance, not a guarantee of real-world preparedness.`
        : language === "fil"
          ? "Wala ka pang KABALIKAT simulation na may score. Kumpletuhin ang isang simulation para magkaroon ng pribado mong progress at knowledge-gap charts."
          : "You do not have a scored KABALIKAT simulation yet. Complete a simulation to generate your private progress and knowledge-gap charts.";
      return jsonResponse(200, {
        answer,
        source: "own-account-analytics",
        analytics,
      }, origin);
    }
    if (isAccountQuestion(question)) {
      const accountContext = await buildOwnAccountContext(
        profile,
        userResult.user.id,
        caller,
        service,
      );
      return jsonResponse(200, {
        answer: accountContextFallback(question, accountContext, language) ||
          (language === "fil"
            ? "Wala akong nakitang tumutugmang detalye sa iyong account."
            : "I could not find matching information in your account."),
        source: "own-account-local",
      }, origin);
    }

    const topic = preparednessTopic(question);
    if (!topic) {
      return jsonResponse(200, {
        answer: language === "fil"
          ? "Makakasagot ako tungkol sa Go-Bag, lindol, sunog, baha o bagyo, at family emergency plan. Para sa ibang paksa, kumonsulta sa opisyal na preparedness guidance."
          : "I can help with Go-Bags, earthquakes, fires, floods or typhoons, and family emergency plans. For other topics, consult official preparedness guidance.",
        source: "approved-knowledge-base",
      }, origin);
    }

    const approvedGuidance = generalPreparednessFallback(question, language);
    return jsonResponse(200, { answer: approvedGuidance, source: "approved-knowledge-base" }, origin);
  }

  if (!["admin", "staff"].includes(profile.role)) {
    return jsonResponse(403, { error: "Only Staff and Admin accounts can summarize drill reports." }, origin);
  }
  if (!isRecord(body.summary)) {
    return jsonResponse(400, { error: "Provide a report summary object." }, origin);
  }
  const summary = body.summary;
  const countFields = ["reportCount", "evaluationCount", "residentCount"];
  if (countFields.some(key => !numberInRange(summary[key], 0, 100000))) {
    return jsonResponse(400, { error: "Report summary counts must be non-negative whole numbers." }, origin);
  }
  const hazards = approvedCategories(summary.hazards, "hazards");
  const gaps = approvedCategories(summary.gaps, "gaps");
  const quotaError = await consumeQuota(service, userResult.user.id, "report-summary", origin);
  if (quotaError) return quotaError;
  const reportCount = summary.reportCount as number;
  const evaluationCount = summary.evaluationCount as number;
  const residentCount = summary.residentCount as number;
  return jsonResponse(200, {
    summary: localReportSummary(reportCount, evaluationCount, residentCount, hazards, gaps),
    draft: true,
    source: "local-aggregate-template",
  }, origin);
});
