(() => {
  "use strict";

  const CONFIG_KEY = "readyph-supabase-config-v1";
  const THEME_KEY = "one-cainta-theme";
  const REMEMBERED_LOGIN_EMAIL_KEY = "one-cainta-remembered-login-email";
  const LOGIN_ATTEMPT_KEY_PREFIX = "one-cainta-login-attempts:";
  const LOGIN_MAX_ATTEMPTS = 5;
  const LOGIN_LOCK_DURATION_MS = 2 * 60_000;
  const LOGIN_ATTEMPT_WINDOW_MS = 15 * 60_000;
  const WORKSPACE_IDLE_TIMEOUT_MS = 5 * 60_000;
  const WORKSPACE_IDLE_WARNING_MS = 60_000;
  const DEFAULT_CONFIG = Object.freeze({
    url: "https://sybjlkqrrkhxbfdumxuh.supabase.co",
    anonKey: "sb_publishable_fhHfvg4dZ0eRtRzP6ERG4Q_S95kzFkT"
  });
  const AUTH_REDIRECT_URL = "https://caintadptss.publicsafetyandsecurity.com/";
  const SIGNUP_CONFIRMATION_REDIRECT_URL = AUTH_REDIRECT_URL;
  const pageTitles = {
    dashboard: "Dashboard",
    programs: "Training Program Management",
    scenarios: "Simulation Scenario Builder",
    participants: "Participant Registration",
    evaluations: "Performance Evaluation",
    reports: "Disaster Drill Reporting",
    announcements: "Announcements",
    "system-settings": "System Settings",
    users: "Account Management",
    notifications: "Notifications",
    "my-sessions": "My Sessions",
    "my-performance": "My Performance",
    "browse-drills": "Learning & Simulation",
    "my-household": "Household Preparedness",
    "my-certificates": "My Certificates",
    "guest-programs": "Programs & Applications",
    "guest-learning": "Learning Materials",
    "guest-simulations": "Simulation Drills",
    "guest-participation": "My Participation",
    "guest-certificates": "Guest Certificates",
    "guest-feedback": "Feedback & Evaluation"
  };
  const userPortalPages = ["my-sessions", "my-performance", "browse-drills", "my-household", "my-certificates"];
  const guestPortalPages = [
    "guest-programs",
    "guest-learning",
    "guest-simulations",
    "guest-participation",
    "guest-certificates",
    "guest-feedback"
  ];
  const householdChecklistItems = [
    ["water", "Drinking water for each household member"],
    ["food", "Ready-to-eat food and a manual can opener"],
    ["first-aid", "First-aid kit and essential medicines"],
    ["light", "Flashlight, spare batteries, and whistle"],
    ["documents", "Copies of identification and important documents in a waterproof pouch"],
    ["power", "Charged power bank and emergency radio"],
    ["clothing", "Extra clothing, hygiene supplies, and face masks"],
    ["contacts", "Family emergency contacts and meeting point agreed"],
    ["routes", "Evacuation routes and alternate routes reviewed"],
    ["needs", "Special-needs supplies and assistance plan prepared"]
  ];
  const residentLessonIds = ["earthquake", "fire", "flood-typhoon"];
  const guestLessonIds = ["flood", "fire", "earthquake", "typhoon"];
  const guestLessons = [
    { id: "flood", title: "Flood safety", hazard: "Baha", description: "Follow official warnings and evacuation instructions. Move to higher ground using a safe route; never walk, swim, or drive through floodwater. Keep away from downed power lines." },
    { id: "fire", title: "Fire safety", hazard: "Sunog", description: "Alert others and evacuate using the nearest safe exit. Stay low under smoke, do not use elevators, and call emergency responders from a safe location. Use an extinguisher only if trained and you have a clear exit." },
    { id: "earthquake", title: "Earthquake preparedness", hazard: "Lindol", description: "During shaking, Drop, Cover, and Hold On. Protect your head and neck; stay away from glass. After shaking stops, follow official instructions and use designated evacuation routes." },
    { id: "typhoon", title: "Typhoon preparedness", hazard: "Bagyo", description: "Monitor official weather advisories, prepare essential supplies, and evacuate when instructed. Stay indoors away from windows during severe winds; avoid floodwater and coastal hazard areas." }
  ];
  const residentStatusOptions = ["Safe", "Needs Assistance", "Evacuated"];

  const demoData = {
    programs: [
      { id: "p1", title: "Cainta Community Emergency Response", type: "First aid", disasterType: "General preparedness", date: futureDate(7), time: "09:00", location: "Cainta Municipal Hall", capacity: 35, status: "Scheduled", description: "Basic first aid, incident reporting, and safe evacuation for community volunteers in Cainta, Rizal." },
      { id: "p2", title: "Earthquake Preparedness Workshop", type: "Evacuation", disasterType: "Earthquake", date: futureDate(14), time: "13:30", location: "Cainta Municipal Training Center", capacity: 50, status: "Scheduled", description: "Drop, cover, and hold; evacuation routes; and family preparedness planning." },
      { id: "p3", title: "Flood Response and Rescue Basics", type: "Emergency response", disasterType: "Flood", date: futureDate(-5), location: "Riverside Covered Court", capacity: 25, status: "Completed", description: "Flood warning signs, safe evacuation, and basic water-rescue awareness." }
    ],
    scenarios: [
      { id: "s1", title: "Magnitude 6.8 Earthquake", hazard: "Earthquake", severity: "High", duration: 45, objectives: "Practice drop-cover-hold; account for all participants; use the designated evacuation route.", steps: "1. Sound the earthquake alarm.\n2. Participants take cover for 60 seconds.\n3. Evacuate to the assembly area.\n4. Conduct a headcount and report missing persons." },
      { id: "s2", title: "Rising River Flood Alert", hazard: "Flood", severity: "High", duration: 60, affectedZone: "Purok 3", occurrenceTime: "Night", decisionQuestion: "A tree blocks your usual route as floodwater rises. What should you do?", decisionOptions: "Go around the tree through the floodwater.\nUse the pre-identified alternate route to higher ground.\nWait near the river for further instructions.", correctDecision: "Use the pre-identified alternate route to higher ground.", decisionFeedback: "Use a designated alternate route to reach higher ground. Do not enter moving or unknown floodwater.", objectives: "Test early-warning communication and orderly evacuation to higher ground.", steps: "1. Issue a simulated flood advisory.\n2. Activate the community communication tree.\n3. Move participants to the identified safe zone.\n4. Check vulnerable-person support and headcount." },
      { id: "s3", title: "Residential Fire Evacuation", hazard: "Fire", severity: "Medium", duration: 30, objectives: "Practice alarm response, safe exit selection, and assembly-point accounting.", steps: "1. Activate the fire alarm.\n2. Evacuate using marked routes; do not use elevators.\n3. Gather at the assembly point.\n4. Report any simulated injury to the safety officer." }
    ],
    participants: [
      { id: "u1", name: "Maria Santos", age: 34, gender: "Female", email: "maria.santos@example.com", phone: "0917 123 4567", affiliation: "Cainta, Rizal", address: "San Isidro Street", zone: "Zone 1", participantType: "Ordinary Resident", specialNeeds: [], programId: "p1", registeredAt: todayDate(), status: "Confirmed", emergencyContact: "Ana Santos — 0917 222 3333" },
      { id: "u2", name: "Jose Reyes", age: 42, gender: "Male", email: "jose.reyes@example.com", phone: "0918 234 5678", affiliation: "Municipal Health Office", address: "Cainta, Rizal", zone: "Zone 2", participantType: "BDRRMC Member", specialNeeds: [], programId: "p2", registeredAt: todayDate(), status: "Confirmed", emergencyContact: "Lina Reyes — 0918 333 4444" },
      { id: "u3", name: "Angela Cruz", age: 68, gender: "Female", email: "angela.cruz@example.com", phone: "0919 345 6789", affiliation: "Cainta, Rizal", address: "San Isidro Street", zone: "Zone 1", participantType: "Ordinary Resident", specialNeeds: ["Senior citizen"], programId: "p1", registeredAt: todayDate(), status: "Pending", emergencyContact: "Mark Cruz — 0919 444 5555" },
      { id: "u4", name: "Miguel Dela Cruz", age: 29, gender: "Male", email: "miguel.delacruz@example.com", phone: "0920 456 7890", affiliation: "Community Volunteer", address: "Cainta, Rizal", zone: "Zone 2", participantType: "First Responder", specialNeeds: [], programId: "p2", registeredAt: todayDate(), status: "Confirmed", emergencyContact: "Rosa Dela Cruz — 0920 555 6666" }
    ],
    evaluations: [
      { id: "e1", participantId: "u1", scenarioId: "s1", date: todayDate(), preparedness: 4, response: 5, teamwork: 4, safety: 5, accuracy: 5, responseTimeSeconds: 95, feedback: "Clear communication and excellent awareness of the evacuation route." },
      { id: "e2", participantId: "u2", scenarioId: "s2", date: todayDate(), preparedness: 4, response: 4, teamwork: 5, safety: 4, accuracy: 4, responseTimeSeconds: 160, feedback: "Worked well with the group. Review the emergency communication checklist." }
    ],
    aiAssessments: [],
    reports: [
      { id: "r1", title: "Cainta Municipal Earthquake Drill", scenarioId: "s1", date: todayDate(), location: "Cainta Municipal Hall", startTime: "09:00", endTime: "10:15", targetPopulation: 40, attendance: 32, safeCount: 30, missingCount: 1, injuredCount: 1, outcome: "Needs improvement", bottlenecks: "One evacuation route slowed near the assembly area.", aarNotes: "Review route capacity and assign an additional marshal.", incidents: "One participant required additional route guidance.", summary: "Headcount identified 30 safe, 1 missing, and 1 requiring medical assistance. Review route capacity before the next exercise." }
    ],
    materials: [],
    evaluationSettings: [],
    trainingFeedback: [],
    residentHouseholds: [],
    residentCheckins: [],
    staffActivities: [],
    guestApplications: [],
    guestLearningProgress: [],
    guestDrillResults: [],
    guestFeedback: [],
    guestCertificates: []
  };

  let data = emptyData();
  let aiAssessmentsUnavailable = false;
  let adminAnnouncements = [];
  let emergencyResources = [];
  let workspaceNotifications = [];
  let pendingRegistrationCount = 0;
  let pushSubscription = null;
  let supabaseClient = null;
  let currentProfile = null;
  let staffProfiles = [];
  let workspaceNotificationTimer = null;
  let currentSession = null;
  let pendingEmailMfaSession = null;
  let inviteSession = null;
  let invitationRedirect = false;
  let passwordRecovery = false;
  let authMode = "login";
  let pendingConfirmationEmail = "";
  let signedOutAuthMessage = null;
  let ignoreNextSignedOutEvent = false;
  let loginLockTimer = null;
  let signedOutCountdownTimer = null;
  let signedOutScreenActive = false;
  let authCardResizeAnimation = null;
  let pageEnterAnimationTimer = null;
  let currentPage = "dashboard";
  let editingId = null;
  let pendingStaffOperationType = "";
  let programLocationMap = null;
  let programLocationMarker = null;
  let qrScannerStream = null;
  let qrScannerActive = false;
  let toastTimer;
  let workspaceActivityTimer = null;
  let workspaceIdleTimer = null;
  let workspaceIdleCountdownTimer = null;
  let workspaceIdleDeadline = 0;
  let workspaceIdleLastActivityAt = 0;
  let workspaceIdleLogoutInFlight = false;
  let accountActivityTimer = null;
  let activityUpdateInFlight = false;
  let pendingAccountAction = null;
  let deleteConfirmationFocusTarget = null;
  let workspaceOffline = false;
  let offlineWorkspaceOnly = false;
  let workspaceSyncInFlight = false;
  let workspaceConflicts = [];
  let kabalikatNudgeStartTimer = null;
  let kabalikatNudgeTimer = null;
  let kabalikatNudgeShown = false;
  const content = document.getElementById("page-content");
  const backdrop = document.getElementById("modal-backdrop");
  const pageLoader = document.getElementById("page-loader");
  const deleteConfirmationBackdrop = document.getElementById("delete-confirmation-backdrop");
  const signOutBackdrop = document.getElementById("sign-out-backdrop");
  const idleTimeoutBackdrop = document.getElementById("idle-timeout-backdrop");
  const idleTimeoutCountdown = document.getElementById("idle-timeout-countdown");
  const idleTimeoutContinueButton = document.getElementById("idle-timeout-continue");
  const idleTimeoutSignOutButton = document.getElementById("idle-timeout-sign-out");
  const form = document.getElementById("record-form");
  const signedOutScreen = document.getElementById("signed-out-screen");
  const signedOutCountdown = document.getElementById("signed-out-countdown");
  const signedOutMessage = document.getElementById("signed-out-message");
  const pageLoaderMessage = pageLoader.querySelector("[data-page-loader-message]");
  const kabalikatWidget = document.getElementById("kabalikat-widget");
  const kabalikatLauncher = document.getElementById("kabalikat-launcher");
  const kabalikatNudge = document.getElementById("kabalikat-nudge");
  const kabalikatChatPanel = document.getElementById("kabalikat-chat-panel");
  const kabalikatChatClose = document.getElementById("kabalikat-chat-close");
  const kabalikatChatQuestion = document.getElementById("kabalikat-chat-question");
  const kabalikatSuggestions = document.getElementById("kabalikat-suggestions");
  const kabalikatConversation = document.querySelector("[data-kabalikat-conversation]");
  const kabalikatLanguageCopy = {
    en: {
      title: "Preparedness & safety",
      languageLabel: "Response language",
      suggestionsTitle: "Suggested questions",
      suggestionsLabel: "Suggested questions",
      questionLabel: "What would you like to ask?",
      placeholder: "Type your question here...",
      submit: "Ask KABALIKAT AI",
      disclaimer: "Your question is answered using this system's approved guidance; it is not sent to an external AI provider. General guidance only, not emergency service. Call 911 if someone is in immediate danger.",
      closeLabel: "Close KABALIKAT AI",
      loading: "KABALIKAT AI is preparing a safety response…",
      errorPrefix: "KABALIKAT AI is unavailable: ",
      errorToastPrefix: "KABALIKAT AI could not answer: ",
      suggestions: [
        "What should I pack in an emergency go-bag?",
        "What should I do during an earthquake?",
        "How can I prepare for floods or typhoons?",
        "How do I make a family emergency plan?",
      ],
    },
    fil: {
      title: "Paghahanda at kaligtasan",
      languageLabel: "Wika ng sagot",
      suggestionsTitle: "Mga mungkahing tanong",
      suggestionsLabel: "Mga mungkahing tanong",
      questionLabel: "Ano ang gusto mong itanong?",
      placeholder: "I-type ang tanong mo rito...",
      submit: "Itanong kay KABALIKAT AI",
      disclaimer: "Gamit ang aprubadong gabay ng system sasagutin ang tanong mo; hindi ito ipinapadala sa external AI provider. Pangkalahatang gabay lamang ito, hindi serbisyong pang-emergency. Tumawag sa 911 kapag may agarang panganib.",
      closeLabel: "Isara ang KABALIKAT AI",
      loading: "Inihahanda ng KABALIKAT AI ang gabay sa kaligtasan…",
      errorPrefix: "Hindi available ang KABALIKAT AI: ",
      errorToastPrefix: "Hindi nasagot ng KABALIKAT AI: ",
      suggestions: [
        "Ano ang dapat ilagay sa emergency go-bag?",
        "Ano ang dapat gawin kapag lumindol?",
        "Paano maghanda sa baha o bagyo?",
        "Paano gumawa ng family emergency plan?",
      ],
    },
  };
  function currentKabalikatLanguage() {
    return "en";
  }
  function applyKabalikatLanguage() {
    const language = currentKabalikatLanguage();
    const copy = kabalikatLanguageCopy[language];
    document.querySelectorAll("[data-kabalikat-copy]").forEach(element => {
      const key = element.dataset.kabalikatCopy;
      if (typeof copy[key] === "string") element.textContent = copy[key];
    });
    kabalikatChatQuestion.placeholder = copy.placeholder;
    kabalikatChatClose.setAttribute("aria-label", copy.closeLabel);
    kabalikatSuggestions.setAttribute("aria-label", copy.suggestionsLabel);
    kabalikatSuggestions.querySelectorAll("[data-kabalikat-suggestion]").forEach((button, index) => {
      const question = copy.suggestions[index];
      button.textContent = question;
      button.dataset.kabalikatSuggestion = question;
    });
  }
  applyKabalikatLanguage();
  function dismissKabalikatNudge() {
    if (kabalikatNudgeStartTimer !== null) window.clearTimeout(kabalikatNudgeStartTimer);
    if (kabalikatNudgeTimer !== null) window.clearTimeout(kabalikatNudgeTimer);
    kabalikatNudgeStartTimer = null;
    kabalikatNudgeTimer = null;
    kabalikatNudge.classList.remove("is-visible");
    kabalikatNudge.hidden = true;
  }
  function updateKabalikatWidgetVisibility() {
    const appShell = document.getElementById("app-shell");
    const canUseAssistant = Boolean(currentSession && currentProfile &&
      ["admin", "staff", "user"].includes(currentProfile.role) &&
      !appShell.classList.contains("hidden"));
    kabalikatWidget.hidden = !canUseAssistant;
    if (!canUseAssistant) {
      dismissKabalikatNudge();
      kabalikatNudgeShown = false;
      kabalikatChatPanel.hidden = true;
      kabalikatLauncher.setAttribute("aria-expanded", "false");
      return;
    }
    if (kabalikatNudgeShown) return;
    kabalikatNudgeShown = true;
    kabalikatNudgeStartTimer = window.setTimeout(() => {
      kabalikatNudgeStartTimer = null;
      if (kabalikatWidget.hidden || !kabalikatChatPanel.hidden) return;
      kabalikatNudge.hidden = false;
      kabalikatNudge.classList.add("is-visible");
      kabalikatNudgeTimer = window.setTimeout(dismissKabalikatNudge, 10_000);
    }, 900);
  }
  function showPageLoader(message) {
    pageLoaderMessage.textContent = message;
    pageLoader.setAttribute("aria-label", message);
    pageLoader.setAttribute("aria-hidden", "false");
    pageLoader.classList.remove("is-hidden");
  }
  function hidePageLoader() {
    pageLoader.classList.add("is-hidden");
    pageLoader.setAttribute("aria-hidden", "true");
    pageLoaderMessage.textContent = "Loading One Cainta...";
    pageLoader.setAttribute("aria-label", "Loading One Cainta");
  }
  function showSignedOutScreen(message = "") {
    if (signedOutCountdownTimer !== null) window.clearInterval(signedOutCountdownTimer);
    signedOutScreenActive = true;
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("auth-shell").classList.add("hidden");
    updateKabalikatWidgetVisibility();
    hidePageLoader();
    signedOutMessage.textContent = message;
    signedOutMessage.classList.toggle("hidden", !message);
    signedOutScreen.classList.remove("hidden");
    let remainingSeconds = 5;
    signedOutCountdown.textContent = String(remainingSeconds);
    signedOutCountdownTimer = window.setInterval(() => {
      remainingSeconds -= 1;
      signedOutCountdown.textContent = String(remainingSeconds);
      if (remainingSeconds > 0) return;
      window.clearInterval(signedOutCountdownTimer);
      signedOutCountdownTimer = null;
      renderAuth("You have been signed out.");
    }, 1000);
  }
  signedOutScreen.addEventListener("click", event => {
    if (!event.target.closest("#signed-out-sign-in")) return;
    event.preventDefault();
    renderAuth("You have been signed out.");
  });
  const canManageWorkspace = () => currentProfile?.role === "admin";
  const canManageAssignedPrograms = () => currentProfile?.role === "staff";
  const isResident = () => currentProfile?.role === "user";
  const isGuest = () => currentProfile?.role === "guest";
  const residentHousehold = () => data.residentHouseholds.find(item => item.id === currentProfile?.id) || null;
  const residentCheckin = () => data.residentCheckins.find(item => item.id === currentProfile?.id) || null;
  const canEditRecord = (collection, record) => canManageWorkspace() ||
    (canManageAssignedPrograms() &&
      ((collection === "programs" && record?.instructorId === currentProfile.id) ||
       (collection === "staffActivities" && record?.instructorId === currentProfile.id))) ||
    (currentProfile?.role === "user" && collection === "trainingFeedback" && record?.userId === currentProfile.id);
  const canSyncWorkspaceChanges = (upserts, deletes, remoteData) => canManageWorkspace() ||
    (canManageAssignedPrograms() && deletes.length === 0 && upserts.every(item =>
      item.collection === "programs"
        ? remoteData.programs.some(program => program.id === item.record_id && program.instructorId === currentProfile.id) &&
          item.payload?.instructorId === currentProfile.id
        : item.collection === "staffActivities" &&
          remoteData.programs.some(program => program.id === item.payload?.programId && program.instructorId === currentProfile.id) &&
          item.payload?.instructorId === currentProfile.id
    )) ||
    (currentProfile?.role === "user" && deletes.length === 0 && upserts.every(item => {
      if (item.collection === "participants") {
        return item.payload?.userId === currentProfile.id &&
          item.payload?.email?.toLowerCase() === currentProfile.email?.toLowerCase() &&
          (!remoteData.participants.some(person => person.id === item.record_id) ||
            remoteData.participants.some(person => person.id === item.record_id && person.userId === currentProfile.id));
      }
      if (item.collection === "trainingFeedback") {
        return item.payload?.userId === currentProfile.id &&
          remoteData.participants.some(person =>
            person.id === item.payload?.participantId &&
            person.userId === currentProfile.id &&
            person.programId === item.payload?.programId &&
            person.status === "Confirmed"
          ) &&
          remoteData.staffActivities.some(activity =>
            activity.operationType === "Attendance check-in" &&
            activity.status === "Present" &&
            activity.programId === item.payload?.programId &&
            activity.participantId === item.payload?.participantId
          ) &&
          remoteData.programs.some(program =>
            program.id === item.payload?.programId &&
            program.status === "Completed" &&
            program.instructorId === item.payload?.instructorId
          ) &&
          (!remoteData.trainingFeedback.some(feedback => feedback.id === item.record_id) ||
            remoteData.trainingFeedback.some(feedback => feedback.id === item.record_id && feedback.userId === currentProfile.id));
      }
      return ["residentHouseholds", "residentCheckins"].includes(item.collection) &&
        item.record_id === currentProfile.id &&
        item.payload?.id === currentProfile.id &&
        item.payload?.userId === currentProfile.id &&
        (!remoteData[item.collection].some(record => record.id === item.record_id) ||
          remoteData[item.collection].some(record => record.id === item.record_id && record.userId === currentProfile.id));
    }));
  const canKeepConflictEdit = conflict => canManageWorkspace() ||
    (canManageAssignedPrograms() && conflict.collection === "programs" &&
      conflict.local?.instructorId === currentProfile.id &&
      conflict.remote?.instructorId === currentProfile.id) ||
    (canManageAssignedPrograms() && conflict.collection === "staffActivities" &&
      conflict.local?.instructorId === currentProfile.id &&
      conflict.remote?.instructorId === currentProfile.id) ||
    (currentProfile?.role === "user" && canEditUserEnrollment({
      collection: conflict.collection,
      before: conflict.remote,
      local: conflict.local
    })) ||
    canEditUserTrainingFeedback({
      collection: conflict.collection,
      before: conflict.remote,
      local: conflict.local
    }) ||
    (currentProfile?.role === "user" &&
      ["residentHouseholds", "residentCheckins"].includes(conflict.collection) &&
      conflict.recordId === currentProfile.id &&
      conflict.local?.id === currentProfile.id &&
      conflict.local?.userId === currentProfile.id &&
      (!conflict.remote || conflict.remote.userId === currentProfile.id));
  const canViewWorkspaceConflict = conflict => canManageWorkspace() ||
    (canManageAssignedPrograms() && conflict.collection === "programs" &&
      conflict.local?.instructorId === currentProfile.id &&
      conflict.remote?.instructorId === currentProfile.id) ||
    (canManageAssignedPrograms() && conflict.collection === "staffActivities" &&
      conflict.local?.instructorId === currentProfile.id &&
      conflict.remote?.instructorId === currentProfile.id) ||
    (currentProfile?.role === "user" && conflict.collection === "participants" &&
      conflict.local?.userId === currentProfile.id &&
      conflict.local?.email?.toLowerCase() === currentProfile.email?.toLowerCase() &&
      (!conflict.remote || (conflict.remote.userId === currentProfile.id &&
        conflict.remote.email?.toLowerCase() === currentProfile.email?.toLowerCase()))) ||
    canEditUserTrainingFeedback({
      collection: conflict.collection,
      before: conflict.remote,
      local: conflict.local
    }) ||
    (currentProfile?.role === "user" &&
      ["residentHouseholds", "residentCheckins"].includes(conflict.collection) &&
      conflict.recordId === currentProfile.id &&
      conflict.local?.id === currentProfile.id &&
      conflict.local?.userId === currentProfile.id &&
      (!conflict.remote || conflict.remote.userId === currentProfile.id));
  const canApplyPendingChange = change => canManageWorkspace() ||
    (canManageAssignedPrograms() && change.collection === "programs" &&
      change.local?.instructorId === currentProfile.id) ||
    (canManageAssignedPrograms() && change.collection === "staffActivities" &&
      change.local?.instructorId === currentProfile.id) ||
    (currentProfile?.role === "user" && change.collection === "participants" &&
      change.local?.userId === currentProfile.id &&
      change.local?.email?.toLowerCase() === currentProfile.email?.toLowerCase()) ||
    (currentProfile?.role === "user" && change.collection === "trainingFeedback" &&
      change.local?.userId === currentProfile.id) ||
    (currentProfile?.role === "user" &&
      ["residentHouseholds", "residentCheckins"].includes(change.collection) &&
      change.recordId === currentProfile.id &&
      change.local?.id === currentProfile.id &&
      change.local?.userId === currentProfile.id);
  const canEditUserEnrollment = change => currentProfile?.role === "user" &&
    change.collection === "participants" &&
    change.local?.userId === currentProfile.id &&
    change.local?.email?.toLowerCase() === currentProfile.email?.toLowerCase() &&
    (change.before === null
      ? change.local.status === "Pending"
      : change.before.userId === currentProfile.id &&
        change.local.status === "Cancelled" &&
        Object.keys({ ...change.before, ...change.local })
          .filter(key => key !== "status")
          .every(key => stableSerialize(change.before[key] ?? null) === stableSerialize(change.local[key] ?? null)));
  const canEditUserTrainingFeedback = change => currentProfile?.role === "user" &&
    change.collection === "trainingFeedback" &&
    change.local?.userId === currentProfile.id &&
    (change.before === null ||
      (change.before?.userId === currentProfile.id &&
        change.before?.programId === change.local?.programId &&
        change.before?.participantId === change.local?.participantId &&
        change.before?.instructorId === change.local?.instructorId));
  const canEditOwnResidentRecord = change => currentProfile?.role === "user" &&
    ["residentHouseholds", "residentCheckins"].includes(change.collection) &&
    change.recordId === currentProfile.id &&
    change.local?.id === currentProfile.id &&
    change.local?.userId === currentProfile.id &&
    (!change.before || change.before.userId === currentProfile.id);
  const roleLabel = role => ({ pending: "Pending Verification", user: "Resident", guest: "Guest / Non-Resident", staff: "Staff / Instructor", admin: "Admin" })[role] || "Pending Verification";
  const normalizeProfile = profile => profile?.role === "super_admin" ? { ...profile, role: "admin" } : profile;
  function allowedPagesForRole(role) {
    if (role === "user") return ["dashboard", ...userPortalPages, "notifications"];
    if (role === "guest") return ["dashboard", ...guestPortalPages, "notifications"];
    if (role === "staff") return ["dashboard", "programs", "scenarios", "participants", "evaluations", "reports", "notifications"];
    if (role === "admin") return Object.keys(pageTitles).filter(page =>
      !userPortalPages.includes(page) && !guestPortalPages.includes(page)
    );
    return [];
  }
  function pageFromLocation(role) {
    const requestedPage = window.location.hash.slice(1);
    return allowedPagesForRole(role).includes(requestedPage) ? requestedPage : "dashboard";
  }
  function applyWorkspaceRole(profile) {
    const isCommunityUser = profile.role === "user";
    const isGuestParticipant = profile.role === "guest";
    const workspaceLabels = {
      user: "RESIDENT PORTAL",
      guest: "GUEST PARTICIPANT PORTAL",
      staff: "INSTRUCTOR WORKSPACE",
      admin: "ADMIN WORKSPACE",
    };
    const workspaceDescriptions = {
      user: "Resident preparedness",
      guest: "Guest participant access",
      staff: "Assigned training programs",
      admin: "Preparedness operations",
    };
    const allowedPages = allowedPagesForRole(profile.role);
    const appShell = document.getElementById("app-shell");
    appShell.classList.toggle("user-portal", isCommunityUser);
    appShell.classList.toggle("guest-portal", isGuestParticipant);
    appShell.dataset.workspaceRole = profile.role;
    document.getElementById("workspace-label").textContent = workspaceLabels[profile.role];
    document.querySelector(".brand small").textContent = workspaceDescriptions[profile.role];
    const mainNav = document.querySelector(".main-nav");
    document.querySelector("[data-admin-nav-separator]").classList.toggle("hidden", profile.role !== "admin");
    const residentNavigation = [
      ["my-household", "⌂", "Household Preparedness"],
      ["my-certificates", "✓", "My Certificates"]
    ];
    residentNavigation.forEach(([page, icon, label]) => {
      if (mainNav.querySelector(`[data-page="${page}"]`)) return;
      const button = document.createElement("button");
      button.className = "nav-link hidden";
      button.dataset.page = page;
      button.dataset.userPortalPage = "";
      button.innerHTML = `<span class="nav-icon">${icon}</span><span class="nav-label">${label}</span>`;
      mainNav.append(button);
    });
    const guestNavigation = [
      ["guest-programs", "▤", "Programs & Applications"],
      ["guest-learning", "▣", "Learning Materials"],
      ["guest-simulations", "◈", "Simulation Drills"],
      ["guest-participation", "◷", "My Participation"],
      ["guest-certificates", "▧", "Certificates"],
      ["guest-feedback", "☆", "Feedback"]
    ];
    guestNavigation.forEach(([page, icon, label]) => {
      if (mainNav.querySelector(`[data-page="${page}"]`)) return;
      const button = document.createElement("button");
      button.className = "nav-link hidden";
      button.dataset.page = page;
      button.dataset.guestPortalPage = "";
      button.innerHTML = `<span class="nav-icon">${icon}</span><span class="nav-label">${label}</span>`;
      mainNav.append(button);
    });
    mainNav.setAttribute("aria-label", `${roleLabel(profile.role)} workspace navigation`);
    const userNavLabels = {
      dashboard: "My Dashboard",
      "my-household": "Household & Safety",
      "my-certificates": "My Certificates"
    };
    const staffNavLabels = {
      dashboard: "Field Operations",
      programs: "Assigned Training & Resources",
      scenarios: "Simulation Control",
      participants: "Resident Roster & Attendance",
      evaluations: "Instructor Reviews",
      reports: "Field Reports & AAR"
    };
    const guestNavLabels = {
      dashboard: "Guest Dashboard",
      "guest-programs": "Programs & Applications",
      "guest-learning": "Learning Materials",
      "guest-simulations": "Simulation Drills",
      "guest-participation": "My Participation",
      "guest-certificates": "Guest Certificates",
      "guest-feedback": "Feedback & Evaluation"
    };
    document.querySelectorAll(".nav-link").forEach(button => {
      const page = button.dataset.page;
      button.classList.toggle("hidden", !allowedPages.includes(page) || (page === "users" && workspaceOffline));
      button.querySelector(".nav-label").textContent = isCommunityUser
        ? (userNavLabels[page] || pageTitles[page])
        : isGuestParticipant
          ? (guestNavLabels[page] || pageTitles[page])
          : profile.role === "staff" ? (staffNavLabels[page] || pageTitles[page]) : pageTitles[page];
    });
    if (profile.role !== "admin") {
      pendingRegistrationCount = 0;
      renderPendingRegistrationBadges();
    }
    document.getElementById("user-identity").innerHTML = `<strong>${escapeHTML(profile.full_name || profile.email)}</strong><small>${roleLabel(profile.role)}</small>`;
    document.getElementById("user-avatar").textContent = workspaceInitials(profile);
    document.getElementById("user-avatar").setAttribute("aria-label", `Account menu for ${profile.full_name || profile.email}`);
  }
  function workspaceInitials(profile) {
    return (profile.full_name || profile.email || "A").split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();
  }
  function setProfileFeedback(elementId, message, success = false) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.classList.toggle("is-success", success);
    element.classList.toggle("is-error", Boolean(message) && !success);
  }
  function openProfileSettings() {
    if (!currentProfile) return;
    hidePasswordInputs(profileSettingsDialog);
    document.getElementById("profile-full-name").value = currentProfile.full_name || "";
    document.getElementById("profile-phone").value = currentProfile.phone || "";
    document.getElementById("profile-email").value = currentProfile.email || "";
    document.getElementById("profile-settings-avatar").textContent = workspaceInitials(currentProfile);
    document.getElementById("profile-settings-role").textContent = roleLabel(currentProfile.role);
    ["profile-details-feedback", "profile-email-feedback", "profile-password-feedback"].forEach(id => setProfileFeedback(id, ""));
    document.getElementById("profile-offline-notice").classList.toggle("hidden",
      !(workspaceOffline || offlineWorkspaceOnly || !navigator.onLine));
    document.getElementById("profile-menu").classList.add("hidden");
    document.getElementById("user-avatar").setAttribute("aria-expanded", "false");
    document.getElementById("profile-settings-dialog").showModal();
  }

  function todayDate() { return new Date().toISOString().slice(0, 10); }
  function futureDate(offset) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date.toISOString().slice(0, 10);
  }
  function uid(prefix) {
    return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function emptyData() { return Object.fromEntries(Object.keys(demoData).map(key => [key, []])); }
  function stableSerialize(value) {
    if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;
    if (value && typeof value === "object") {
      return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableSerialize(value[key])}`).join(",")}}`;
    }
    return JSON.stringify(value);
  }
  function recordsEqual(left, right) { return stableSerialize(left) === stableSerialize(right); }
  function isConnectivityError(error) {
    return !navigator.onLine || error?.status === 0 ||
      /failed to fetch|network error|network request failed|load failed|internet connection/i.test(error?.message || "");
  }
  function createWorkspaceSnapshot(snapshotData = data) {
    return {
      userId: currentProfile.id,
      profile: clone(currentProfile),
      data: clone(snapshotData),
      updatedAt: new Date().toISOString()
    };
  }
  async function saveWorkspaceSnapshot() {
    if (!currentProfile || !window.OneCaintaOffline) return;
    await window.OneCaintaOffline.saveSnapshot(createWorkspaceSnapshot());
  }
  function setRecordInData(target, collection, recordId, value) {
    const existingIndex = target[collection].findIndex(record => record.id === recordId);
    if (existingIndex >= 0) target[collection].splice(existingIndex, 1);
    if (value) target[collection].push(clone(value));
  }
  async function applyPendingWorkspaceChanges() {
    if (!currentProfile || !window.OneCaintaOffline) return;
    const [changes, conflicts] = await Promise.all([
      window.OneCaintaOffline.getChanges(currentProfile.id),
      window.OneCaintaOffline.getConflicts(currentProfile.id)
    ]);
    for (const change of changes) {
      if (canApplyPendingChange(change) && Object.hasOwn(data, change.collection)) {
        setRecordInData(data, change.collection, change.recordId, change.local);
      }
    }
    for (const conflict of conflicts) {
      if (canViewWorkspaceConflict(conflict) && Object.hasOwn(data, conflict.collection)) {
        setRecordInData(data, conflict.collection, conflict.recordId, conflict.local);
      }
    }
    workspaceConflicts = conflicts.filter(canViewWorkspaceConflict);
  }
  async function updateWorkspaceSyncStatus() {
    const button = document.getElementById("sync-status-button");
    if (!button) return;
    button.hidden = !currentProfile;
    if (!currentProfile || !window.OneCaintaOffline) return;
    try {
      const [changes, conflicts] = await Promise.all([
        window.OneCaintaOffline.getChanges(currentProfile.id),
        window.OneCaintaOffline.getConflicts(currentProfile.id)
      ]);
      workspaceConflicts = conflicts.filter(canViewWorkspaceConflict);
      button.classList.toggle("is-offline", workspaceOffline || !navigator.onLine);
      button.classList.toggle("has-pending", changes.length > 0);
      button.classList.toggle("has-conflicts", workspaceConflicts.length > 0);
      const note = document.querySelector(".local-note");
      if (note) {
        note.querySelector("strong").textContent = workspaceOffline || !navigator.onLine ? "Offline workspace" : "Secure workspace";
        note.querySelector("small").textContent = workspaceOffline || !navigator.onLine
          ? "Saved changes stay on this device"
          : "Supabase cloud database";
      }
      if (workspaceSyncInFlight) {
        button.textContent = "Syncing...";
        button.title = "Syncing saved workspace changes";
      } else if (workspaceConflicts.length) {
        button.textContent = `Review conflicts (${workspaceConflicts.length})`;
        button.title = "Choose which copy to keep for each conflicting record";
      } else if (offlineWorkspaceOnly && navigator.onLine) {
        button.textContent = changes.length ? `Sign in to sync (${changes.length})` : "Sign in to refresh";
        button.title = "Sign in again while online to refresh your saved session and synchronize this device";
      } else if (changes.length) {
        button.textContent = `${changes.length} change${changes.length === 1 ? "" : "s"} waiting`;
        button.title = workspaceOffline || !navigator.onLine
          ? "Changes are saved on this device and will sync when the internet returns"
          : "Workspace changes are waiting to sync";
      } else if (workspaceOffline || !navigator.onLine) {
        button.textContent = "Offline";
        button.title = "Using workspace data saved on this device";
      } else {
        button.textContent = "Synced";
        button.title = "Workspace data is synchronized";
      }
    } catch (error) {
      console.error("Unable to check offline workspace status:", error);
      button.textContent = "Local storage unavailable";
      button.title = error.message;
    }
  }
  function conflictRecordLabel(conflict) {
    const record = conflict.local || conflict.remote || conflict.base;
    return record?.title || record?.name || `${schemas[conflict.collection]?.title || conflict.collection} ${conflict.recordId}`;
  }
  function conflictFieldsHTML(conflict, value, label) {
    if (!value) return `<p class="offline-conflict-deleted">${escapeHTML(label)}: record deleted</p>`;
    const fields = schemas[conflict.collection]?.fields || [];
    const changedFields = fields.filter(field =>
      stableSerialize(conflict.local?.[field.key] ?? null) !== stableSerialize(conflict.remote?.[field.key] ?? null)
    );
    const descriptions = changedFields.map(field => {
      const fieldValue = value[field.key];
      const text = fieldValue === undefined || fieldValue === "" ? "—" : String(fieldValue);
      return `<div class="offline-conflict-field"><strong>${escapeHTML(field.label)}</strong><span>${escapeHTML(text)}</span></div>`;
    }).join("");
    return `<p class="offline-conflict-copy-label">${escapeHTML(label)}</p><div class="offline-conflict-fields">${descriptions || "<span>No field differences</span>"}</div>`;
  }
  function renderWorkspaceConflicts() {
    const list = document.getElementById("offline-conflicts-list");
    list.innerHTML = workspaceConflicts.map(conflict => `
      <article class="offline-conflict-card">
        <h3>${escapeHTML(conflictRecordLabel(conflict))}</h3>
        <div class="offline-conflict-columns">
          <section>${conflictFieldsHTML(conflict, conflict.local, "This device")}</section>
          <section>${conflictFieldsHTML(conflict, conflict.remote, "Online copy")}</section>
        </div>
        <div class="offline-conflict-actions">
          <button class="button button-secondary" type="button" data-conflict-choice="remote" data-conflict-key="${escapeHTML(conflict.key)}">Use online copy</button>
          <button class="button button-primary" type="button" data-conflict-choice="local" data-conflict-key="${escapeHTML(conflict.key)}"${canKeepConflictEdit(conflict) ? "" : ' disabled title="Your role cannot keep this offline edit"'}>Keep this device's edit</button>
        </div>
      </article>`).join("");
    if (!workspaceConflicts.length) {
      document.getElementById("offline-conflicts-dialog").close();
    }
  }
  async function resolveWorkspaceConflict(key, choice) {
    const conflict = workspaceConflicts.find(item => item.key === key);
    if (!conflict || !currentProfile) return;
    if (choice === "local" && !canKeepConflictEdit(conflict)) {
      showToast("Your role cannot keep this offline edit.", true);
      return;
    }
    if (choice === "local") {
      await window.OneCaintaOffline.saveChange({
        userId: conflict.userId,
        key: conflict.key,
        collection: conflict.collection,
        recordId: conflict.recordId,
        base: clone(conflict.remote),
        local: clone(conflict.local),
        updatedAt: new Date().toISOString()
      });
    } else {
      setRecordInData(data, conflict.collection, conflict.recordId, conflict.remote);
      await window.OneCaintaOffline.deleteChange(conflict.userId, conflict.key);
    }
    await window.OneCaintaOffline.deleteConflict(conflict.userId, conflict.key);
    workspaceConflicts = await window.OneCaintaOffline.getConflicts(currentProfile.id);
    await saveWorkspaceSnapshot();
    render();
    renderWorkspaceConflicts();
    await updateWorkspaceSyncStatus();
    if (navigator.onLine && !workspaceOffline) await syncWorkspaceChanges();
  }
  function workspaceRecordsFromRows(rows) {
    const result = emptyData();
    rows.forEach(row => {
      if (Object.hasOwn(result, row.collection) && row.payload?.id === row.record_id) {
        result[row.collection].push(row.payload);
      }
    });
    return result;
  }
  function workspaceDataForRole(profile, workspaceData) {
    if (profile.role === "staff") {
      const assignedPrograms = workspaceData.programs.filter(program => program.instructorId === profile.id);
      const assignedProgramIds = new Set(assignedPrograms.map(program => program.id));
      const assignedProgramById = new Map(assignedPrograms.map(program => [program.id, program]));
      const assignedParticipants = workspaceData.participants.filter(person => {
        const program = assignedProgramById.get(person.programId);
        return program && (!program.zone || person.zone === program.zone);
      });
      const assignedParticipantIds = new Set(assignedParticipants.map(person => person.id));
      const assignedScenarioIds = new Set(assignedPrograms.map(program => program.scenarioId).filter(Boolean));
      const assignedGuestUserIds = new Set(workspaceData.guestApplications
        .filter(application => application.status === "approved" && assignedProgramIds.has(application.programId))
        .map(application => application.userId));
      return {
        ...emptyData(),
        programs: assignedPrograms,
        scenarios: workspaceData.scenarios.filter(scenario => assignedScenarioIds.has(scenario.id)),
        participants: assignedParticipants,
        evaluations: workspaceData.evaluations.filter(evaluation => assignedParticipantIds.has(evaluation.participantId)),
        aiAssessments: workspaceData.aiAssessments.filter(assessment => assignedParticipantIds.has(assessment.participant_id)),
        evaluationSettings: workspaceData.evaluationSettings,
        trainingFeedback: workspaceData.trainingFeedback.filter(feedback =>
          assignedProgramIds.has(feedback.programId) && assignedParticipantIds.has(feedback.participantId)
        ),
        guestApplications: workspaceData.guestApplications.filter(application => assignedProgramIds.has(application.programId)),
        guestLearningProgress: workspaceData.guestLearningProgress.filter(progress => assignedGuestUserIds.has(progress.userId)),
        guestDrillResults: workspaceData.guestDrillResults.filter(result => assignedProgramIds.has(result.programId)),
        guestFeedback: workspaceData.guestFeedback.filter(feedback => assignedProgramIds.has(feedback.programId)),
        guestCertificates: workspaceData.guestCertificates.filter(certificate => assignedProgramIds.has(certificate.programId)),
        materials: workspaceData.materials.filter(material => material.published),
        staffActivities: workspaceData.staffActivities.filter(activity => activity.instructorId === profile.id)
      };
    }
    if (profile.role === "guest") {
      const applications = workspaceData.guestApplications.filter(application => application.userId === profile.id);
      const approvedProgramIds = new Set(applications
        .filter(application => application.status === "approved")
        .map(application => application.programId));
      const ownParticipants = workspaceData.participants.filter(person => person.userId === profile.id);
      const ownParticipantIds = new Set(ownParticipants.map(person => person.id));
      const eligiblePrograms = workspaceData.programs.filter(program =>
        program.guestAccess === true &&
        ((program.status === "Scheduled" && program.date >= todayDate()) ||
          applications.some(application => application.programId === program.id))
      );
      const eligibleProgramIds = new Set(eligiblePrograms.map(program => program.id));
      const scenarioIds = new Set([...approvedProgramIds]
        .map(programId => workspaceData.programs.find(program => program.id === programId)?.scenarioId)
        .filter(Boolean));
      return {
        ...emptyData(),
        programs: eligiblePrograms,
        scenarios: workspaceData.scenarios.filter(scenario =>
          scenario.guestAccess === true && scenarioIds.has(scenario.id)
        ),
        participants: ownParticipants,
        materials: workspaceData.materials.filter(material => material.published),
        staffActivities: workspaceData.staffActivities.filter(activity =>
          activity.operationType === "Attendance check-in" &&
          activity.status === "Present" &&
          ownParticipantIds.has(activity.participantId)
        ),
        guestApplications: applications,
        guestLearningProgress: workspaceData.guestLearningProgress.filter(progress => progress.userId === profile.id),
        guestDrillResults: workspaceData.guestDrillResults.filter(result => result.userId === profile.id),
        guestFeedback: workspaceData.guestFeedback.filter(feedback => feedback.userId === profile.id),
        guestCertificates: workspaceData.guestCertificates.filter(certificate => certificate.userId === profile.id)
      };
    }
    if (profile.role !== "user") return workspaceData;
    const ownParticipants = workspaceData.participants.filter(person =>
      person.userId === profile.id
    );
    const ownParticipantIds = new Set(ownParticipants.map(person => person.id));
    return {
      ...emptyData(),
      programs: workspaceData.programs,
      scenarios: workspaceData.scenarios,
      participants: ownParticipants,
      evaluations: workspaceData.evaluations.filter(evaluation => ownParticipantIds.has(evaluation.participantId)),
      aiAssessments: workspaceData.aiAssessments.filter(assessment => assessment.resident_id === profile.id),
      trainingFeedback: workspaceData.trainingFeedback.filter(feedback => feedback.userId === profile.id),
      staffActivities: workspaceData.staffActivities.filter(activity =>
        activity.operationType === "Attendance check-in" &&
        activity.status === "Present" &&
        ownParticipantIds.has(activity.participantId)
      ),
      residentHouseholds: workspaceData.residentHouseholds.filter(household => household.userId === profile.id),
      residentCheckins: workspaceData.residentCheckins.filter(checkin => checkin.userId === profile.id),
      materials: workspaceData.materials.filter(material => material.published)
    };
  }
  async function fetchWorkspaceRecords() {
    const rows = [];
    for (let offset = 0; ; offset += 1000) {
      const { data: records, error } = await supabaseClient.from("workspace_records")
        .select("collection,record_id,payload").order("collection").order("record_id")
        .range(offset, offset + 999);
      if (error) throw error;
      rows.push(...records);
      if (records.length < 1000) break;
    }
    const result = workspaceRecordsFromRows(rows);
    if (currentProfile?.role === "guest") {
      const { data: guestScenarios, error: scenariosError } = await supabaseClient.rpc("guest_available_scenarios");
      if (scenariosError) throw scenariosError;
      result.scenarios = (guestScenarios || []).map(row => ({ ...row.payload, id: row.scenario_id }));
    }
    aiAssessmentsUnavailable = false;
    const { data: assessments, error: assessmentsError } = await supabaseClient.from("ai_assessments")
      .select("id,resident_id,participant_id,scenario_id,hazard,accuracy_score,response_score,response_time_seconds,procedural_score,final_score,readiness_class,knowledge_gaps,feedback,feedback_source,created_at")
      .order("created_at", { ascending: false }).limit(1000);
    if (assessmentsError) {
      if (["42P01", "PGRST205"].includes(assessmentsError.code)) {
        aiAssessmentsUnavailable = true;
        console.warn("KABALIKAT assessment storage is not installed. Apply the KABALIKAT AI migration to enable saved assessments.");
      } else {
        throw assessmentsError;
      }
    } else {
      result.aiAssessments = assessments;
    }
    if (["admin", "staff", "guest"].includes(currentProfile?.role)) {
      const guestQueries = [
        ["guestApplications", "guest_applications", "id,user_id,training_program_id,status,full_name,email,review_note,reviewed_by,reviewed_at,attendance_verified_at,created_at", "created_at"],
        ["guestLearningProgress", "guest_learning_progress", "user_id,lesson_id,completed_at", "completed_at"],
        ["guestDrillResults", "guest_drill_results", "id,user_id,training_program_id,scenario_id,selected_option,response_time_seconds,accuracy_score,response_score,procedural_score,final_score,feedback,created_at", "created_at"],
        ["guestFeedback", "guest_feedback", "id,user_id,training_program_id,category,rating,comment,created_at", "created_at"],
        ["guestCertificates", "guest_certificates", "verification_code,user_id,training_program_id,full_name,classification,issued_at", "issued_at"]
      ];
      for (const [collection, table, columns, orderColumn] of guestQueries) {
        const { data: records, error } = await supabaseClient.from(table)
          .select(columns).order(orderColumn, { ascending: false }).limit(1000);
        if (error) throw error;
        result[collection] = records.map(record => ({
          id: record.id || record.verification_code || `${record.user_id}:${record.lesson_id}`,
          userId: record.user_id,
          programId: record.training_program_id,
          scenarioId: record.scenario_id,
          status: record.status,
          fullName: record.full_name,
          email: record.email,
          lessonId: record.lesson_id,
          selectedOption: record.selected_option,
          responseTimeSeconds: record.response_time_seconds,
          accuracyScore: record.accuracy_score,
          responseScore: record.response_score,
          proceduralScore: record.procedural_score,
          finalScore: record.final_score,
          feedback: record.feedback,
          reviewNote: record.review_note,
          reviewedBy: record.reviewed_by,
          reviewedAt: record.reviewed_at,
          attendanceVerifiedAt: record.attendance_verified_at,
          category: record.category,
          rating: record.rating,
          comment: record.comment,
          verificationCode: record.verification_code,
          classification: record.classification,
          completedAt: record.completed_at,
          issuedAt: record.issued_at,
          createdAt: record.created_at
        }));
      }
    }
    if (currentProfile?.role === "user") {
      const { data: attendedSessions, error } = await supabaseClient.rpc("resident_attended_sessions");
      if (error) throw error;
      result.staffActivities = attendedSessions.map(session => ({
        id: `attendance:${session.participant_id}:${session.program_id}`,
        operationType: "Attendance check-in",
        participantId: session.participant_id,
        programId: session.program_id,
        status: "Present"
      }));
    }
    return result;
  }
  async function refreshWorkspaceNotifications(showError = false) {
    if (!currentProfile || !supabaseClient || !navigator.onLine || workspaceOffline) return;
    const { data: notifications, error } = await supabaseClient.from("workspace_notifications")
      .select("id,title,message,entity_type,entity_id,target_page,created_at,read_at")
      .eq("user_id", currentProfile.id)
      .order("created_at", { ascending: false }).limit(50);
    if (error) {
      console.error("Unable to load workspace notifications:", error);
      if (showError) showToast(`Notifications could not be loaded: ${error.message}`, true);
      return;
    }
    workspaceNotifications = notifications || [];
    renderNotificationView();
  }
  function renderPendingRegistrationBadges() {
    const count = pendingRegistrationCount > 99 ? "99+" : String(pendingRegistrationCount);
    const navBadge = document.getElementById("pending-registration-count");
    if (navBadge) {
      navBadge.textContent = count;
      navBadge.classList.toggle("hidden", pendingRegistrationCount === 0);
      navBadge.setAttribute("aria-label", `${pendingRegistrationCount} pending registrations`);
    }
    const pageBadge = document.getElementById("pending-registration-page-count");
    if (pageBadge) {
      pageBadge.textContent = `${count} pending`;
      pageBadge.classList.toggle("hidden", pendingRegistrationCount === 0);
    }
  }
  async function refreshPendingRegistrationCount() {
    if (!currentProfile || currentProfile.role !== "admin" || !supabaseClient || workspaceOffline || !navigator.onLine) {
      pendingRegistrationCount = 0;
      renderPendingRegistrationBadges();
      return;
    }
    try {
      const { count, error } = await supabaseClient.from("user_profiles")
        .select("id", { count: "exact", head: true }).eq("role", "pending");
      if (error) {
        console.error("Unable to refresh pending registration count:", error);
        return;
      }
      pendingRegistrationCount = count || 0;
      renderPendingRegistrationBadges();
    } catch (error) {
      console.error("Unable to refresh pending registration count:", error);
    }
  }
  function renderNotificationBadge() {
    const unreadCount = workspaceNotifications.filter(item => !item.read_at).length;
    const count = document.getElementById("notification-count");
    const bell = document.getElementById("notification-bell");
    if (!count || !bell) return;
    count.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    count.classList.toggle("hidden", unreadCount === 0);
    bell.setAttribute("aria-label", unreadCount
      ? `Open notifications, ${unreadCount} unread`
      : "Open notifications");
  }
  function notificationPreferencesMarkup() {
    const canEnablePush = ["user", "staff"].includes(currentProfile?.role);
    if (!canEnablePush) {
      return `<p>Phone alerts are unavailable for this role. In-app updates addressed to your account appear below.</p>`;
    } else if (!window.isSecureContext || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      return `<p class="notification-preference-note">Phone push notifications require an installed app on a supported mobile browser over HTTPS.</p>`;
    } else if (Notification.permission === "denied") {
      return `<p class="notification-preference-note">Notifications are blocked in this browser. Allow them in your device or browser settings, then return here.</p>`;
    } else if (pushSubscription) {
      return `<p class="notification-preference-enabled">Phone notifications are enabled on this device.</p><button class="button button-secondary" type="button" data-action="disable-phone-notifications">Turn off on this device</button>`;
    }
    return `<p>Get phone alerts for relevant updates sent to your account.</p><button class="button button-secondary" type="button" data-action="enable-phone-notifications">Enable phone notifications</button>`;
  }
  function renderNotificationsPage() {
    renderNotificationBadge();
    const unreadCount = workspaceNotifications.filter(item => !item.read_at).length;
    const markAllButton = unreadCount
      ? `<button class="button button-secondary" type="button" data-action="mark-all-notifications-read">Mark all as read</button>`
      : "";
    const items = workspaceNotifications.map(item => {
      const createdAt = String(item.created_at || "");
      const notificationId = escapeHTML(item.id);
      return `<article class="notification-card${item.read_at ? "" : " is-unread"}">
        <div class="notification-copy">
          <p class="eyebrow">${item.read_at ? "READ UPDATE" : "NEW UPDATE"}</p>
          <h2>${escapeHTML(item.title)}</h2>
          <p>${escapeHTML(item.message)}</p>
          <small><time datetime="${escapeHTML(createdAt)}">${formatDate(createdAt.slice(0, 10))} · ${escapeHTML(createdAt.slice(11, 16))}</time></small>
        </div>
        <div class="notification-actions">
          <button class="button button-secondary" type="button" data-action="view-notification" data-notification-id="${notificationId}">View information</button>
          <button class="button button-danger" type="button" data-action="delete-notification" data-notification-id="${notificationId}">Delete</button>
        </div>
      </article>`;
    }).join("");
    const emptyState = navigator.onLine && !workspaceOffline
      ? `<div class="empty-state"><strong>No notifications yet</strong>Relevant updates for your role will appear here.</div>`
      : `<div class="empty-state"><strong>Connect to view notifications</strong>Your notification inbox needs an internet connection to load.</div>`;
    content.innerHTML = `${pageHeader("WORKSPACE · UPDATES", pageTitles.notifications, `Only notifications addressed to your ${roleLabel(currentProfile?.role)} account are shown.`, markAllButton)}
      <section class="notification-delivery-settings" aria-label="Notification delivery settings">
        <div><p class="eyebrow">PHONE ALERTS</p><h2>Delivery settings</h2></div>
        <div class="notification-preferences">${notificationPreferencesMarkup()}</div>
      </section>
      <section class="notification-page-list" aria-label="Your notifications">
        <div class="section-heading"><div><h2>Recent updates</h2><p>${workspaceNotifications.length} notification${workspaceNotifications.length === 1 ? "" : "s"}</p></div></div>
        <div class="notification-list">${items || emptyState}</div>
      </section>`;
  }
  function renderNotificationView() {
    renderNotificationBadge();
    if (currentPage === "notifications") renderNotificationsPage();
  }
  async function markWorkspaceNotificationRead(notificationId = "") {
    const unread = workspaceNotifications.filter(item => !item.read_at &&
      (!notificationId || item.id === notificationId));
    if (!unread.length || !currentProfile || !supabaseClient) return;
    if (!navigator.onLine || workspaceOffline) {
      showToast("Updating notification status requires an internet connection.", true);
      return;
    }
    const query = supabaseClient.from("workspace_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", currentProfile.id)
      .is("read_at", null);
    const { error } = notificationId
      ? await query.eq("id", notificationId)
      : await query;
    if (error) {
      console.error("Unable to mark workspace notifications as read:", error);
      showToast(`Notifications could not be updated: ${error.message}`, true);
      return;
    }
    const readAt = new Date().toISOString();
    workspaceNotifications = workspaceNotifications.map(item =>
      unread.some(candidate => candidate.id === item.id) ? { ...item, read_at: readAt } : item
    );
    renderNotificationView();
  }
  async function deleteWorkspaceNotification(notificationId) {
    const notification = workspaceNotifications.find(item => item.id === notificationId);
    if (!notification || !currentProfile || !supabaseClient) return;
    if (!navigator.onLine || workspaceOffline) {
      showToast("Deleting a notification requires an internet connection.", true);
      return;
    }
    if (!window.confirm("Delete this notification? This cannot be undone.")) return;
    const { error } = await supabaseClient.from("workspace_notifications")
      .delete()
      .eq("id", notification.id)
      .eq("user_id", currentProfile.id);
    if (error) {
      console.error("Unable to delete workspace notification:", error);
      showToast(`Notification could not be deleted: ${error.message}`, true);
      return;
    }
    workspaceNotifications = workspaceNotifications.filter(item => item.id !== notification.id);
    renderNotificationView();
    showToast("Notification deleted.");
  }
  function vapidKeyBytes(value) {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
    return Uint8Array.from(atob(padded), character => character.charCodeAt(0));
  }
  async function enablePhoneNotifications() {
    if (!["user", "staff"].includes(currentProfile?.role)) return;
    if (!window.isSecureContext || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      showToast("Phone notifications require HTTPS and a supported installed mobile browser.", true);
      return;
    }
    if (/iPad|iPhone|iPod/i.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches) {
      showToast("On iPhone or iPad, add One Cainta to the Home Screen before enabling notifications.", true);
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        renderNotificationView();
        showToast(permission === "denied"
          ? "Allow notifications in your device settings to receive phone alerts."
          : "Phone notifications were not enabled.");
        return;
      }
      const { data: config, error: configError } = await supabaseClient.functions.invoke("workspace-push", {
        body: { action: "public-key" }
      });
      if (configError) throw configError;
      if (!config?.publicKey) throw new Error(config?.error || "Phone notifications are not configured by the system administrator yet.");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKeyBytes(config.publicKey)
      });
      const serialized = subscription.toJSON();
      const keys = serialized.keys;
      if (!subscription.endpoint || !keys?.p256dh || !keys.auth) {
        await subscription.unsubscribe();
        throw new Error("The browser did not provide a complete secure push subscription.");
      }
      const { error: saveError } = await supabaseClient.from("push_subscriptions").upsert({
        user_id: currentProfile.id,
        endpoint: subscription.endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        updated_at: new Date().toISOString()
      }, { onConflict: "endpoint" });
      if (saveError) {
        await subscription.unsubscribe();
        throw saveError;
      }
      pushSubscription = subscription;
      renderNotificationView();
      showToast("Phone notifications are enabled for this device.");
    } catch (error) {
      console.error("Unable to enable phone notifications:", error);
      renderNotificationView();
      showToast(`Phone notifications could not be enabled: ${error.message}`, true);
    }
  }
  async function disablePhoneNotifications() {
    if (!pushSubscription || !currentProfile || !supabaseClient) return;
    const endpoint = pushSubscription.endpoint;
    try {
      const { error } = await supabaseClient.from("push_subscriptions")
        .delete().eq("user_id", currentProfile.id).eq("endpoint", endpoint);
      if (error) throw error;
      await pushSubscription.unsubscribe();
      pushSubscription = null;
      renderNotificationView();
      showToast("Phone notifications are turned off on this device.");
    } catch (error) {
      console.error("Unable to disable phone notifications:", error);
      showToast(`Phone notifications could not be disabled: ${error.message}`, true);
    }
  }
  async function restorePushSubscription() {
    if (!["user", "staff"].includes(currentProfile?.role) ||
        !("serviceWorker" in navigator) || !("PushManager" in window)) return;
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        pushSubscription = null;
        renderNotificationView();
        return;
      }
      const { data: saved, error } = await supabaseClient.from("push_subscriptions")
        .select("endpoint").eq("user_id", currentProfile.id).eq("endpoint", subscription.endpoint).maybeSingle();
      if (error) throw error;
      pushSubscription = saved ? subscription : null;
      renderNotificationView();
    } catch (error) {
      console.error("Unable to restore this device's push subscription:", error);
    }
  }
  async function openWorkspaceNotification(notificationId) {
    const notification = workspaceNotifications.find(item => item.id === notificationId);
    if (!notification || !currentProfile) return;
    await markWorkspaceNotificationRead(notificationId);
    if (allowedPagesForRole(currentProfile?.role).includes(notification.target_page)) {
      currentPage = notification.target_page;
      render();
    } else {
      showToast("The information for this notification is not available in your workspace.", true);
    }
  }
  async function syncWorkspaceChanges(propagateErrors = false) {
    if (workspaceSyncInFlight || !currentSession || !currentProfile || !supabaseClient || !navigator.onLine) return;
    workspaceSyncInFlight = true;
    await updateWorkspaceSyncStatus();
    try {
      const { data: fetchedProfile, error: profileError } = await supabaseClient.from("user_profiles")
        .select("id,email,full_name,phone,role,created_at").eq("id", currentSession.user.id).single();
      if (profileError?.code === "PGRST116") {
        await forceSignOut("Your One Cainta profile is no longer available.");
        return;
      }
      if (profileError?.status === 401) {
        offlineWorkspaceOnly = true;
        workspaceOffline = true;
        showToast("Your saved sign-in expired. Sign in again to sync offline changes.", true);
        return;
      }
      if (profileError) throw profileError;
      const profile = normalizeProfile(fetchedProfile);
      if (!["user", "staff", "admin", "guest"].includes(profile.role)) {
        await forceSignOut("Your One Cainta access was removed.");
        return;
      }
      currentProfile = profile;
      applyWorkspaceRole(profile);
      let remoteData = await fetchWorkspaceRecords();
      const changes = await window.OneCaintaOffline.getChanges(profile.id);
      const conflicts = await window.OneCaintaOffline.getConflicts(profile.id);
      const existingConflictKeys = new Set(conflicts.map(conflict => conflict.key));
      const upserts = [];
      const deletes = [];
      const newProgramIds = [];
      const readyToClear = [];

      for (const change of changes) {
        if (existingConflictKeys.has(change.key)) continue;
        const remote = remoteData[change.collection].find(record => record.id === change.recordId) || null;
        if (recordsEqual(remote, change.local)) {
          readyToClear.push(change);
        } else if (recordsEqual(remote, change.base)) {
          if (change.local) {
            upserts.push({ collection: change.collection, record_id: change.recordId, payload: change.local });
            if (change.collection === "programs" && !remote) newProgramIds.push(change.recordId);
          }
          else deletes.push({ collection: change.collection, record_id: change.recordId });
          readyToClear.push(change);
        } else {
          await window.OneCaintaOffline.saveConflict({ ...change, remote, detectedAt: new Date().toISOString() });
          await window.OneCaintaOffline.deleteChange(profile.id, change.key);
        }
      }

      if ((upserts.length || deletes.length) && !canSyncWorkspaceChanges(upserts, deletes, remoteData)) {
        throw new Error("Your role cannot sync one or more of these offline changes. Your saved changes are still on this device.");
      }
      const activityUpserts = upserts.filter(item => item.collection === "staffActivities")
        .map(({ record_id, payload }) => ({ record_id, payload }));
      const activityDeletes = deletes.filter(item => item.collection === "staffActivities")
        .map(({ record_id }) => ({ record_id }));
      const feedbackUpserts = upserts.filter(item => item.collection === "trainingFeedback")
        .map(({ record_id, payload }) => ({ record_id, payload }));
      const feedbackDeletes = deletes.filter(item => item.collection === "trainingFeedback")
        .map(({ record_id }) => ({ record_id }));
      const residentUpserts = upserts.filter(item => ["residentHouseholds", "residentCheckins"].includes(item.collection))
        .map(({ collection, record_id, payload }) => ({ collection, record_id, payload }));
      const residentDeletes = deletes.filter(item => ["residentHouseholds", "residentCheckins"].includes(item.collection))
        .map(({ collection, record_id }) => ({ collection, record_id }));
      const workspaceUpserts = upserts.filter(item => !["staffActivities", "trainingFeedback", "residentHouseholds", "residentCheckins"].includes(item.collection));
      const workspaceDeletes = deletes.filter(item => !["staffActivities", "trainingFeedback", "residentHouseholds", "residentCheckins"].includes(item.collection));
      if (workspaceUpserts.length || workspaceDeletes.length) {
        const { error } = await supabaseClient.rpc("sync_workspace_records", {
          p_upserts: workspaceUpserts,
          p_deletes: workspaceDeletes
        });
        if (error) throw error;
      }
      if (activityUpserts.length || activityDeletes.length) {
        const { error } = await supabaseClient.rpc("sync_staff_operations", {
          p_upserts: activityUpserts,
          p_deletes: activityDeletes
        });
        if (error) throw error;
        remoteData = await fetchWorkspaceRecords();
      }
      if (feedbackUpserts.length || feedbackDeletes.length) {
        const { error } = await supabaseClient.rpc("sync_training_feedback", {
          p_upserts: feedbackUpserts,
          p_deletes: feedbackDeletes
        });
        if (error) throw error;
        remoteData = await fetchWorkspaceRecords();
      }
      if (residentUpserts.length || residentDeletes.length) {
        const { error } = await supabaseClient.rpc("sync_resident_workspace", {
          p_upserts: residentUpserts,
          p_deletes: residentDeletes
        });
        if (error) throw error;
        remoteData = await fetchWorkspaceRecords();
      }
      if (currentProfile.role === "admin" && newProgramIds.length) {
        for (const programId of newProgramIds) {
          const { error } = await supabaseClient.functions.invoke("notify-new-training", { body: { programId } });
          if (error) {
            console.error(`Unable to send email alerts for new training ${programId}:`, error);
            showToast(`Training was published with in-app alerts, but email delivery failed: ${error.message}. Check Gmail setup and retry email alerts from the Admin dashboard.`, true);
          }
        }
      }
      if (currentProfile.role === "admin") {
        const notificationEvents = workspaceUpserts.filter(item =>
          ["programs", "scenarios"].includes(item.collection)
        );
        for (const item of notificationEvents) {
          const entityType = item.collection === "programs" ? "program" : "scenario";
          const { error } = await supabaseClient.functions.invoke("workspace-push", {
            body: { action: "dispatch", entityType, entityId: item.record_id }
          });
          if (error) {
            console.error(`Unable to send phone notifications for ${entityType} ${item.record_id}:`, error);
            showToast(`The ${entityType} was saved and in-app notices were created, but phone alerts could not be sent: ${error.message}`, true);
          }
        }
      }
      for (const change of readyToClear) {
        await window.OneCaintaOffline.deleteChange(profile.id, change.key);
      }
      for (const record of upserts) {
        setRecordInData(remoteData, record.collection, record.record_id, record.payload);
      }
      for (const record of deletes) {
        setRecordInData(remoteData, record.collection, record.record_id, null);
      }
      data = remoteData;
      workspaceOffline = false;
      await applyPendingWorkspaceChanges();
      await saveWorkspaceSnapshot();
      render();
      if (workspaceConflicts.length) {
        showToast(`${workspaceConflicts.length} offline change${workspaceConflicts.length === 1 ? "" : "s"} need review.`);
      }
    } catch (error) {
      if (isConnectivityError(error)) {
        workspaceOffline = true;
      } else {
        console.error("Unable to synchronize offline workspace changes:", error);
        showToast(`Sync needs attention: ${error.message}`, true);
        if (propagateErrors) throw error;
      }
    } finally {
      workspaceSyncInFlight = false;
      await updateWorkspaceSyncStatus();
    }
  }
  async function saveData(previousData) {
    if (!canManageWorkspace() && !canManageAssignedPrograms() && currentProfile?.role !== "user") {
      throw new Error("This account cannot change workspace records.");
    }
    if (!currentSession || !currentProfile || !window.OneCaintaOffline) throw new Error("The secure workspace is not connected.");
    if (!workspaceOffline && navigator.onLine && supabaseClient) {
      const queuedChanges = await window.OneCaintaOffline.getChanges(currentProfile.id);
      if (queuedChanges.length) await syncWorkspaceChanges();
    }
    const changes = [];
    for (const collection of Object.keys(demoData)) {
      const before = previousData[collection];
      const after = data[collection];
      const beforeById = new Map(before.map(item => [item.id, item]));
      const afterById = new Map(after.map(item => [item.id, item]));
      const changedIds = new Set([
        ...beforeById.keys(),
        ...afterById.keys()
      ]);
      for (const recordId of changedIds) {
        const previous = beforeById.get(recordId) || null;
        const local = afterById.get(recordId) || null;
        if (!recordsEqual(previous, local)) changes.push({ collection, recordId, before: previous, local });
      }
    }
    if (!changes.length) return;
    if (!canManageWorkspace() && !changes.every(change =>
      (canManageAssignedPrograms() &&
        change.collection === "programs" &&
        change.before?.instructorId === currentProfile.id &&
        change.local?.instructorId === currentProfile.id) ||
      (canManageAssignedPrograms() &&
        change.collection === "staffActivities" &&
        change.local?.instructorId === currentProfile.id &&
        data.programs.some(program => program.id === change.local?.programId)) ||
      canEditUserEnrollment(change) ||
      canEditUserTrainingFeedback(change)
      || canEditOwnResidentRecord(change)
    )) throw new Error("This account can change only its own resident profile, safety status, training feedback, enrollment, or assigned field records.");
    const userId = currentProfile.id;
    const previousPending = new Map();
    const queuedChanges = [];
    const deleteKeys = [];
    for (const change of changes) {
      const key = `${change.collection}:${change.recordId}`;
      const existing = await window.OneCaintaOffline.getChange(userId, key);
      previousPending.set(key, existing || null);
      const base = existing ? existing.base : change.before;
      if (recordsEqual(base, change.local)) {
        deleteKeys.push(key);
      } else {
        queuedChanges.push({
          userId,
          key,
          collection: change.collection,
          recordId: change.recordId,
          base: clone(base),
          local: clone(change.local),
          updatedAt: new Date().toISOString()
        });
      }
    }
    await window.OneCaintaOffline.saveChangesAndSnapshot(queuedChanges, deleteKeys, createWorkspaceSnapshot());
    if (!navigator.onLine || workspaceOffline || !supabaseClient) {
      workspaceOffline = true;
      await updateWorkspaceSyncStatus();
      return;
    }
    try {
      await syncWorkspaceChanges(true);
    } catch (error) {
      data = clone(previousData);
      await window.OneCaintaOffline.saveChangesAndSnapshot(
        [...previousPending.values()].filter(Boolean),
        [...previousPending].filter(([, existing]) => !existing).map(([key]) => key),
        createWorkspaceSnapshot()
      );
      throw error;
    }
  }
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }
  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? escapeHTML(value) : new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric" }).format(date);
  }
  function accountActivityLabel(lastSeenAt) {
    const lastSeen = lastSeenAt ? new Date(lastSeenAt) : null;
    if (!lastSeen || Number.isNaN(lastSeen.getTime())) return "Not recorded yet";
    const elapsedSeconds = Math.max(0, (Date.now() - lastSeen.getTime()) / 1000);
    if (elapsedSeconds < 45) return "Active now";
    const units = [
      ["second", 60],
      ["minute", 60],
      ["hour", 24],
      ["day", 30],
      ["month", 12],
      ["year", Infinity]
    ];
    let value = elapsedSeconds;
    let unit = "second";
    for (const [nextUnit, threshold] of units) {
      unit = nextUnit;
      if (value < threshold || threshold === Infinity) break;
      value /= threshold;
    }
    return new Intl.RelativeTimeFormat("en", { numeric: "always" }).format(-Math.floor(value), unit);
  }
  function updateAccountActivityElement(element, lastSeenAt) {
    const lastSeen = lastSeenAt ? new Date(lastSeenAt) : null;
    const isValidDate = lastSeen && !Number.isNaN(lastSeen.getTime());
    const isOnline = isValidDate && Date.now() - lastSeen.getTime() < 45_000;
    element.classList.toggle("is-online", Boolean(isOnline));
    element.classList.toggle("is-offline", !isOnline);
    element.querySelector(".account-activity-label").textContent = accountActivityLabel(lastSeenAt);
    element.title = isValidDate
      ? `Last workspace activity ${new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short" }).format(lastSeen)}`
      : "No workspace activity has been recorded yet";
  }
  async function recordWorkspaceActivity() {
    if (!currentSession || !currentProfile || workspaceOffline || !navigator.onLine || !supabaseClient || document.visibilityState !== "visible" || activityUpdateInFlight) return;
    activityUpdateInFlight = true;
    try {
      const { error } = await supabaseClient.rpc("record_workspace_activity");
      if (error) console.error("Unable to record workspace activity:", error);
    } finally {
      activityUpdateInFlight = false;
    }
  }
  function startWorkspaceActivityTracking() {
    if (workspaceOffline || !navigator.onLine || !supabaseClient) return;
    if (workspaceActivityTimer !== null) window.clearInterval(workspaceActivityTimer);
    void recordWorkspaceActivity();
    workspaceActivityTimer = window.setInterval(() => { void recordWorkspaceActivity(); }, 30_000);
  }
  function stopWorkspaceActivityTracking() {
    if (workspaceActivityTimer !== null) window.clearInterval(workspaceActivityTimer);
    workspaceActivityTimer = null;
  }
  function isAuthenticatedWorkspaceActive() {
    return Boolean(currentSession && currentProfile && !document.getElementById("app-shell").classList.contains("hidden"));
  }
  function stopWorkspaceIdleTimeout() {
    if (workspaceIdleTimer !== null) window.clearTimeout(workspaceIdleTimer);
    if (workspaceIdleCountdownTimer !== null) window.clearInterval(workspaceIdleCountdownTimer);
    workspaceIdleTimer = null;
    workspaceIdleCountdownTimer = null;
    workspaceIdleDeadline = 0;
    workspaceIdleLogoutInFlight = false;
    idleTimeoutBackdrop.classList.add("hidden");
    idleTimeoutContinueButton.disabled = false;
    idleTimeoutSignOutButton.disabled = false;
    idleTimeoutSignOutButton.textContent = "Sign out";
  }
  function updateWorkspaceIdleCountdown() {
    const remainingMs = workspaceIdleDeadline - Date.now();
    if (remainingMs <= 0) {
      if (workspaceIdleCountdownTimer !== null) window.clearInterval(workspaceIdleCountdownTimer);
      workspaceIdleCountdownTimer = null;
      void endWorkspaceSessionAfterIdle();
      return;
    }
    idleTimeoutCountdown.textContent = String(Math.ceil(remainingMs / 1000));
  }
  function showWorkspaceIdleWarning() {
    if (!isAuthenticatedWorkspaceActive() || workspaceIdleLogoutInFlight) return;
    if (workspaceIdleTimer !== null) window.clearTimeout(workspaceIdleTimer);
    workspaceIdleTimer = null;
    workspaceIdleDeadline = Date.now() + WORKSPACE_IDLE_WARNING_MS;
    idleTimeoutBackdrop.classList.remove("hidden");
    updateWorkspaceIdleCountdown();
    if (workspaceIdleCountdownTimer !== null) window.clearInterval(workspaceIdleCountdownTimer);
    workspaceIdleCountdownTimer = window.setInterval(updateWorkspaceIdleCountdown, 1000);
    idleTimeoutContinueButton.focus();
  }
  function resetWorkspaceIdleTimeout() {
    if (!isAuthenticatedWorkspaceActive() || workspaceIdleLogoutInFlight) return;
    if (workspaceIdleTimer !== null) window.clearTimeout(workspaceIdleTimer);
    if (workspaceIdleCountdownTimer !== null) window.clearInterval(workspaceIdleCountdownTimer);
    workspaceIdleCountdownTimer = null;
    workspaceIdleDeadline = 0;
    idleTimeoutBackdrop.classList.add("hidden");
    idleTimeoutContinueButton.disabled = false;
    idleTimeoutSignOutButton.disabled = false;
    idleTimeoutSignOutButton.textContent = "Sign out";
    workspaceIdleDeadline = Date.now() + WORKSPACE_IDLE_TIMEOUT_MS;
    const warningDelay = Math.max(0, WORKSPACE_IDLE_TIMEOUT_MS - WORKSPACE_IDLE_WARNING_MS);
    workspaceIdleTimer = window.setTimeout(showWorkspaceIdleWarning, warningDelay);
  }
  function startWorkspaceIdleTimeout() {
    stopWorkspaceIdleTimeout();
    if (!isAuthenticatedWorkspaceActive()) return;
    workspaceIdleLastActivityAt = 0;
    resetWorkspaceIdleTimeout();
  }
  function handleWorkspaceActivity(event) {
    if (!isAuthenticatedWorkspaceActive()) return;
    if (!idleTimeoutBackdrop.classList.contains("hidden") && idleTimeoutBackdrop.contains(event.target)) return;
    const now = Date.now();
    if (event.type === "mousemove" && now - workspaceIdleLastActivityAt < 1000) return;
    workspaceIdleLastActivityAt = now;
    resetWorkspaceIdleTimeout();
  }
  async function endWorkspaceSessionAfterIdle() {
    if (!isAuthenticatedWorkspaceActive() || workspaceIdleLogoutInFlight) return;
    workspaceIdleLogoutInFlight = true;
    if (workspaceIdleCountdownTimer !== null) window.clearInterval(workspaceIdleCountdownTimer);
    workspaceIdleCountdownTimer = null;
    idleTimeoutContinueButton.disabled = true;
    idleTimeoutSignOutButton.disabled = true;
    idleTimeoutSignOutButton.textContent = "Signing out...";
    signedOutScreenActive = true;
    showPageLoader("Signing out of One Cainta...");
    try {
      const { error } = await supabaseClient.auth.signOut();
      if (error) throw error;
      stopWorkspaceActivityTracking();
      stopWorkspaceIdleTimeout();
      currentSession = null;
      currentProfile = null;
      workspaceNotifications = [];
      pushSubscription = null;
      if (workspaceNotificationTimer !== null) window.clearInterval(workspaceNotificationTimer);
      workspaceNotificationTimer = null;
      data = emptyData();
      showSignedOutScreen("Your session ended after 5 minutes of inactivity.");
    } catch (error) {
      signedOutScreenActive = false;
      console.error("Unable to end the idle workspace session:", error);
      showToast(`Automatic sign out failed: ${error.message || "Please try again."}`, true);
      workspaceIdleLogoutInFlight = false;
      idleTimeoutContinueButton.disabled = false;
      idleTimeoutSignOutButton.disabled = false;
      idleTimeoutSignOutButton.textContent = "Sign out";
      resetWorkspaceIdleTimeout();
    } finally {
      hidePageLoader();
    }
  }
  function byId(collection, id) { return data[collection].find(item => item.id === id); }
  function programName(id) { return byId("programs", id)?.title || "Unassigned"; }
  function scenarioName(id) { return byId("scenarios", id)?.title || "Unassigned"; }
  function participantName(id) { return byId("participants", id)?.name || "Unassigned"; }
  function badge(status) {
    const color = ({ Scheduled: "blue", Confirmed: "green", Completed: "green", Published: "green", Verified: "green", Pending: "amber", Draft: "amber", Unverified: "amber", Cancelled: "red", Successful: "green", "Needs improvement": "amber", "Unsuccessful": "red", Low: "green", Medium: "amber", High: "red", Critical: "red" })[status] || "";
    return `<span class="badge ${color ? `badge-${color}` : ""}">${escapeHTML(status || "—")}</span>`;
  }
  function showToast(message, error = false) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.style.color = error ? "#9f3939" : "";
    toast.style.background = error ? "#fff5f4" : "";
    toast.style.borderColor = error ? "#f2d7d5" : "";
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
  }
  function updateThemeToggleButtons() {
    const isDark = document.documentElement.dataset.theme === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach(button => {
      button.innerHTML = isDark
        ? `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>`
        : `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.2 15.4A8.4 8.4 0 0 1 8.6 3.8 8.4 8.4 0 1 0 20.2 15.4Z"></path></svg>`;
      button.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
      button.setAttribute("aria-pressed", String(isDark));
      button.title = `Switch to ${isDark ? "light" : "dark"} mode`;
    });
  }
  function setTheme(theme, toggleButton) {
    const root = document.documentElement;
    const bounds = toggleButton.getBoundingClientRect();
    root.style.setProperty("--theme-transition-x", `${bounds.left + bounds.width / 2}px`);
    root.style.setProperty("--theme-transition-y", `${bounds.top + bounds.height / 2}px`);

    const applyTheme = () => {
      root.dataset.theme = theme;
      updateThemeToggleButtons();
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (error) {
        console.error("Unable to save the color theme preference:", error);
      }
    };

    if (document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.startViewTransition(applyTheme);
      return;
    }
    applyTheme();
  }
  function authMessage(message, success = false) {
    const host = document.getElementById("auth-feedback");
    if (host) host.innerHTML = `<p class="auth-message${success ? " success" : ""}">${escapeHTML(message)}</p>`;
  }
  function showUnconfirmedEmailFeedback(email) {
    pendingConfirmationEmail = email;
    const host = document.getElementById("auth-feedback");
    if (!host) return;
    host.innerHTML = `<p class="auth-message" role="alert">Your email is not confirmed yet. Open the newest confirmation link in your inbox, or request a fresh one below.</p><button class="text-button" type="button" data-auth-action="resend-confirmation">Resend confirmation email</button>`;
  }
  function loginAttemptStorageKey(email) {
    return `${LOGIN_ATTEMPT_KEY_PREFIX}${encodeURIComponent(email)}`;
  }
  function getLoginAttemptState(email) {
    const stored = localStorage.getItem(loginAttemptStorageKey(email));
    if (!stored) return { failures: 0, lastFailedAt: 0, lockedUntil: 0 };
    const state = JSON.parse(stored);
    if (!Number.isInteger(state.failures) || !Number.isFinite(state.lastFailedAt) || !Number.isFinite(state.lockedUntil)) {
      throw new Error("Stored sign-in attempt data is invalid. Clear this site's browser data or try another browser.");
    }
    if (state.lockedUntil && Date.now() >= state.lockedUntil) {
      localStorage.removeItem(loginAttemptStorageKey(email));
      return { failures: 0, lastFailedAt: 0, lockedUntil: 0 };
    }
    if (state.lastFailedAt && Date.now() - state.lastFailedAt > LOGIN_ATTEMPT_WINDOW_MS) {
      localStorage.removeItem(loginAttemptStorageKey(email));
      return { failures: 0, lastFailedAt: 0, lockedUntil: 0 };
    }
    return state;
  }
  function recordFailedLogin(email) {
    const state = getLoginAttemptState(email);
    if (state.lockedUntil > Date.now()) return state;
    const now = Date.now();
    const recentFailures = state.lastFailedAt && now - state.lastFailedAt <= LOGIN_ATTEMPT_WINDOW_MS ? state.failures : 0;
    const failures = recentFailures + 1;
    const nextState = {
      failures,
      lastFailedAt: now,
      lockedUntil: failures >= LOGIN_MAX_ATTEMPTS ? now + LOGIN_LOCK_DURATION_MS : 0
    };
    localStorage.setItem(loginAttemptStorageKey(email), JSON.stringify(nextState));
    return nextState;
  }
  function clearFailedLogins(email) {
    localStorage.removeItem(loginAttemptStorageKey(email));
  }
  function isInvalidCredentialsError(error) {
    return error?.code === "invalid_credentials" ||
      (typeof error?.message === "string" && error.message.toLowerCase() === "invalid login credentials") ||
      (error?.status === 400 && error?.code !== "email_not_confirmed" && error?.code !== "user_banned");
  }
  function updateLoginLockUI() {
    if (loginLockTimer) {
      clearInterval(loginLockTimer);
      loginLockTimer = null;
    }
    const form = document.getElementById("login-form");
    const emailInput = document.getElementById("login-email");
    const passwordInput = form?.querySelector("#login-password");
    const submitButton = form?.querySelector('[type="submit"]');
    const feedback = document.getElementById("auth-feedback");
    if (!form || !emailInput || !passwordInput || !submitButton || !feedback) return;
    const email = emailInput.value.trim().toLowerCase();
    if (!email) {
      passwordInput.disabled = false;
      submitButton.disabled = false;
      return;
    }
    const update = () => {
      const state = getLoginAttemptState(email);
      const remaining = Math.max(0, state.lockedUntil - Date.now());
      if (remaining > 0) {
        const seconds = Math.ceil(remaining / 1000);
        const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
        const remainder = String(seconds % 60).padStart(2, "0");
        passwordInput.disabled = true;
        submitButton.disabled = true;
        feedback.innerHTML = `<p class="auth-message auth-lockout" role="status" aria-live="polite">Sign-in is temporarily paused. Try again in ${minutes}:${remainder}.</p>`;
        return true;
      }
      passwordInput.disabled = false;
      submitButton.disabled = false;
      if (feedback.querySelector(".auth-lockout")) feedback.innerHTML = "";
      return false;
    };
    if (update()) loginLockTimer = setInterval(() => {
      if (!update()) {
        clearInterval(loginLockTimer);
        loginLockTimer = null;
      }
    }, 1000);
  }
  function clearWorkspacePageHash() {
    const requestedPage = window.location.hash.slice(1);
    if (!Object.hasOwn(pageTitles, requestedPage)) return;
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
  function showLanding() {
    clearWorkspacePageHash();
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("auth-shell").classList.add("hidden");
    document.getElementById("landing-page").classList.remove("hidden");
    document.getElementById("landing-page").classList.add("is-active");
    updateKabalikatWidgetVisibility();
  }
  function initializeLandingMotion() {
    const landing = document.getElementById("landing-page");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const revealTargets = landing.querySelectorAll(
      ".landing-section-heading, .landing-module, .landing-news-copy, .landing-news-card, .landing-cta"
    );
    if (!("IntersectionObserver" in window)) {
      revealTargets.forEach(target => target.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });
    revealTargets.forEach(target => {
      const siblings = target.parentElement.querySelectorAll(".landing-module");
      if (siblings.length > 1) {
        const itemIndex = Array.prototype.indexOf.call(siblings, target);
        target.style.setProperty("--reveal-delay", `${itemIndex * 75}ms`);
      }
      observer.observe(target);
    });
  }
  function initializeWorkspaceScrollMotion() {
    const pageContent = document.getElementById("page-content");
    if (
      !pageContent ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window) ||
      !("MutationObserver" in window)
    ) return;
    const selector = ".page-heading, .stat-card, .panel, .toolbar, .callout, .action-card, .report-card, tbody tr";
    const observedTargets = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle("is-scroll-visible", entry.isIntersecting);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    const forEachRevealTarget = (node, callback) => {
      if (!(node instanceof Element)) return;
      if (node.matches(selector)) callback(node);
      node.querySelectorAll(selector).forEach(callback);
    };
    const observeTarget = target => {
      if (observedTargets.has(target)) return;
      observedTargets.add(target);
      target.classList.add("scroll-reveal-item");
      observer.observe(target);
    };
    const unobserveTarget = target => {
      if (!observedTargets.delete(target)) return;
      observer.unobserve(target);
      target.classList.remove("scroll-reveal-item", "is-scroll-visible");
    };
    const mutationObserver = new MutationObserver(records => {
      records.forEach(record => {
        record.removedNodes.forEach(node => forEachRevealTarget(node, unobserveTarget));
        record.addedNodes.forEach(node => forEachRevealTarget(node, observeTarget));
      });
    });
    mutationObserver.observe(pageContent, { childList: true, subtree: true });
    forEachRevealTarget(pageContent, observeTarget);
  }
  function initializeMastheadScrollAnimation() {
    const masthead = document.querySelector(".landing-masthead");
    if (!masthead) return;
    const updateMasthead = () => {
      masthead.classList.toggle("is-compact", window.scrollY > 32);
    };
    window.addEventListener("scroll", updateMasthead, { passive: true });
    updateMasthead();
  }
  function readConfig() {
    try {
      const config = JSON.parse(localStorage.getItem(CONFIG_KEY) || "null");
      if (config?.url && config?.anonKey) return config;
    } catch (error) {
      console.error("Unable to read Supabase connection settings:", error);
    }
    return DEFAULT_CONFIG;
  }
  function passwordField(id, name, label, autocomplete, minLength = 0) {
    const minimum = minLength ? ` minlength="${minLength}"` : "";
    return `<div class="form-field"><label for="${id}">${escapeHTML(label)}</label><div class="password-input-wrap"><input class="form-control" id="${id}" name="${name}" type="password"${minimum} required autocomplete="${autocomplete}"><button class="password-toggle" type="button" data-password-toggle="${id}" aria-label="Show ${escapeHTML(label.toLowerCase())}" aria-pressed="false" title="Show password"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle><path class="password-eye-slash hidden" d="m3 3 18 18"></path></svg></button></div></div>`;
  }
  function togglePasswordVisibility(toggle) {
    const input = document.getElementById(toggle.dataset.passwordToggle);
    if (!input) return;
    const isVisible = input.type === "password";
    const description = toggle.dataset.passwordDescription || input.labels[0]?.textContent.trim().toLowerCase() || "password";
    input.type = isVisible ? "text" : "password";
    toggle.setAttribute("aria-pressed", String(isVisible));
    toggle.setAttribute("aria-label", `${isVisible ? "Hide" : "Show"} ${description}`);
    toggle.title = `${isVisible ? "Hide" : "Show"} password`;
    toggle.querySelector(".password-eye-slash")?.classList.toggle("hidden", !isVisible);
  }
  function hidePasswordInputs(container) {
    container.querySelectorAll("[data-password-toggle]").forEach(toggle => {
      const input = document.getElementById(toggle.dataset.passwordToggle);
      if (!input) return;
      const description = toggle.dataset.passwordDescription || input.labels[0]?.textContent.trim().toLowerCase() || "password";
      input.type = "password";
      toggle.setAttribute("aria-pressed", "false");
      toggle.setAttribute("aria-label", `Show ${description}`);
      toggle.title = "Show password";
      toggle.querySelector(".password-eye-slash")?.classList.add("hidden");
    });
  }
  function updatePasswordMatch(newPasswordId, confirmationId, feedbackId) {
    const password = document.getElementById(newPasswordId);
    const confirmation = document.getElementById(confirmationId);
    const feedback = document.getElementById(feedbackId);
    if (!password || !confirmation || !feedback) return;
    const hasConfirmation = Boolean(confirmation.value);
    const matches = hasConfirmation && password.value === confirmation.value;
    feedback.textContent = !hasConfirmation ? "" : matches ? "Password Matched" : "Passwords do not match.";
    feedback.classList.toggle("is-success", matches);
    feedback.classList.toggle("is-error", hasConfirmation && !matches);
    confirmation.setAttribute("aria-invalid", String(hasConfirmation && !matches));
  }
  function passwordRequirements(password) {
    return {
      length: password.length >= 8,
      case: /[a-z]/.test(password) && /[A-Z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password)
    };
  }
  function meetsPasswordRequirements(password) {
    return Object.values(passwordRequirements(password)).every(Boolean);
  }
  function signupPasswordStrengthMarkup(inputId = "signup-password", panelId = "signup-password-strength") {
    return `<div class="password-strength" id="${panelId}" aria-live="polite">
      <p class="form-help password-strength-title">Password must meet the following requirements:</p>
      <ul class="password-checklist">
        <li data-password-rule="length"><span aria-hidden="true">○</span> At least 8 characters</li>
        <li data-password-rule="case"><span aria-hidden="true">○</span> Mixture of upper and lower case</li>
        <li data-password-rule="number"><span aria-hidden="true">○</span> Mixture of letters and numbers</li>
        <li data-password-rule="special"><span aria-hidden="true">○</span> At least one special character, e.g., ! @ # ? ]</li>
      </ul>
      <div class="password-strength-label">Strength: <strong data-strength-label>Not entered</strong></div>
      <div class="password-strength-track" role="progressbar" aria-label="Password strength" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span data-strength-bar></span></div>
      <p class="password-security-warning hidden" data-password-warning>This password is not secure. Try a different password.</p>
    </div>`;
  }
  function updateSignupPasswordStrength(inputId = "signup-password", panelId = "signup-password-strength") {
    const input = document.getElementById(inputId);
    const panel = document.getElementById(panelId);
    if (!input || !panel) return;
    const password = input.value;
    const rules = passwordRequirements(password);
    Object.entries(rules).forEach(([rule, passed]) => {
      const item = panel.querySelector(`[data-password-rule="${rule}"]`);
      item.classList.toggle("is-valid", passed);
      item.querySelector("span").textContent = passed ? "✓" : "○";
    });
    const completed = Object.values(rules).filter(Boolean).length;
    const score = completed === 4 ? 5 : completed;
    const strength = !password ? "Not entered" : completed === 4 ? "Strong" : score <= 2 ? "Weak" : "Medium";
    const percentage = Math.round((score / 5) * 100);
    panel.querySelector("[data-strength-label]").textContent = strength;
    panel.querySelector("[data-strength-bar]").style.width = `${percentage}%`;
    panel.querySelector(".password-strength-track").setAttribute("aria-valuenow", String(percentage));
    panel.dataset.strength = strength.toLowerCase().replace(" ", "-");
    panel.querySelector("[data-password-warning]").classList.toggle("hidden", !password || completed === 4);
  }
  function renderAuthCard(card, markup, mode) {
    if (authCardResizeAnimation) {
      authCardResizeAnimation.cancel();
      authCardResizeAnimation = null;
    }
    card.classList.remove("auth-card-resizing");
    const previousHeight = card.getBoundingClientRect().height;
    card.classList.remove("auth-card-enter");
    card.dataset.authMode = mode;
    card.innerHTML = markup;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nextHeight = card.getBoundingClientRect().height;
    if (previousHeight > 0 && nextHeight > 0 && previousHeight !== nextHeight) {
      card.classList.add("auth-card-resizing");
      const resizeAnimation = card.animate(
        [{ height: `${previousHeight}px` }, { height: `${nextHeight}px` }],
        { duration: 420, easing: "cubic-bezier(.2,.75,.25,1)" }
      );
      authCardResizeAnimation = resizeAnimation;
      resizeAnimation.onfinish = () => {
        if (authCardResizeAnimation !== resizeAnimation) return;
        card.classList.remove("auth-card-resizing");
        card.style.removeProperty("height");
        authCardResizeAnimation = null;
      };
    }
    void card.offsetWidth;
    card.classList.add("auth-card-enter");
  }
  function renderAuth(message = "", success = false) {
    if (signedOutCountdownTimer !== null) window.clearInterval(signedOutCountdownTimer);
    signedOutCountdownTimer = null;
    signedOutScreenActive = false;
    signedOutScreen.classList.add("hidden");
    clearWorkspacePageHash();
    if (loginLockTimer) {
      clearInterval(loginLockTimer);
      loginLockTimer = null;
    }
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("auth-shell").classList.remove("hidden");
    updateKabalikatWidgetVisibility();
    const config = readConfig();
    const card = document.getElementById("auth-card");
    if (!window.supabase?.createClient) {
      renderAuthCard(card, `<h1>Authentication library unavailable</h1><p class="auth-description">One Cainta could not load the Supabase client. Check your internet connection and reload the page.</p>`, "unavailable");
      return;
    }
    if (!config) {
      renderAuthCard(card, `<p class="eyebrow">FIRST-TIME SETUP</p><h1>Connect your Supabase project</h1><p class="auth-description">Enter your project's URL and publishable anon key. These are browser-safe public values; never enter a service-role key or database password here.</p>
        <form class="auth-form" id="connection-form">
          <div class="form-field"><label for="project-url">Project URL <span class="required">*</span></label><input class="form-control" id="project-url" name="url" type="url" value="https://sybjlkqrrkhxbfdumxuh.supabase.co" placeholder="https://your-project.supabase.co" required autocomplete="url"></div>
          <div class="form-field"><label for="anon-key">Publishable anon key <span class="required">*</span></label><input class="form-control" id="anon-key" name="anonKey" type="password" placeholder="sb_publishable_... or legacy anon key" required autocomplete="off"></div>
          <button class="button button-primary" type="submit">Connect project</button>
        </form><div id="auth-feedback">${message ? `<p class="auth-message">${escapeHTML(message)}</p>` : ""}</div>`, "connection");
      return;
    }
    const feedback = `<div id="auth-feedback">${message ? `<p class="auth-message${success ? " success" : ""}">${escapeHTML(message)}</p>` : ""}</div>`;
    const rememberedLoginEmail = getRememberedLoginEmail();
    const loginEmail = pendingConfirmationEmail || rememberedLoginEmail;
    const rememberLoginChecked = Boolean(rememberedLoginEmail) &&
      rememberedLoginEmail.toLowerCase() === loginEmail.toLowerCase();
    const signInTabs = `<div class="auth-tabs" role="tablist" aria-label="Sign-in options"><button class="auth-tab${authMode === "login" ? " is-active" : ""}" type="button" role="tab" aria-selected="${authMode === "login"}" data-auth-action="login">Sign in</button><button class="auth-tab${authMode === "signup" ? " is-active" : ""}" type="button" role="tab" aria-selected="${authMode === "signup"}" data-auth-action="signup">Register</button></div>`;
    const googleSignIn = `<button class="google-auth-button" type="button" data-auth-action="google-oauth"><svg class="google-auth-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.02 46.98 31.8 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg><span>Continue with Google</span></button><div class="auth-divider"><span>OR</span></div>`;
    if (authMode === "confirmation") {
      renderAuthCard(card, `<div class="confirmation-notice"><p class="eyebrow">ACCOUNT NEXT STEPS</p><h1>Check your email or sign in</h1><p class="auth-description">If you have already used this email for an account, sign in or reset your password. Otherwise, check the inbox for <strong>${escapeHTML(pendingConfirmationEmail)}</strong> for a confirmation link. After you confirm, an authorized Admin will review your residency before assigning access.</p></div><div class="confirmation-actions"><button class="button button-primary" type="button" data-auth-action="resend-confirmation">Resend confirmation email</button></div>${feedback}<p class="auth-register-prompt">Entered the wrong email? <button class="text-button" type="button" data-auth-action="signup">Back to Register</button></p><p class="auth-register-prompt">Already confirmed? <button class="text-button" type="button" data-auth-action="login">Back to Sign In</button></p>`, "confirmation");
      return;
    }
    if (authMode === "account-created") {
      renderAuthCard(card, `<div class="confirmation-notice account-created-notice"><span class="account-created-icon" aria-hidden="true">✓</span><p class="eyebrow">EMAIL CONFIRMED</p><h1>Account Created</h1><p class="auth-description">Your email address <strong>${escapeHTML(pendingConfirmationEmail)}</strong> is confirmed. Your account is Pending Verification until an authorized Admin reviews your residency and assigns the appropriate access.</p></div>${feedback}<button class="button button-primary account-created-signin" type="button" data-auth-action="login">Sign In <span aria-hidden="true">→</span></button>`, "account-created");
      return;
    }
    if (authMode === "signup") {
      renderAuthCard(card, `<div class="auth-welcome"><h1>Create your account</h1><p>After you confirm your email, an authorized Admin will review your residency before assigning account access.</p></div>${signInTabs}<form class="auth-form" id="signup-form">
          <div class="form-field"><label for="signup-name">Full name</label><input class="form-control" id="signup-name" name="fullName" type="text" maxlength="100" required autocomplete="name"></div>
          <div class="form-field"><label for="signup-email">Email address</label><input class="form-control" id="signup-email" name="email" type="email" required autocomplete="email"></div>
          ${passwordField("signup-password", "password", "Password", "new-password", 8)}
          ${signupPasswordStrengthMarkup()}
          ${passwordField("signup-confirm-password", "confirmPassword", "Confirm password", "new-password", 8)}
          <p class="password-match-feedback" id="signup-password-match" aria-live="polite"></p>
          <button class="button button-primary auth-submit" type="submit">Create account <span aria-hidden="true">→</span></button>
        </form>${feedback}<p class="auth-register-prompt">Already have an account? <button class="text-button" type="button" data-auth-action="login">Sign in</button></p>`, "signup");
      return;
    }
    if (authMode === "forgot") {
      renderAuthCard(card, `<div class="auth-welcome"><h1>Forgot password?</h1><p>Enter your email address and we’ll send a password reset link.</p></div>
        <form class="auth-form" id="forgot-password-form">
          <div class="form-field"><label for="recovery-email">Email address</label><input class="form-control" id="recovery-email" name="email" type="email" required autocomplete="email"></div>
          <button class="button button-primary auth-submit" type="submit">Send reset link <span aria-hidden="true">→</span></button>
        </form>${feedback}<div class="auth-divider"></div><button class="text-button" type="button" data-auth-action="login">← Back to Sign In</button>`, "forgot");
      return;
    }
    renderAuthCard(card, `<div class="auth-welcome"><h1>Welcome back</h1></div>${signInTabs}${googleSignIn}
      <form class="auth-form" id="login-form">
        <div class="form-field"><label for="login-email">Email</label><input class="form-control" id="login-email" name="email" type="email" value="${escapeHTML(loginEmail)}" placeholder="you@example.com" required autocomplete="email"></div>
        ${passwordField("login-password", "password", "Password", "current-password")}
        <div class="auth-forgot-row"><label class="auth-remember-me" for="remember-login-email"><input id="remember-login-email" name="rememberEmail" type="checkbox"${rememberLoginChecked ? " checked" : ""}><span>Remember me</span></label><button class="text-button" type="button" data-auth-action="forgot">Forgot password?</button></div>
        <button class="button button-primary auth-submit" type="submit">Sign In <span aria-hidden="true">→</span></button>
      </form>${feedback}<p class="auth-register-prompt">Don't have an account? <button class="text-button" type="button" data-auth-action="signup">Register</button></p>`, "login");
    updateLoginLockUI();
  }
  function getRememberedLoginEmail() {
    try {
      return localStorage.getItem(REMEMBERED_LOGIN_EMAIL_KEY) || "";
    } catch (error) {
      console.error("Unable to read the remembered login email:", error);
      return "";
    }
  }
  function renderPasswordSetup(message = "") {
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("auth-shell").classList.remove("hidden");
    updateKabalikatWidgetVisibility();
    const isRecovery = passwordRecovery || new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    document.getElementById("auth-card").innerHTML = `<p class="eyebrow">${isRecovery ? "ACCOUNT RECOVERY" : "ACCOUNT INVITATION"}</p><h1>${isRecovery ? "Choose a new password" : "Accept your invitation"}</h1><p class="auth-description">Set your password, then sign in with your email and password.</p>
      <form class="auth-form" id="password-setup-form">${passwordField("new-password", "password", "New password", "new-password", 8)}${passwordField("confirm-password", "confirmPassword", "Confirm password", "new-password", 8)}${signupPasswordStrengthMarkup("new-password", "setup-password-strength")}<button class="button button-primary" type="submit">Set password and continue</button></form><div id="auth-feedback">${message ? `<p class="auth-message">${escapeHTML(message)}</p>` : ""}</div>`;
  }
  function renderEmailMfaVerification(session, message = "", success = false) {
    pendingEmailMfaSession = session;
    const email = session?.user?.email || "your account email";
    const card = document.getElementById("auth-card");
    renderAuthCard(card, `<p class="eyebrow">SIGN-IN SECURITY</p><h1>Check your email</h1><p class="auth-description">Enter the 6-digit security code sent to <strong>${escapeHTML(email)}</strong>. The code expires in 5 minutes.</p>
      <form class="auth-form" id="email-mfa-form">
        <div class="form-field"><label for="email-mfa-code">Email security code</label><input class="form-control email-mfa-code" id="email-mfa-code" name="code" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required autofocus aria-describedby="email-mfa-code-hint"><small class="form-hint" id="email-mfa-code-hint">Check your inbox, including Spam or Junk.</small></div>
        <button class="button button-primary auth-submit" type="submit">Verify and continue</button>
      </form><div id="auth-feedback">${message ? `<p class="auth-message${success ? " success" : ""}" role="${success ? "status" : "alert"}">${escapeHTML(message)}</p>` : ""}</div>
      <div class="email-mfa-actions"><button class="text-button" type="button" data-auth-action="email-mfa-resend">Send a new code</button><button class="text-button" type="button" data-auth-action="email-mfa-cancel">Cancel and sign out</button></div>`, "email-mfa");
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("auth-shell").classList.remove("hidden");
    updateKabalikatWidgetVisibility();
    document.getElementById("email-mfa-code")?.focus();
  }
  async function invokeEmailMfa(action, code) {
    const { data, error } = await supabaseClient.functions.invoke("email-mfa", {
      body: { action, ...(code ? { code } : {}) }
    });
    if (error) {
      let message = error.message || "Email security verification could not be completed.";
      if (error.context instanceof Response) {
        try {
          const body = await error.context.json();
          if (typeof body?.error === "string") message = body.error;
        } catch (parseError) {
          console.error("Unable to read email MFA error response:", parseError);
        }
      }
      throw new Error(message);
    }
    if (!data || typeof data !== "object") throw new Error("The email security service returned an invalid response.");
    return data;
  }
  async function restoreOfflineWorkspace(userId) {
    if (!userId) return false;
    const snapshot = await window.OneCaintaOffline.loadSnapshot(userId);
    if (!snapshot || snapshot.profile?.id !== userId) return false;
    const profile = normalizeProfile(snapshot.profile);
    if (!["user", "staff", "admin", "guest"].includes(profile.role)) return false;
    currentSession = { user: { id: userId } };
    currentProfile = profile;
    data = clone(snapshot.data);
    workspaceOffline = true;
    offlineWorkspaceOnly = true;
    await applyPendingWorkspaceChanges();
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("auth-shell").classList.add("hidden");
    applyWorkspaceRole(currentProfile);
    currentPage = pageFromLocation(currentProfile.role);
    document.getElementById("app-shell").classList.remove("hidden");
    render();
    stopWorkspaceActivityTracking();
    stopWorkspaceIdleTimeout();
    await updateWorkspaceSyncStatus();
    showToast("Offline mode: showing the last data saved on this device.");
    return true;
  }
  async function initializeSupabase(config) {
    const hashType = new URLSearchParams(window.location.hash.slice(1)).get("type");
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const searchParams = new URLSearchParams(window.location.search);
    const queryType = searchParams.get("type");
    const tokenHash = searchParams.get("token_hash");
    const emailLinkType = ["signup", "recovery", "invite"].includes(queryType) ? queryType : null;
    const signupConfirmationRedirect = hashType === "signup" || queryType === "signup" ||
      (searchParams.get("auth") === "signup-confirmation" &&
        (searchParams.has("code") || hashParams.has("access_token") || Boolean(tokenHash)));
    passwordRecovery = hashType === "recovery" || queryType === "recovery";
    invitationRedirect = ["invite", "recovery"].includes(hashType) || ["invite", "recovery"].includes(queryType);
    supabaseClient = window.supabase.createClient(config.url, config.anonKey, {
      auth: {
        flowType: "implicit",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: window.localStorage
      }
    });
    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        passwordRecovery = true;
        invitationRedirect = true;
        inviteSession = session;
        renderPasswordSetup();
        return;
      }
      if (event === "SIGNED_OUT") {
        window.OneCaintaOffline.clearRememberedUser();
        pendingEmailMfaSession = null;
        stopWorkspaceActivityTracking();
        stopWorkspaceIdleTimeout();
        currentSession = null;
        currentProfile = null;
        workspaceNotifications = [];
        pushSubscription = null;
        if (workspaceNotificationTimer !== null) window.clearInterval(workspaceNotificationTimer);
        workspaceNotificationTimer = null;
        offlineWorkspaceOnly = false;
        workspaceOffline = false;
        data = emptyData();
        if (signedOutScreenActive) return;
        if (authMode === "account-created") return;
        if (signedOutAuthMessage) {
          const message = signedOutAuthMessage;
          signedOutAuthMessage = null;
          renderAuth(message, true);
          return;
        }
        if (ignoreNextSignedOutEvent) {
          ignoreNextSignedOutEvent = false;
          return;
        }
        document.getElementById("app-shell").classList.add("hidden");
        renderAuth("You have been signed out.");
      }
    });
    if (tokenHash) {
      if (!emailLinkType) {
        authMode = "login";
        renderAuth("This email link is invalid or expired. Request a new confirmation or password reset email.");
        return;
      }
      const { error: verificationError } = await supabaseClient.auth.verifyOtp({
        token_hash: tokenHash,
        type: emailLinkType
      });
      if (verificationError) {
        console.error("Unable to verify the email link:", verificationError);
        authMode = "login";
        renderAuth("This email link is invalid or expired. Request a new confirmation or password reset email.");
        return;
      }
      window.history.replaceState(null, "", window.location.pathname);
    }
    const { data: result, error } = await supabaseClient.auth.getSession();
    if (error) {
      if (isConnectivityError(error) &&
          await restoreOfflineWorkspace(await window.OneCaintaOffline.getRememberedUserId())) return;
      throw error;
    }
    const certificateCode = searchParams.get("verifyGuestCertificate");
    if (certificateCode) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(certificateCode)) {
        renderPublicGuestCertificateVerification(null);
        return;
      }
      const { data: certificates, error: verificationError } = await supabaseClient.rpc("verify_guest_certificate", {
        p_verification_code: certificateCode
      });
      if (verificationError) {
        console.error("Unable to verify Guest certificate:", verificationError);
        renderPublicGuestCertificateVerification(null, verificationError.message);
        return;
      }
      renderPublicGuestCertificateVerification(certificates?.[0] || null);
      return;
    }
    if (signupConfirmationRedirect) {
      if (!result.session) {
        authMode = "login";
        renderAuth("Email confirmation could not be completed. Open the newest confirmation link in your email and try again.");
        return;
      }
      await finishSignupConfirmation(result.session);
    } else if (result.session && (invitationRedirect || passwordRecovery)) {
      inviteSession = result.session;
      renderPasswordSetup();
    } else if (result.session) await openWorkspace(result.session);
    else if (!navigator.onLine && await restoreOfflineWorkspace(await window.OneCaintaOffline.getRememberedUserId())) return;
    else if (invitationRedirect || window.location.pathname === "/account-created" || window.location.hash === "#login") renderAuth();
    else showLanding();
  }
  function renderPublicGuestCertificateVerification(certificate, errorMessage = "") {
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("auth-shell").classList.remove("hidden");
    updateKabalikatWidgetVisibility();
    const content = certificate?.is_valid
      ? `<p class="eyebrow">CERTIFICATE VERIFIED</p><h1>Valid Guest participation record</h1><p>This certificate confirms that <strong>${escapeHTML(certificate.full_name)}</strong> completed <strong>${escapeHTML(certificate.program_title)}</strong> as a <strong>${escapeHTML(certificate.classification)}</strong>.</p><p>Issued ${formatDate(String(certificate.issued_at || "").slice(0, 10))}.</p><p class="panel-note">This certificate is not proof of Cainta residency or Barangay membership.</p>`
      : `<p class="eyebrow">CERTIFICATE VERIFICATION</p><h1>Certificate not verified</h1><p>${escapeHTML(errorMessage || "No valid Guest certificate matches this verification code.")}</p>`;
    renderAuthCard(document.getElementById("auth-card"), `<section class="guest-certificate-verification">${content}<a class="button button-secondary" href="${window.location.pathname}">Go to One Cainta</a></section>`, "guest-certificate-verification");
  }
  async function finishSignupConfirmation(session) {
    const email = session.user.email || pendingConfirmationEmail;
    if (!session.user.email_confirmed_at) {
      const { error: signOutError } = await supabaseClient.auth.signOut();
      if (signOutError) console.error("Unable to clear the unconfirmed signup session:", signOutError);
      authMode = "login";
      renderAuth("Your email is not confirmed yet. Open the confirmation link from your email and try again.");
      return;
    }

    pendingConfirmationEmail = email;
    authMode = "account-created";
    const { error: signOutError } = await supabaseClient.auth.signOut({ scope: "local" });
    const successMessage = "Your email is confirmed. You are now on the sign-in page. Please wait for an Admin to verify your account and assign your Resident or Guest / Non-Resident role before signing in.";
    window.history.replaceState(null, "", window.location.pathname);
    authMode = "login";
    if (signOutError) {
      console.error("Unable to end the temporary signup confirmation session:", signOutError);
      renderAuth(`${successMessage} Refresh this page before signing in.`, true);
      return;
    }
    renderAuth(successMessage, true);
  }
  async function startWorkspace(session) {
    currentSession = session;
    offlineWorkspaceOnly = false;
    let cachedSnapshot = null;
    try {
      cachedSnapshot = await window.OneCaintaOffline.loadSnapshot(session.user.id);
    } catch (error) {
      console.error("Unable to read the saved offline workspace:", error);
    }
    let profile;
    let workspaceData;
    try {
      const result = await supabaseClient.from("user_profiles")
        .select("id,email,full_name,phone,role,created_at").eq("id", session.user.id).single();
      if (result.error) throw result.error;
      profile = normalizeProfile(result.data);
      workspaceOffline = false;
    } catch (error) {
      if (!cachedSnapshot || !isConnectivityError(error)) {
        currentSession = null;
        if (error.code === "PGRST116") {
          await supabaseClient.auth.signOut();
          throw new Error("Your sign-in succeeded, but your One Cainta profile is missing. Self-registrations should receive a Pending Verification profile; ask the system owner to repair this account.");
        }
        throw new Error(`Could not verify your account role. Your session is saved; retry when the connection is available. Details: ${error.message}`);
      }
      profile = normalizeProfile(cachedSnapshot.profile);
      workspaceData = clone(cachedSnapshot.data);
      workspaceOffline = true;
    }
    if (profile.role === "pending") {
      currentSession = null;
      await supabaseClient.auth.signOut();
      throw new Error("Your account is Pending Verification. An authorized Admin must review official resident records before assigning Resident or Guest / Non-Resident access. A name match alone is not enough; if the records are incomplete or uncertain, your account will remain pending.");
    }
    if (!["user", "staff", "admin", "guest"].includes(profile.role)) {
      currentSession = null;
      await supabaseClient.auth.signOut();
      throw new Error("This account does not have an active One Cainta access role.");
    }
    currentProfile = profile;
    if (!workspaceOffline) {
      try {
        workspaceData = await fetchWorkspaceRecords();
      } catch (error) {
        if (!cachedSnapshot || !isConnectivityError(error)) throw error;
        workspaceData = clone(cachedSnapshot.data);
        workspaceOffline = true;
      }
    }
    if (profile.role === "admin" && !workspaceOffline) {
      const { data: instructors, error: instructorError } = await supabaseClient.from("user_profiles")
        .select("id,full_name,email").eq("role", "staff").order("full_name");
      if (instructorError) throw instructorError;
      staffProfiles = instructors;
    } else {
      staffProfiles = [];
    }
    workspaceData = workspaceDataForRole(profile, workspaceData);
    data = workspaceData;
    if (!workspaceOffline) {
      try {
        window.OneCaintaOffline.rememberUser(profile.id);
      } catch (error) {
        console.error("Unable to remember the offline workspace account:", error);
      }
    }
    await applyPendingWorkspaceChanges();
    if (!inviteSession) {
      invitationRedirect = false;
    } else {
      inviteSession = null;
      invitationRedirect = false;
    }
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("auth-shell").classList.add("hidden");
    applyWorkspaceRole(profile);
    currentPage = pageFromLocation(profile.role);
    document.getElementById("app-shell").classList.remove("hidden");
    render();
    if (workspaceNotificationTimer !== null) window.clearInterval(workspaceNotificationTimer);
    workspaceNotificationTimer = null;
    if (!workspaceOffline && navigator.onLine) {
      await Promise.all([refreshWorkspaceNotifications(true), refreshPendingRegistrationCount()]);
      workspaceNotificationTimer = window.setInterval(() => {
        void refreshWorkspaceNotifications();
        if (currentProfile?.role === "admin") void refreshPendingRegistrationCount();
      }, 60_000);
      await restorePushSubscription();
    } else {
      workspaceNotifications = [];
      pendingRegistrationCount = 0;
      renderPendingRegistrationBadges();
      pushSubscription = null;
      renderNotificationView();
    }
    await updateWorkspaceSyncStatus();
    if (workspaceOffline) {
      stopWorkspaceActivityTracking();
      stopWorkspaceIdleTimeout();
    } else {
      try {
        await saveWorkspaceSnapshot();
      } catch (error) {
        console.error("Unable to save an offline workspace copy:", error);
        showToast(`Offline data could not be saved on this device: ${error.message}`, true);
      }
      startWorkspaceActivityTracking();
      startWorkspaceIdleTimeout();
      void syncWorkspaceChanges();
    }
  }
  async function openWorkspace(session) {
    pendingConfirmationEmail = session.user.email || pendingConfirmationEmail;
    showPageLoader("Checking your sign-in security...");
    try {
      let verification;
      try {
        verification = await invokeEmailMfa("status");
        if (verification.eligible !== true) {
          pendingEmailMfaSession = null;
          pendingConfirmationEmail = session.user.email || "";
          authMode = "login";
          const message = verification.reason === "pending_approval"
            ? "Your email is confirmed. Please wait for an Admin to verify your account and assign your Resident or Guest / Non-Resident role before signing in."
            : "Your account is not approved for workspace access. Please contact an Admin.";
          signedOutAuthMessage = message;
          const { error: signOutError } = await supabaseClient.auth.signOut({ scope: "local" });
          if (signOutError) {
            signedOutAuthMessage = null;
            console.error("Unable to end the unapproved sign-in session:", signOutError);
            renderAuth(message, true);
          } else if (signedOutAuthMessage === message) {
            signedOutAuthMessage = null;
            ignoreNextSignedOutEvent = true;
            renderAuth(message, true);
          }
          return;
        }
        if (!verification.verified) {
          const delivery = await invokeEmailMfa("send");
          if (delivery.verified) {
            pendingEmailMfaSession = null;
            await startWorkspace(session);
            return;
          }
          renderEmailMfaVerification(
            session,
            delivery.message || `A security code was sent to ${session.user.email}.`
          );
          return;
        }
      } catch (error) {
        pendingEmailMfaSession = null;
        console.error("Email sign-in verification could not be prepared:", error);
        renderAuth(error.message || "Could not verify account approval or send your security code. Sign in again to retry.");
        return;
      }
      pendingEmailMfaSession = null;
      showPageLoader("Opening your One Cainta workspace...");
      await startWorkspace(session);
    } finally {
      hidePageLoader();
    }
  }
  async function refreshCurrentProfile() {
    if (!currentSession || !currentProfile || workspaceOffline || !navigator.onLine || !supabaseClient) return;
    const { data: fetchedProfile, error } = await supabaseClient.from("user_profiles")
      .select("id,email,full_name,phone,role,created_at").eq("id", currentProfile.id).single();
    if (error) {
      if (error.code === "PGRST116") {
        await forceSignOut("Your One Cainta profile is no longer available.");
        return;
      }
      console.error("Unable to refresh account role:", error);
      return;
    }
    const profile = normalizeProfile(fetchedProfile);
    if (!["user", "staff", "admin", "guest"].includes(profile.role)) {
      await forceSignOut("Your One Cainta access was removed.");
      return;
    }
    if (profile.role !== currentProfile.role) {
      currentProfile = profile;
      applyWorkspaceRole(profile);
      render();
      showToast("Your One Cainta role changed and has been refreshed.");
    }
  }
  async function forceSignOut(message) {
    stopWorkspaceActivityTracking();
    stopWorkspaceIdleTimeout();
    if (workspaceNotificationTimer !== null) window.clearInterval(workspaceNotificationTimer);
    workspaceNotificationTimer = null;
    signedOutScreenActive = true;
    const { error } = await supabaseClient.auth.signOut();
    if (error) console.error("Unable to end the revoked account session:", error);
    currentSession = null;
    currentProfile = null;
    workspaceNotifications = [];
    pushSubscription = null;
    data = emptyData();
    showSignedOutScreen(error
      ? `${message} Your session could not be cleared; reconnect and sign in again.`
      : message);
  }
  function renderSessionRestoreError(message) {
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("landing-page").classList.add("hidden");
    document.getElementById("auth-shell").classList.remove("hidden");
    document.getElementById("auth-card").innerHTML = `<p class="eyebrow">SESSION SAVED</p><h1>Could not open workspace</h1><p class="auth-description">${escapeHTML(message)} Your sign-in session is still saved in this browser.</p><button class="button button-primary" id="retry-session-restore" type="button">Retry</button>`;
  }
  async function retrySessionRestore(button) {
    button.disabled = true;
    button.textContent = "Retrying…";
    try {
      const { data: result, error } = await supabaseClient.auth.getSession();
      if (error) throw error;
      if (!result.session) {
        renderAuth("Your session has expired. Please sign in again.");
        return;
      }
      await openWorkspace(result.session);
    } catch (error) {
      console.error("Unable to retry workspace restoration:", error);
      const { data: result, error: sessionError } = await supabaseClient.auth.getSession();
      if (!sessionError && result.session) renderSessionRestoreError(error.message || "Please check your connection and try again.");
      else renderAuth(error.message || "Your session has expired. Please sign in again.");
    }
  }
  function initializeAuth() {
    const config = readConfig();
    if (!config) {
      if (window.location.hash === "#login" || window.location.pathname === "/account-created" ||
          /(?:access_token=|type=(?:invite|recovery|signup))/.test(window.location.hash) ||
          new URLSearchParams(window.location.search).get("auth") === "signup-confirmation") renderAuth();
      else showLanding();
      hidePageLoader();
      return;
    }
    try {
      initializeSupabase(config).catch(error => {
        console.error("Unable to initialize One Cainta:", error);
        return supabaseClient.auth.getSession().then(({ data, error: sessionError }) => {
          if (sessionError) {
            renderAuth(error.message || "Could not connect to the Supabase project.");
            return;
          }
          if (data.session) renderSessionRestoreError(error.message || "Could not restore your workspace.");
          else renderAuth(error.message || "Could not connect to the Supabase project.");
        }).catch(sessionError => {
          console.error("Unable to check the saved Supabase session:", sessionError);
          renderAuth(error.message || "Could not connect to the Supabase project.");
        }).finally(hidePageLoader);
      }).finally(hidePageLoader);
    } catch (error) {
      console.error("Unable to initialize Supabase client:", error);
      renderAuth(error.message || "Could not initialize the Supabase client.");
      hidePageLoader();
    }
  }
  function pageHeader(eyebrow, title, subtitle, action = "") {
    return `<div class="page-heading"><div><p class="eyebrow">${escapeHTML(eyebrow)}</p><h1>${escapeHTML(title)}</h1><p class="page-subtitle">${escapeHTML(subtitle)}</p></div>${action}</div>`;
  }
  function emptyRow(columns, message, detail) {
    return `<tr><td colspan="${columns}"><div class="empty-state"><strong>${escapeHTML(message)}</strong>${escapeHTML(detail)}</div></td></tr>`;
  }
  function tableShell(headers, rows, id) {
    const count = data[currentPage]?.length || 0;
    return `<div class="panel table-panel"><div class="table-wrap"><table id="${id}"><thead><tr>${headers.map(h => `<th>${escapeHTML(h)}</th>`).join("")}</tr></thead><tbody>${rows || emptyRow(headers.length, "Nothing here yet", "Add your first record to get started.")}</tbody></table></div><div class="table-footer"><span>${count} record${count === 1 ? "" : "s"}</span><span>Shared workspace</span></div></div>`;
  }
  function actions(collection, id) {
    const record = byId(collection, id);
    if (!canEditRecord(collection, record)) return "";
    return `<div class="row-actions"><button class="icon-action" data-action="edit" data-collection="${collection}" data-id="${id}" aria-label="Edit record" title="Edit">✎</button>${canManageWorkspace() ? `<button class="icon-action delete" data-action="delete" data-collection="${collection}" data-id="${id}" aria-label="Delete record" title="Delete">×</button>` : ""}</div>`;
  }
  function actionsCell(collection, id) {
    return canEditRecord(collection, byId(collection, id)) ? `<td>${actions(collection, id)}</td>` : "";
  }
  function userSessionRecords() {
    return data.participants.filter(person => person.userId === currentProfile?.id);
  }
  function residentAttendedSession(enrollment) {
    return Boolean(enrollment && data.staffActivities.some(activity =>
      activity.operationType === "Attendance check-in" &&
      activity.status === "Present" &&
      activity.programId === enrollment.programId &&
      activity.participantId === enrollment.id
    ));
  }
  function userEvaluationRecords() {
    const participantIds = new Set(userSessionRecords().map(person => person.id));
    return data.evaluations.filter(evaluation => participantIds.has(evaluation.participantId));
  }
  function residentLessonProgress(profile = residentProfileDefaults()) {
    const completed = new Set(profile.completedLessons);
    const completedCount = residentLessonIds.filter(lessonId => completed.has(lessonId)).length;
    return {
      completedCount,
      total: residentLessonIds.length,
      percent: residentLessonIds.length ? Math.round((completedCount / residentLessonIds.length) * 100) : 0,
      nextLesson: residentLessonIds.find(lessonId => !completed.has(lessonId)) || null
    };
  }
  function renderUserDashboard() {
    const sessions = userSessionRecords();
    const evaluations = userEvaluationRecords();
    const profile = residentProfileDefaults();
    const lessonProgress = residentLessonProgress(profile);
    const latestAIAssessment = data.aiAssessments.slice()
      .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))[0] || null;
    const latestEvaluation = evaluations.slice()
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0] || null;
    const latestScore = latestEvaluation ? averageScore(latestEvaluation) : null;
    const passingScore = Number(data.evaluationSettings[0]?.passingScore) || 80;
    const readinessStatus = latestEvaluation
      ? latestScore >= passingScore ? "Training Target Met" : "More Practice Recommended"
      : "Not Assessed";
    const readinessClass = !latestEvaluation ? "is-unassessed" : latestScore >= passingScore ? "is-ready" : "is-progress";
    const nextLessonTitle = {
      earthquake: "Earthquake preparedness",
      fire: "Fire safety",
      "flood-typhoon": "Flood and typhoon safety"
    }[lessonProgress.nextLesson] || "All safety guides completed";
    const latestResponseSeconds = Number(latestEvaluation?.responseTimeSeconds);
    const latestMetrics = latestEvaluation
      ? `<div class="resident-scorecard-grid">
          <div><span>Overall score</span><strong>${latestScore}%</strong></div>
          <div><span>Accuracy</span><strong>${escapeHTML(latestEvaluation.accuracy ?? "—")}${latestEvaluation.accuracy == null ? "" : "/5"}</strong></div>
          <div><span>Response time</span><strong>${Number.isFinite(latestResponseSeconds) && latestResponseSeconds > 0 ? `${latestResponseSeconds}s` : "Not recorded"}</strong></div>
          <div><span>Safety protocol</span><strong>${escapeHTML(latestEvaluation.safety ?? "—")}${latestEvaluation.safety == null ? "" : "/5"}</strong></div>
        </div>`
      : `<div class="empty-state"><strong>No scorecard yet</strong>Your readiness status and drill metrics appear after an instructor records an evaluation.</div>`;
    const upcoming = sessions
      .filter(session => session.status !== "Cancelled")
      .map(session => ({ session, program: byId("programs", session.programId) }))
      .filter(item => item.program?.status === "Scheduled" && item.program.date >= todayDate())
      .sort((a, b) => a.program.date.localeCompare(b.program.date));
    const average = evaluations.length
      ? Math.round(evaluations.reduce((sum, evaluation) => sum + averageScore(evaluation), 0) / evaluations.length)
      : 0;
    const unread = workspaceNotifications.filter(notification => !notification.read_at).length;
    const rows = upcoming.slice(0, 5).map(({ program, session }) =>
      `<tr><td class="primary-cell">${escapeHTML(program.title)}</td><td>${escapeHTML(program.disasterType || "General preparedness")}</td><td>${formatDate(program.date)}</td><td>${badge(session.status)}</td></tr>`
    ).join("");
    return `<div class="role-dashboard role-dashboard-user">${pageHeader("RESIDENT WORKSPACE", "My Dashboard", "Your training, learning, and household preparedness in Cainta, Rizal.", `<button class="button button-primary" data-navigate="browse-drills">Browse training</button>`)}
      <section class="stats-grid" aria-label="My preparedness overview">
        <article class="stat-card"><div class="stat-top"><span class="stat-label">My training sessions</span><span class="stat-icon">♧</span></div><p class="stat-value">${sessions.filter(session => session.status !== "Cancelled").length}</p><p class="stat-note">${upcoming.length} upcoming</p></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">My performance</span><span class="stat-icon">▥</span></div><p class="stat-value">${evaluations.length ? `${average}%` : "—"}</p><p class="stat-note">${evaluations.length} evaluation${evaluations.length === 1 ? "" : "s"}</p></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Available training</span><span class="stat-icon">⌕</span></div><p class="stat-value">${data.programs.filter(program => program.status === "Scheduled" && program.date >= todayDate()).length}</p><p class="stat-note">Open sessions to explore</p></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">New notifications</span><span class="stat-icon">▣</span></div><p class="stat-value">${unread}</p><p class="stat-note">Relevant workspace updates</p></article>
      </section>
      <section class="content-grid resident-overview-grid" aria-label="Readiness and learning progress">
        <article class="panel resident-readiness-panel">
          <div class="panel-header"><div><p class="eyebrow">PERSONAL SCORECARD</p><h2>Preparedness status</h2></div><span class="resident-readiness-badge ${readinessClass}" role="status">${readinessStatus}</span></div>
          <p class="panel-note">${latestEvaluation ? `Based on your latest instructor-recorded evaluation${latestEvaluation.date ? ` from ${formatDate(latestEvaluation.date)}` : ""}. Training status only; not a guarantee of real-world readiness or an AI-generated score.` : "Complete a training drill and ask your instructor to record an evaluation to see your readiness status."}</p>
          ${latestMetrics}
          ${latestAIAssessment ? `<div class="kabalikat-scorecard"><div class="panel-header"><div><p class="eyebrow">KABALIKAT AI · PRACTICE RESULT</p><h3>${escapeHTML(latestAIAssessment.readiness_class)} · ${escapeHTML(latestAIAssessment.final_score)}/100</h3></div><span class="badge badge-blue">${escapeHTML(latestAIAssessment.hazard)}</span></div><p>Accuracy ${escapeHTML(latestAIAssessment.accuracy_score)}/100 · Response ${escapeHTML(latestAIAssessment.response_score)}/100 · Procedure ${latestAIAssessment.procedural_score == null ? "Not configured" : `${escapeHTML(latestAIAssessment.procedural_score)}/100`}</p><p>${escapeHTML(latestAIAssessment.feedback)}</p><small>Automated practice rubric, not a validated machine-learning model or a guarantee of real-world readiness. Scores and feedback are generated locally; no external AI provider is used.</small></div>`
            : aiAssessmentsUnavailable ? `<div class="callout"><span>ⓘ</span><span>KABALIKAT result storage is not installed yet. Apply the KABALIKAT AI database migration to save practice scores.</span></div>` : ""}
          <div class="resident-quick-actions"><button class="button button-secondary" data-navigate="my-performance">View full performance</button><button class="button button-primary" data-navigate="browse-drills">Practice a scenario</button></div>
        </article>
        <article class="panel resident-learning-panel">
          <div class="panel-header"><div><p class="eyebrow">LEARNING PROGRESS</p><h2>Safety guides</h2></div><strong>${lessonProgress.completedCount}/${lessonProgress.total}</strong></div>
          <div class="resident-learning-panel-content">
            <div class="resident-progress-track" role="progressbar" aria-label="Safety guide completion" aria-valuemin="0" aria-valuemax="${lessonProgress.total}" aria-valuenow="${lessonProgress.completedCount}" aria-valuetext="${lessonProgress.completedCount} of ${lessonProgress.total} guides completed"><span style="width:${lessonProgress.percent}%"></span></div>
            <p>${lessonProgress.completedCount} of ${lessonProgress.total} guides completed</p>
            <p class="panel-note">Next: ${escapeHTML(nextLessonTitle)}. Safety information remains available without prerequisites.</p>
            <button class="button button-primary" data-navigate="browse-drills">${lessonProgress.nextLesson ? "Continue learning" : "Review safety guides"}</button>
          </div>
        </article>
      </section>
      <section class="content-grid">
        <article class="panel"><div class="panel-header"><h2>My upcoming sessions</h2><button class="panel-link" data-navigate="my-sessions">View my sessions →</button></div><div class="table-wrap"><table><thead><tr><th>Training</th><th>Disaster type</th><th>Date</th><th>Enrollment</th></tr></thead><tbody>${rows || emptyRow(4, "No upcoming sessions yet", "Browse drills and enroll in an available training session.")}</tbody></table></div></article>
        <article class="panel"><div class="panel-header"><h2>Preparedness updates</h2><button class="panel-link" data-action="open-notifications">Open notifications →</button></div><div class="role-report-list">${workspaceNotifications.slice(0, 3).map(notification => `<article class="role-report-item"><strong>${escapeHTML(notification.title)}</strong><span>${formatDate(notification.created_at?.slice(0, 10))} · ${escapeHTML(notification.message)}</span>${notification.read_at ? badge("Read") : badge("New")}</article>`).join("") || `<div class="empty-state"><strong>No new updates</strong>Relevant training and simulation updates will appear here.</div>`}</div></article>
      </section>
      <h2 class="section-title">Learning & household preparedness</h2>
      <section class="workspace-module-grid" aria-label="Resident preparedness modules">
        <article class="workspace-module-card"><span class="workspace-module-icon">▤</span><div><h3>Learning hub</h3><p>Safety lessons, family preparedness guides, training schedules, and reminders.</p></div><button class="panel-link" data-navigate="browse-drills">Browse learning &amp; training →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">⌂</span><div><h3>Household preparedness</h3><p>Update your household profile, priority needs, Go-Bag checklist, emergency contacts, and safety status.</p></div><button class="panel-link" data-navigate="my-household">Open household safety →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">✓</span><div><h3>Certificates &amp; achievements</h3><p>Review certificate eligibility, save a printable certificate, and track preparedness badges.</p></div><button class="panel-link" data-navigate="my-certificates">View certificates &amp; badges →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">☆</span><div><h3>Training feedback</h3><p>Rate completed sessions and share feedback about instructors.</p></div><button class="panel-link" data-navigate="my-sessions">View completed sessions →</button></article>
      </section>
    </div>`;
  }
  function residentProfileDefaults() {
    const saved = residentHousehold() || {};
    const enrollment = userSessionRecords().find(item => item.userId === currentProfile?.id) || {};
    return {
      id: currentProfile.id,
      userId: currentProfile.id,
      name: saved.name || currentProfile.full_name || "",
      age: saved.age || enrollment.age || "",
      gender: saved.gender || enrollment.gender || "",
      phone: saved.phone || currentProfile.phone || enrollment.phone || "",
      email: currentProfile.email || "",
      address: saved.address || enrollment.address || "",
      barangay: saved.barangay || enrollment.barangay || "",
      zone: saved.zone || enrollment.zone || "",
      householdMembers: saved.householdMembers || 1,
      participantType: enrollment.participantType || "Resident",
      specialNeeds: Array.isArray(saved.specialNeeds) ? saved.specialNeeds : [],
      assistanceNotes: saved.assistanceNotes || "",
      emergencyContact: saved.emergencyContact || enrollment.emergencyContact || "",
      checklist: Array.isArray(saved.checklist) ? saved.checklist : [],
      completedLessons: Array.isArray(saved.completedLessons) ? saved.completedLessons : []
    };
  }
  function renderResidentHousehold() {
    const profile = residentProfileDefaults();
    const checkin = residentCheckin();
    const barangays = ["San Andres", "San Isidro", "San Juan", "San Roque", "Santa Rosa", "Santo Domingo", "Santo Niño"];
    const needs = ["Senior citizen", "Person with disability", "Pregnant", "Serious medical condition"];
    content.innerHTML = `${pageHeader("RESIDENT · HOUSEHOLD SAFETY", "Household preparedness", "Maintain your Cainta household contact details, priority assistance needs, go-bag readiness, and drill safety status.", `<button class="button button-secondary" data-action="print-family-plan">Print family emergency plan</button>`)}
      <div class="callout"><span>ⓘ</span><span>Share only the information needed for preparedness. The safety status is recorded for municipal follow-up; this app does not dispatch emergency services. Call 911 for an immediate life-threatening emergency.</span></div>
      <section class="panel resident-profile-panel">
        <div class="panel-header"><div><p class="eyebrow">HOUSEHOLD PROFILE</p><h2>Personal and address details</h2></div><span class="badge badge-blue">${escapeHTML(profile.participantType)}</span></div>
        <form data-resident-household-form class="resident-form-grid">
          <label class="form-field"><span>Full name</span><input class="form-control" name="name" maxlength="100" required value="${escapeHTML(profile.name)}"></label>
          <label class="form-field"><span>Age</span><input class="form-control" name="age" type="number" min="1" max="120" required value="${escapeHTML(profile.age)}"></label>
          <label class="form-field"><span>Gender</span><select class="form-control" name="gender" required><option value="">Select gender</option>${["Female", "Male", "Another identity", "Prefer not to say"].map(value => `<option${profile.gender === value ? " selected" : ""}>${value}</option>`).join("")}</select></label>
          <label class="form-field"><span>Contact number</span><input class="form-control" name="phone" type="tel" maxlength="30" value="${escapeHTML(profile.phone)}"></label>
          <label class="form-field"><span>Account email</span><input class="form-control" type="email" readonly value="${escapeHTML(profile.email)}"><small class="form-help">Update your sign-in email from Account Settings.</small></label>
          <label class="form-field"><span>Household members</span><input class="form-control" name="householdMembers" type="number" min="1" max="30" required value="${escapeHTML(profile.householdMembers)}"></label>
          <label class="form-field full"><span>House number / street</span><input class="form-control" name="address" maxlength="200" required value="${escapeHTML(profile.address)}"></label>
          <label class="form-field"><span>Barangay</span><select class="form-control" name="barangay" required><option value="">Select barangay</option>${barangays.map(value => `<option${profile.barangay === value ? " selected" : ""}>${value}</option>`).join("")}</select></label>
          <label class="form-field"><span>Purok / zone / block</span><input class="form-control" name="zone" maxlength="100" required value="${escapeHTML(profile.zone)}"></label>
          <label class="form-field"><span>Municipality</span><input class="form-control" readonly value="Cainta"></label>
          <label class="form-field"><span>Province</span><input class="form-control" readonly value="Rizal"></label>
          <label class="form-field full"><span>Emergency contact name and phone</span><input class="form-control" name="emergencyContact" maxlength="150" value="${escapeHTML(profile.emergencyContact)}"></label>
          <fieldset class="resident-needs-fieldset form-field full"><legend>Household priority assistance needs</legend><p class="form-help">Select categories present in your household. Avoid entering detailed diagnoses.</p><div class="resident-checkbox-grid">${needs.map(need => `<label><input type="checkbox" name="specialNeeds" value="${escapeHTML(need)}"${profile.specialNeeds.includes(need) ? " checked" : ""}> ${escapeHTML(need)}</label>`).join("")}</div></fieldset>
          <label class="form-field full"><span>Assistance notes (minimum necessary information)</span><textarea class="form-control" name="assistanceNotes" maxlength="300" rows="3" placeholder="Optional practical assistance information">${escapeHTML(profile.assistanceNotes)}</textarea></label>
          <div class="resident-form-actions full"><span class="form-help">Your municipal classification is assigned by an Admin and cannot be changed here.</span><button class="button button-primary" type="submit">Save household profile</button></div>
        </form>
      </section>
      <section class="content-grid resident-safety-grid">
        <article class="panel"><div class="panel-header"><div><p class="eyebrow">FAMILY EMERGENCY PLAN</p><h2>Go-Bag &amp; safety checklist</h2></div><span class="badge badge-blue">${profile.checklist.length} / ${householdChecklistItems.length} ready</span></div><div class="resident-checklist">${householdChecklistItems.map(([id, label]) => `<label><input type="checkbox" data-household-check="${id}"${profile.checklist.includes(id) ? " checked" : ""}> <span>${escapeHTML(label)}</span></label>`).join("")}</div><p class="panel-note">Checklist updates are saved to your resident household profile.</p></article>
        <article class="panel"><div class="panel-header"><div><p class="eyebrow">MUNICIPAL SAFETY STATUS</p><h2>Resident check-in</h2></div>${checkin ? badge(checkin.status) : badge("No check-in")}</div><p>Share your household's current status during a drill or emergency. Only your latest status is shown here.</p><form data-resident-checkin-form class="resident-checkin-form"><label class="form-field"><span>Current household status</span><select class="form-control" name="status" required><option value="">Choose status</option>${residentStatusOptions.map(value => `<option${checkin?.status === value ? " selected" : ""}>${value}</option>`).join("")}</select></label><button class="button button-primary" type="submit">Report status</button></form>${checkin ? `<p class="form-help">Last reported ${formatDate(String(checkin.updatedAt || "").slice(0, 10))} ${escapeHTML(String(checkin.updatedAt || "").slice(11, 16))}.</p>` : ""}<p class="panel-note">This status does not alert a dispatcher or replace calling emergency services. Do not rely on it for urgent rescue requests.</p></article>
      </section>
      <section class="content-grid resident-emergency-grid">
        <article class="panel"><div class="panel-header"><div><p class="eyebrow">EMERGENCY CONTACTS</p><h2>Call for help</h2></div></div><a class="emergency-hotline-card" href="tel:911"><strong>911</strong><span>Unified emergency hotline · immediate danger or urgent assistance</span><span class="button button-primary">Call 911</span></a><p class="panel-note">Municipal and agency-specific BFP / PNP hotlines are not configured in this workspace. Verify local contact numbers from official Cainta sources before relying on them.</p></article>
        <article class="panel"><div class="panel-header"><div><p class="eyebrow">EVACUATION MAP</p><h2>Find nearby evacuation locations</h2></div></div><p>Open a map search for evacuation centers in Cainta. Your saved home address is not included in the search.</p><a class="button button-secondary" href="https://www.google.com/maps/search/?api=1&amp;query=Cainta+Rizal+evacuation+center" target="_blank" rel="noopener noreferrer">Search Cainta evacuation centers ↗</a><p class="panel-note">Confirm the active evacuation site and route with official municipal advisories.</p></article>
      </section>`;
  }
  function residentCertificateRecords() {
    const passingScore = Number(data.evaluationSettings[0]?.passingScore) || 80;
    return userSessionRecords().filter(enrollment => {
      const program = byId("programs", enrollment.programId);
      if (enrollment.status !== "Confirmed" || !residentAttendedSession(enrollment) ||
          program?.status !== "Completed" || !program.instructorId) return false;
      const evaluation = userEvaluationRecords().find(item => item.participantId === enrollment.id);
      const feedback = data.trainingFeedback.find(item =>
        item.programId === program.id && item.participantId === enrollment.id && item.userId === currentProfile.id
      );
      return evaluation && averageScore(evaluation) >= passingScore && feedback;
    }).map(enrollment => {
      const program = byId("programs", enrollment.programId);
      const evaluation = userEvaluationRecords().find(item => item.participantId === enrollment.id);
      const reference = `CAINTA-${String(enrollment.id).replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase()}`;
      return { enrollment, program, evaluation, reference };
    });
  }
  function renderResidentCertificates() {
    const certificates = residentCertificateRecords();
    const profile = residentProfileDefaults();
    const passedDrills = userEvaluationRecords().filter(item => averageScore(item) >= (Number(data.evaluationSettings[0]?.passingScore) || 80)).length;
    const badges = [
      ...profile.completedLessons.map(id => ({
        title: ({ earthquake: "Earthquake Safety Learner", fire: "Fire Safety Learner", "flood-typhoon": "Flood & Typhoon Ready" })[id] || "Preparedness Learner",
        detail: "Completed a municipal safety lesson"
      })),
      ...(passedDrills ? [{ title: "Drill Ready", detail: `${passedDrills} passing drill evaluation${passedDrills === 1 ? "" : "s"}` }] : []),
      ...(profile.checklist.length === householdChecklistItems.length ? [{ title: "Family Preparedness", detail: "Completed the household Go-Bag checklist" }] : [])
    ];
    const cards = certificates.map(({ enrollment, program, evaluation, reference }) => `<article class="certificate-card" data-certificate>
      <p class="eyebrow">MUNICIPALITY OF CAINTA · RIZAL</p><h2>${escapeHTML(data.evaluationSettings[0]?.certificateTitle || "Certificate of Completion")}</h2>
      <p>This certifies that</p><strong class="certificate-recipient">${escapeHTML(profile.name || currentProfile.full_name || currentProfile.email)}</strong>
      <p>successfully completed <strong>${escapeHTML(program.title)}</strong></p><p>Drill score: <strong>${averageScore(evaluation)}%</strong> · ${formatDate(program.date)}</p>
      <p class="certificate-reference">Certificate reference: <strong>${escapeHTML(reference)}</strong></p>
      <div class="certificate-actions"><button class="button button-primary" data-action="print-certificate" data-reference="${escapeHTML(reference)}">Print / Save PDF</button><button class="button button-secondary" data-action="share-certificate" data-reference="${escapeHTML(reference)}">Share certificate</button></div>
      <p class="panel-note">This printable certificate is generated in your browser. Email delivery and QR-code verification are not configured; the reference is not a public verification link.</p>
    </article>`).join("");
    content.innerHTML = `${pageHeader("RESIDENT · ACHIEVEMENTS", "My Certificates", "Track earned preparedness badges and certificates after completing and passing a drill and submitting its instructor feedback.")}
      <section class="panel"><div class="panel-header"><div><p class="eyebrow">DIGITAL BADGES</p><h2>Preparedness achievements</h2></div><span class="badge badge-blue">${badges.length} unlocked</span></div><div class="resident-badge-grid">${badges.map(item => `<article class="resident-badge"><span aria-hidden="true">✓</span><div><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.detail)}</small></div></article>`).join("") || `<div class="empty-state"><strong>No badges unlocked yet</strong>Complete a lesson, pass a drill evaluation, or finish your household checklist to earn a badge.</div>`}</div></section>
      <section class="certificate-list">${cards || `<div class="panel empty-state"><strong>No certificates available yet</strong>Complete a confirmed training session, pass its evaluation, and submit your instructor rating from My Sessions.</div>`}</section>`;
  }
  async function saveResidentHousehold(form) {
    const formData = new FormData(form);
    const existing = residentHousehold();
    const age = Number(formData.get("age"));
    const householdMembers = Number(formData.get("householdMembers"));
    if (!Number.isInteger(age) || age < 1 || age > 120 ||
        !Number.isInteger(householdMembers) || householdMembers < 1 || householdMembers > 30) {
      showToast("Enter a valid age and household size.", true);
      return;
    }
    const previousData = clone(data);
    const profile = {
      ...(existing || {}),
      id: currentProfile.id,
      userId: currentProfile.id,
      name: String(formData.get("name") || "").trim(),
      age,
      gender: String(formData.get("gender") || ""),
      phone: String(formData.get("phone") || "").trim(),
      email: currentProfile.email,
      address: String(formData.get("address") || "").trim(),
      barangay: String(formData.get("barangay") || ""),
      zone: String(formData.get("zone") || "").trim(),
      municipality: "Cainta",
      province: "Rizal",
      householdMembers,
      specialNeeds: formData.getAll("specialNeeds"),
      assistanceNotes: String(formData.get("assistanceNotes") || "").trim(),
      emergencyContact: String(formData.get("emergencyContact") || "").trim(),
      checklist: Array.isArray(existing?.checklist) ? existing.checklist : [],
      completedLessons: Array.isArray(existing?.completedLessons) ? existing.completedLessons : [],
      participantType: userSessionRecords().find(item => item.participantType)?.participantType || "Resident",
      updatedAt: new Date().toISOString()
    };
    const index = data.residentHouseholds.findIndex(item => item.id === currentProfile.id);
    if (index >= 0) data.residentHouseholds[index] = profile;
    else data.residentHouseholds.push(profile);
    try {
      await saveData(previousData);
      render();
      showToast("Household profile saved.");
    } catch (error) {
      data = previousData;
      render();
      console.error("Unable to save resident household profile:", error);
      showToast(`Could not save your household profile: ${error.message}`, true);
    }
  }
  async function saveResidentChecklist() {
    const previousData = clone(data);
    const existing = residentHousehold();
    const profile = residentProfileDefaults();
    profile.checklist = queuedResidentChecklist || [];
    profile.updatedAt = new Date().toISOString();
    const index = data.residentHouseholds.findIndex(item => item.id === currentProfile.id);
    if (index >= 0) data.residentHouseholds[index] = { ...existing, ...profile };
    else data.residentHouseholds.push(profile);
    try {
      await saveData(previousData);
      const count = profile.checklist.length;
      const progressBadge = content.querySelector(".resident-safety-grid .panel .badge");
      if (progressBadge) progressBadge.textContent = `${count} / ${householdChecklistItems.length} ready`;
      showToast(`Go-Bag checklist saved: ${count} of ${householdChecklistItems.length} items ready.`);
    } catch (error) {
      data = previousData;
      render();
      console.error("Unable to save resident preparedness checklist:", error);
      showToast(`Could not save your checklist: ${error.message}`, true);
    }
  }
  async function saveResidentCheckin(form) {
    const status = String(new FormData(form).get("status") || "");
    if (!residentStatusOptions.includes(status)) {
      showToast("Select a valid household safety status.", true);
      return;
    }
    const previousData = clone(data);
    const record = {
      id: currentProfile.id,
      userId: currentProfile.id,
      status,
      updatedAt: new Date().toISOString()
    };
    const index = data.residentCheckins.findIndex(item => item.id === currentProfile.id);
    if (index >= 0) data.residentCheckins[index] = record;
    else data.residentCheckins.push(record);
    try {
      await saveData(previousData);
      render();
      showToast(workspaceOffline || !navigator.onLine
        ? `Household status saved on this device: ${status}. It will sync when your connection returns.`
        : `Household status recorded: ${status}. This does not notify emergency dispatch.`);
    } catch (error) {
      data = previousData;
      render();
      console.error("Unable to save resident safety status:", error);
      showToast(`Could not record your safety status: ${error.message}`, true);
    }
  }
  async function completeResidentLesson(lessonId) {
    if (!residentLessonIds.includes(lessonId)) return;
    const previousData = clone(data);
    const profile = residentProfileDefaults();
    profile.completedLessons = [...new Set([...profile.completedLessons, lessonId])];
    profile.updatedAt = new Date().toISOString();
    const index = data.residentHouseholds.findIndex(item => item.id === currentProfile.id);
    if (index >= 0) data.residentHouseholds[index] = { ...data.residentHouseholds[index], ...profile };
    else data.residentHouseholds.push(profile);
    try {
      await saveData(previousData);
      render();
      showToast("Lesson marked complete. Your preparedness badge has been updated.");
    } catch (error) {
      data = previousData;
      render();
      console.error("Unable to save resident lesson completion:", error);
      showToast(`Could not update lesson progress: ${error.message}`, true);
    }
  }
  function scenarioDecisionWindowSeconds(scenario) {
    const seconds = Number(scenario?.decisionWindowSeconds);
    return Number.isInteger(seconds) && seconds >= 5 && seconds <= 300 ? seconds : 30;
  }
  function appendKabalikatMessage(role, text) {
    if (!kabalikatConversation) return null;
    const bubble = document.createElement("article");
    bubble.className = `kabalikat-message kabalikat-message-${role}`;
    const label = document.createElement("span");
    label.className = "kabalikat-message-label";
    label.textContent = role === "user"
      ? "You"
      : "KABALIKAT AI";
    const copy = document.createElement("p");
    copy.textContent = text;
    bubble.append(label, copy);
    kabalikatConversation.append(bubble);
    kabalikatConversation.scrollTop = kabalikatConversation.scrollHeight;
    return bubble;
  }
  function appendPersonalAnalyticsCharts(bubble, analytics) {
    if (!bubble || !analytics || !analytics.assessmentCount || !Array.isArray(analytics.trend) || !analytics.trend.length) return;
    const language = currentKabalikatLanguage();
    const labels = language === "fil"
      ? { trend: "Pagbabago ng mga score kada simulation", gaps: "Mga dapat pang sanayin", readiness: "Mga antas ng kahandaan", hazards: "Average na score ayon sa sakuna", accuracy: "Katumpakan", response: "Bilis ng pagtugon", procedure: "Pagsunod sa proseso", overall: "Kabuuan", readinessNames: ["Kailangan pang pagbutihin", "May kakayahan", "Handa sa sakuna"], gapNames: ["Katumpakan ng desisyon", "Bilis ng pagtugon", "Pagsunod sa proseso"] }
      : { trend: "Scores across simulations", gaps: "Areas to practice", readiness: "Readiness classifications", hazards: "Average score by hazard", accuracy: "Accuracy", response: "Response", procedure: "Procedure", overall: "Overall", readinessNames: ["Need Improvement", "Competent", "Disaster-Ready"], gapNames: ["Decision accuracy", "Response time", "Procedural adherence"] };
    const svgNS = "http://www.w3.org/2000/svg";
    const makeSvg = (name, attributes) => {
      const element = document.createElementNS(svgNS, name);
      Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, String(value)));
      return element;
    };
    const addFigure = (title, description, draw) => {
      const figure = document.createElement("figure");
      figure.className = "kabalikat-analytics-figure";
      const caption = document.createElement("figcaption");
      caption.textContent = title;
      const svg = makeSvg("svg", { viewBox: "0 0 360 220", role: "img", "aria-label": description, focusable: "false" });
      draw(svg);
      figure.append(caption, svg);
      bubble.append(figure);
    };
    const addText = (svg, x, y, text, anchor) => {
      const element = makeSvg("text", { x, y, "text-anchor": anchor || "start" });
      element.textContent = text;
      svg.append(element);
    };
    const colors = { accuracy: "#3178c6", response: "#b36a00", procedure: "#2b9676", overall: "#8b63bd" };
    const series = [
      { key: "accuracy", label: labels.accuracy, color: colors.accuracy },
      { key: "response", label: labels.response, color: colors.response },
      { key: "procedure", label: labels.procedure, color: colors.procedure },
      { key: "overall", label: labels.overall, color: colors.overall },
    ];
    const chartPoints = analytics.trend.slice(-12);
    const trendDescription = chartPoints.map(point =>
      `${point.date}: ${labels.accuracy} ${point.accuracy}, ${labels.response} ${point.response}, ${labels.procedure} ${point.procedure ?? "—"}, ${labels.overall} ${point.overall}`
    ).join("; ");
    addFigure(labels.trend, `${labels.trend}, 0–100. ${trendDescription}`, svg => {
      const plot = { left: 34, right: 350, top: 12, bottom: 157 };
      for (let score = 0; score <= 100; score += 25) {
        const y = plot.bottom - score / 100 * (plot.bottom - plot.top);
        svg.append(makeSvg("line", { x1: plot.left, y1: y, x2: plot.right, y2: y, class: "kabalikat-chart-grid" }));
        addText(svg, plot.left - 6, y + 3, `${score}`, "end");
      }
      const points = chartPoints;
      const dateLabel = point => {
        const date = new Date(point.date);
        return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(language === "fil" ? "fil-PH" : "en", { month: "short", day: "numeric" }).format(date);
      };
      [0, Math.floor((points.length - 1) / 2), points.length - 1].filter((index, position, indexes) => indexes.indexOf(index) === position).forEach(index => {
        const x = points.length === 1 ? (plot.left + plot.right) / 2 : plot.left + index / (points.length - 1) * (plot.right - plot.left);
        addText(svg, x, 171, dateLabel(points[index]), index === 0 ? "start" : index === points.length - 1 ? "end" : "middle");
      });
      series.forEach(item => {
        const valid = points.map((point, index) => {
          const value = point[item.key] == null ? NaN : Number(point[item.key]);
          return Number.isFinite(value) ? { index, value: Math.max(0, Math.min(100, value)) } : null;
        }).filter(Boolean);
        if (!valid.length) return;
        const x = index => points.length === 1 ? (plot.left + plot.right) / 2 : plot.left + index / (points.length - 1) * (plot.right - plot.left);
        const y = value => plot.bottom - value / 100 * (plot.bottom - plot.top);
        let path = "";
        let previousIndex = -2;
        valid.forEach(point => {
          path += `${point.index === previousIndex + 1 ? "L" : "M"}${x(point.index)},${y(point.value)}`;
          previousIndex = point.index;
        });
        svg.append(makeSvg("path", { d: path, fill: "none", stroke: item.color, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
        valid.forEach(point => svg.append(makeSvg("circle", { cx: x(point.index), cy: y(point.value), r: 3, fill: item.color })));
      });
      series.forEach((item, index) => {
        const x = 35 + (index % 2) * 157;
        const y = 190 + Math.floor(index / 2) * 15;
        svg.append(makeSvg("line", { x1: x, y1: y - 3, x2: x + 13, y2: y - 3, stroke: item.color, "stroke-width": 2.5 }));
        addText(svg, x + 17, y, item.label);
      });
    });
    const addBarChart = (title, data, valueKey, emptyLabel) => {
      if (!Array.isArray(data) || !data.length) return;
      addFigure(title, `${title}: ${data.map(item => `${item.label}, ${item[valueKey]}`).join("; ")}`, svg => {
        const top = 14;
        const rowHeight = Math.min(34, 160 / data.length);
        const max = Math.max(1, ...data.map(item => Number(item[valueKey]) || 0));
        data.slice(0, 5).forEach((item, index) => {
          const y = top + index * rowHeight;
          const label = String(item.label || emptyLabel).slice(0, 28);
          const value = Math.max(0, Number(item[valueKey]) || 0);
          addText(svg, 3, y + 10, label);
          svg.append(makeSvg("rect", { x: 138, y, width: 190 * value / max, height: 13, rx: 5, class: "kabalikat-chart-bar" }));
          addText(svg, 335, y + 10, String(value), "end");
        });
      });
    };
    const gapData = Array.isArray(analytics.gaps) && analytics.gaps.length
      ? analytics.gaps
      : [{ label: language === "fil" ? "Walang naitalang gap" : "No gaps recorded", count: 0 }];
    addBarChart(labels.gaps, gapData.map(gap => ({
      ...gap,
      label: labels.gapNames[["Decision accuracy", "Response time", "Procedural adherence"].indexOf(gap.label)] || gap.label,
    })), "count", "—");
    addBarChart(labels.readiness, (Array.isArray(analytics.readinessCounts) ? analytics.readinessCounts : []).map((entry, index) => ({
      ...entry,
      label: labels.readinessNames[index] || entry.label,
    })), "count", "—");
    addBarChart(labels.hazards, (Array.isArray(analytics.hazards) ? analytics.hazards : []).map(hazard => ({ label: hazard.label, score: hazard.average })), "score", "—");
    kabalikatConversation.scrollTop = kabalikatConversation.scrollHeight;
  }
  function appendKabalikatTyping() {
    if (!kabalikatConversation) return null;
    const bubble = document.createElement("article");
    bubble.className = "kabalikat-message kabalikat-message-assistant kabalikat-typing";
    bubble.setAttribute("aria-label", "KABALIKAT AI is responding");
    bubble.innerHTML = '<span class="kabalikat-message-label">KABALIKAT AI</span><span class="kabalikat-typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
    kabalikatConversation.append(bubble);
    kabalikatConversation.scrollTop = kabalikatConversation.scrollHeight;
    return bubble;
  }
  async function askKabalikatAssistant(form) {
    const submit = form.querySelector("button[type='submit']");
    const question = String(new FormData(form).get("question") || "").trim();
    if (!submit || !question) return;
    const language = currentKabalikatLanguage();
    const copy = kabalikatLanguageCopy[language];
    appendKabalikatMessage("user", question);
    kabalikatSuggestions?.classList.add("has-chat");
    const typing = appendKabalikatTyping();
    kabalikatChatQuestion.value = "";
    submit.disabled = true;
    try {
      const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (sessionError || !accessToken) {
        throw new Error("Your One Cainta session expired. Sign in again before using KABALIKAT AI.");
      }
      const response = await fetch(`${DEFAULT_CONFIG.url}/functions/v1/kabalikat-ai`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": DEFAULT_CONFIG.anonKey,
          "Authorization": `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ action: "chat", question, language: "auto" }),
      });
      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      if (!response.ok || result?.error || !result?.answer) {
        throw new Error(result?.error || `KABALIKAT AI returned HTTP ${response.status}.`);
      }
      typing?.remove();
      const message = appendKabalikatMessage("assistant", `${result.answer}${result.notice ? `\n\n${result.notice}` : ""}`);
      if (result.source === "own-account-analytics") appendPersonalAnalyticsCharts(message, result.analytics);
    } catch (error) {
      console.error("KABALIKAT AI could not answer the resident question:", error);
      typing?.remove();
      appendKabalikatMessage("assistant", `${copy.errorPrefix}${error.message}`);
      showToast(`${copy.errorToastPrefix}${error.message}`, true);
    } finally {
      submit.disabled = false;
    }
  }
  let residentScenarioTimer = null;
  let residentChecklistSaveTimer = null;
  let queuedResidentChecklist = null;
  function startResidentScenario(scenario, card) {
    if (residentScenarioTimer) window.clearInterval(residentScenarioTimer);
    const durationSeconds = scenarioDecisionWindowSeconds(scenario);
    const startedAt = Date.now();
    const timerLabel = card.querySelector("[data-simulation-countdown]");
    const eventLog = card.querySelector("[data-simulation-events]");
    const decision = card.querySelector(".simulation-decision");
    const decisionButtons = [...card.querySelectorAll("[data-action='answer-scenario']")];
    const procedureButtons = [...card.querySelectorAll("[data-action='record-procedure-step']")];
    const hazard = String(scenario.hazard || "").toLowerCase();
    const isFlood = /\b(flood|typhoon|inundation)\b/.test(hazard);
    const isFire = /\b(fire|smoke)\b/.test(hazard);
    const isEarthquake = /\b(earthquake|seismic)\b/.test(hazard);
    const triggerTimes = [5 / 30, 13 / 30, 21 / 30]
      .map((fraction, index) => Math.min(durationSeconds - 1, Math.max(index + 1, Math.round(durationSeconds * fraction))));
    const firstEvent = scenario.occurrenceTime === "Night"
      ? "Event trigger: visibility is reduced. Stay with your group and follow the exercise facilitator's instructions."
      : isFlood
        ? "Event trigger: water levels are rising. Do not enter floodwater; follow the official evacuation instruction."
        : isFire
          ? "Event trigger: smoke is spreading. Do not enter a smoke-filled area; follow the safe exit plan and facilitator's instructions."
          : isEarthquake
            ? "Event trigger: an aftershock is reported. Protect yourself and wait for the facilitator's all-clear before moving."
            : "Event trigger: conditions have changed. Pause and reassess scene safety before acting.";
    const triggers = [
      { at: triggerTimes[0], text: firstEvent },
      { at: triggerTimes[1], text: isFlood ? "Event trigger: water levels are rising. Stay away from floodwater and follow the designated evacuation instruction." : "Event trigger: the primary route is blocked. Re-check the approved alternate route." },
      { at: triggerTimes[2], text: "Event trigger: a household member requests assistance. Follow the exercise assistance plan and notify the facilitator." }
    ];
    let nextTrigger = 0;
    if (decision) {
      decision.dataset.simulationStartedAt = String(startedAt);
      decision.dataset.procedureSequence = "[]";
    }
    if (eventLog) eventLog.textContent = `Simulation started: ${scenario.title}. This is a practice exercise, not an actual emergency alert.`;
    decisionButtons.forEach(button => { button.disabled = false; });
    procedureButtons.forEach(button => { button.disabled = false; });
    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, durationSeconds - elapsed);
      if (timerLabel) timerLabel.textContent = `Decision window: ${remaining}s`;
      while (nextTrigger < triggers.length && elapsed >= triggers[nextTrigger].at) {
        if (eventLog) eventLog.textContent = triggers[nextTrigger].text;
        nextTrigger += 1;
      }
      if (!remaining) {
        window.clearInterval(residentScenarioTimer);
        residentScenarioTimer = null;
        decisionButtons.forEach(button => { button.disabled = true; });
        procedureButtons.forEach(button => { button.disabled = true; });
        if (eventLog) eventLog.textContent = "Decision window ended. Restart the scenario to practice again.";
      }
    };
    tick();
    residentScenarioTimer = window.setInterval(tick, 250);
  }
  async function saveResidentAIAssessment(scenario, selectedOption, responseTimeSeconds, decision, feedback) {
    if (currentProfile?.role !== "user" || !supabaseClient) return;
    const completedStepIndexes = String(decision.dataset.procedureSequence || "")
      .split(",").filter(Boolean).map(Number);
    const { data: result, error } = await supabaseClient.functions.invoke("kabalikat-ai", {
      body: {
        action: "assess",
        scenarioId: scenario.id,
        selectedOption,
        responseTimeSeconds,
        completedStepIndexes
      }
    });
    if (error || result?.error || !result?.assessment) {
      const message = error?.message || result?.error || "The assessment was not saved.";
      console.error("Unable to save KABALIKAT assessment:", error || result?.error);
      feedback.textContent += ` KABALIKAT assessment could not be saved: ${message}`;
      showToast(`KABALIKAT assessment failed: ${message}`, true);
      return;
    }
    const assessment = { ...result.assessment, resident_id: currentProfile.id };
    data.aiAssessments = [assessment, ...data.aiAssessments.filter(item => item.id !== assessment.id)];
    const procedural = assessment.procedural_score == null
      ? "Procedural adherence was not scored because this scenario has no scoring steps."
      : `Procedural adherence ${assessment.procedural_score}/100.`;
    feedback.textContent += ` KABALIKAT rubric: ${assessment.final_score}/100 — ${assessment.readiness_class}. Accuracy ${assessment.accuracy_score}/100; response ${assessment.response_score}/100; ${procedural} ${assessment.feedback}`;
    if (aiAssessmentsUnavailable) {
      aiAssessmentsUnavailable = false;
    }
  }
  function printResidentCertificate(reference) {
    const certificate = residentCertificateRecords().find(item => item.reference === reference);
    if (!certificate) {
      showToast("This certificate is no longer eligible. Complete the evaluation and session feedback first.", true);
      return;
    }
    const profile = residentProfileDefaults();
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      showToast("Allow pop-ups to print or save your certificate as PDF.", true);
      return;
    }
    printWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHTML(data.evaluationSettings[0]?.certificateTitle || "Certificate of Completion")}</title><style>body{font-family:Georgia,serif;color:#183748;margin:0;padding:48px}.certificate{border:10px double #176d78;min-height:75vh;padding:48px;text-align:center;display:flex;flex-direction:column;justify-content:center}.eyebrow{letter-spacing:.18em;font:700 12px Arial,sans-serif}.name{font-size:38px;border-bottom:1px solid #176d78;padding:15px}.title{font-size:30px}.ref{font:14px Arial,sans-serif;margin-top:35px}@media print{body{padding:0}}</style></head><body><main class="certificate"><p class="eyebrow">MUNICIPALITY OF CAINTA · RIZAL</p><h1 class="title">${escapeHTML(data.evaluationSettings[0]?.certificateTitle || "Certificate of Completion")}</h1><p>This certifies that</p><strong class="name">${escapeHTML(profile.name || currentProfile.full_name || currentProfile.email)}</strong><p>successfully completed <strong>${escapeHTML(certificate.program.title)}</strong></p><p>with a passing score of <strong>${averageScore(certificate.evaluation)}%</strong> on ${formatDate(certificate.program.date)}.</p><p class="ref">Certificate reference: ${escapeHTML(reference)}<br>Verify with the Municipality of Cainta. QR validation is not enabled.</p></main><script>window.addEventListener("load",()=>window.print())<\/script></body></html>`);
    printWindow.document.close();
  }
  function printResidentFamilyPlan() {
    const profile = residentProfileDefaults();
    const checkin = residentCheckin();
    const checklist = householdChecklistItems.map(([id, label]) =>
      `<li>${profile.checklist.includes(id) ? "☑" : "☐"} ${escapeHTML(label)}</li>`
    ).join("");
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      showToast("Allow pop-ups to print or save your family emergency plan as PDF.", true);
      return;
    }
    printWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cainta Family Emergency Plan</title><style>body{font:16px Arial,sans-serif;color:#19394a;margin:32px;line-height:1.55}h1,h2{color:#176d78}.plan{max-width:760px;margin:auto}.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px}.panel{border:1px solid #cbd9dc;padding:18px;margin:18px 0;border-radius:8px}li{margin:8px 0}@media print{body{margin:12mm}}</style></head><body><main class="plan"><h1>Family Emergency Plan</h1><p>Municipality of Cainta, Rizal · Keep a printed copy in your go-bag.</p><section class="panel"><h2>Household details</h2><div class="meta"><span>Name: ${escapeHTML(profile.name || "Not recorded")}</span><span>Household members: ${escapeHTML(profile.householdMembers)}</span><span>Address: ${escapeHTML(profile.address || "Not recorded")}</span><span>Barangay: ${escapeHTML(profile.barangay || "Not recorded")}</span><span>Zone: ${escapeHTML(profile.zone || "Not recorded")}</span><span>Contact: ${escapeHTML(profile.phone || "Not recorded")}</span><span>Emergency contact: ${escapeHTML(profile.emergencyContact || "Not recorded")}</span><span>Priority needs: ${escapeHTML(profile.specialNeeds.join(", ") || "None recorded")}</span></div></section><section class="panel"><h2>Go-Bag &amp; safety checklist</h2><ul>${checklist}</ul></section><section class="panel"><h2>Emergency actions</h2><p>Meet at a safe place outside the home: ______________________________</p><p>Alternate family meeting point: ____________________________________</p><p>Call 911 for urgent life-threatening emergencies. Follow official Cainta advisories and never enter floodwater.</p><p>Latest app status: ${escapeHTML(checkin?.status || "Not reported")}</p></section></main><script>window.addEventListener("load",()=>window.print())<\/script></body></html>`);
    printWindow.document.close();
  }
  const instructorRubricFields = [
    { key: "preparedness", label: "Preparedness" },
    { key: "response", label: "Response" },
    { key: "teamwork", label: "Teamwork" },
    { key: "safety", label: "Safety" },
    { key: "accuracy", label: "Protocol accuracy" }
  ];
  function evaluationRubricValues(evaluation) {
    return instructorRubricFields.map(field => Number(evaluation[field.key]))
      .filter(score => Number.isFinite(score) && score >= 1 && score <= 5);
  }
  function evaluationRubricAverage(evaluation) {
    const scores = evaluationRubricValues(evaluation);
    return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
  }
  function guestLessonIsComplete(lessonId) {
    return data.guestLearningProgress.some(progress => progress.userId === currentProfile?.id && progress.lessonId === lessonId);
  }
  async function reloadWorkspaceData() {
    if (!currentProfile || !supabaseClient || workspaceOffline) {
      throw new Error("Reconnect to the internet to update guest workspace information.");
    }
    data = workspaceDataForRole(currentProfile, await fetchWorkspaceRecords());
    await saveWorkspaceSnapshot();
    render();
  }
  async function applyForGuestProgram(programId) {
    if (!isGuest() || !data.programs.some(program => program.id === programId && program.guestAccess === true)) {
      showToast("This program is not available for Guest applications.", true);
      return;
    }
    try {
      const { error } = await supabaseClient.rpc("apply_for_guest_program", { p_program_id: programId });
      if (error) throw error;
      await reloadWorkspaceData();
      showToast("Your Guest application was submitted for organizer review.");
    } catch (error) {
      console.error("Unable to submit Guest program application:", error);
      showToast(`Application could not be submitted: ${error.message}`, true);
    }
  }
  async function completeGuestLesson(lessonId) {
    if (!isGuest() || !guestLessonIds.includes(lessonId) || guestLessonIsComplete(lessonId)) return;
    try {
      const { error } = await supabaseClient.rpc("complete_guest_lesson", { p_lesson_id: lessonId });
      if (error) throw error;
      data.guestLearningProgress.push({ userId: currentProfile.id, lessonId, completedAt: new Date().toISOString() });
      render();
      showToast("Lesson completion saved to your Guest account.");
    } catch (error) {
      console.error("Unable to save Guest lesson progress:", error);
      showToast(`Lesson progress could not be saved: ${error.message}`, true);
    }
  }
  async function submitGuestSimulation(form) {
    if (!isGuest() || !form) return;
    const scenario = data.scenarios.find(item => item.id === form.dataset.scenarioId);
    const program = data.programs.find(item => item.id === form.dataset.programId);
    const startedAt = Number(form.dataset.startedAt);
    const selectedOption = String(form.querySelector("[name='selectedOption']")?.value || "");
    if (!scenario || !program || !startedAt || !selectedOption) {
      showToast("Start the approved simulation and select a decision before submitting.", true);
      return;
    }
    const responseTimeSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const procedureSequence = String(form.dataset.procedureSequence || "").split(",").filter(Boolean);
    try {
      const { error } = await supabaseClient.rpc("submit_guest_drill", {
        p_program_id: program.id,
        p_scenario_id: scenario.id,
        p_selected_option: selectedOption,
        p_response_time_seconds: responseTimeSeconds,
        p_procedure_sequence: procedureSequence
      });
      if (error) throw error;
      await reloadWorkspaceData();
      showToast("Your simulation result was scored and saved to your Guest account.");
    } catch (error) {
      console.error("Unable to save Guest simulation result:", error);
      showToast(`Simulation result could not be saved: ${error.message}`, true);
    }
  }
  async function reviewGuestApplication(applicationId, status) {
    if (!["admin", "staff"].includes(currentProfile?.role) || !["approved", "rejected"].includes(status)) {
      showToast("Only an Admin or the assigned instructor can review Guest applications.", true);
      return;
    }
    const application = data.guestApplications.find(item => item.id === applicationId);
    if (!application) return;
    const reviewNote = window.prompt(`${status === "approved" ? "Approval" : "Rejection"} note (optional):`, application.reviewNote || "");
    if (reviewNote === null) return;
    try {
      const { error } = await supabaseClient.rpc("review_guest_application", {
        p_application_id: applicationId,
        p_status: status,
        p_review_note: reviewNote.trim()
      });
      if (error) throw error;
      await reloadWorkspaceData();
      showToast(`Guest application ${status}.`);
    } catch (error) {
      console.error("Unable to review Guest application:", error);
      showToast(`Application could not be reviewed: ${error.message}`, true);
    }
  }
  async function issueGuestCertificate(applicationId) {
    if (!["admin", "staff"].includes(currentProfile?.role)) return;
    try {
      const { data: certificate, error } = await supabaseClient.rpc("issue_guest_certificate", {
        p_application_id: applicationId
      });
      if (error) throw error;
      const verificationCode = Array.isArray(certificate) ? certificate[0]?.verification_code : null;
      if (!verificationCode) throw new Error("The certificate was issued, but its verification code was not returned.");
      await reloadWorkspaceData();
      showToast(`Guest certificate issued. Verification code: ${verificationCode}`);
    } catch (error) {
      console.error("Unable to issue Guest certificate:", error);
      showToast(`Certificate could not be issued: ${error.message}`, true);
    }
  }
  function printGuestCertificate(verificationCode) {
    const certificate = data.guestCertificates.find(item => item.verificationCode === verificationCode);
    if (!certificate || certificate.userId !== currentProfile?.id) {
      showToast("This Guest certificate is not available to your account.", true);
      return;
    }
    const verifyUrl = `${window.location.origin}/?verifyGuestCertificate=${encodeURIComponent(verificationCode)}`;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      showToast("Allow pop-ups to print or save your Guest certificate as PDF.", true);
      return;
    }
    let qrDataUrl = "";
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(verifyUrl);
      qr.make();
      qrDataUrl = qr.createDataURL(5, 8);
    } catch (error) {
      console.error("Unable to generate the Guest certificate QR code:", error);
      showToast("The certificate will print with its verification link, but the QR code could not be generated.", true);
    }
    printWindow.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Guest Participation Certificate</title><style>body{font-family:Georgia,serif;color:#183748;margin:0;padding:48px}.certificate{border:10px double #176d78;min-height:75vh;padding:48px;text-align:center;display:flex;flex-direction:column;justify-content:center}.eyebrow{letter-spacing:.18em;font:700 12px Arial,sans-serif}.name{font-size:38px;border-bottom:1px solid #176d78;padding:15px}.title{font-size:30px}.ref{font:13px Arial,sans-serif;margin-top:18px;overflow-wrap:anywhere}.verification-qr{width:128px;height:128px;margin:0 auto}@media print{body{padding:0}}</style></head><body><main class="certificate"><p class="eyebrow">MUNICIPALITY OF CAINTA · RIZAL</p><h1 class="title">Certificate of Participation</h1><p>This certifies that</p><strong class="name">${escapeHTML(certificate.fullName)}</strong><p>successfully completed <strong>${escapeHTML(byId("programs", certificate.programId)?.title || "a Guest training program")}</strong> as a <strong>Guest Participant / Non-Resident</strong>.</p><p>This certificate records participation only and is not proof of residency or Barangay membership.</p>${qrDataUrl ? `<img class="verification-qr" src="${escapeHTML(qrDataUrl)}" alt="QR code to verify this Guest participation certificate">` : ""}<p class="ref">Verification code: ${escapeHTML(verificationCode)}<br>Verify at: ${escapeHTML(verifyUrl)}</p></main><script>window.addEventListener("load",()=>window.print())<\/script></body></html>`);
    printWindow.document.close();
  }
  async function emailGuestCertificate(verificationCode) {
    if (!isGuest()) return;
    try {
      const { data: result, error } = await supabaseClient.functions.invoke("send-guest-certificate", {
        body: { verificationCode }
      });
      if (error) throw error;
      if (!result?.sent) throw new Error(result?.error || "The certificate email was not sent.");
      showToast(`Certificate verification details were emailed to ${currentProfile.email}.`);
    } catch (error) {
      console.error("Unable to email Guest certificate:", error);
      showToast(`Certificate email could not be sent: ${error.message}`, true);
    }
  }
  function renderGuestApplicationReviewPanel() {
    if (!["admin", "staff"].includes(currentProfile?.role)) return "";
    const rows = data.guestApplications
      .filter(application => application.status === "pending")
      .map(application => {
        const program = byId("programs", application.programId);
        const certificate = data.guestCertificates.find(item => item.userId === application.userId && item.programId === application.programId);
        const present = data.participants.some(person => person.userId === application.userId && person.programId === application.programId) &&
          data.staffActivities.some(activity => activity.operationType === "Attendance check-in" &&
            activity.status === "Present" && activity.programId === application.programId &&
            data.participants.some(person => person.id === activity.participantId && person.userId === application.userId));
        const issueAction = application.status === "approved" && program?.status === "Completed" && present && !certificate
          ? `<button class="button button-secondary" data-action="issue-guest-certificate" data-application-id="${escapeHTML(application.id)}">Issue Guest certificate</button>`
          : certificate ? `<span class="badge badge-green">Certificate issued</span>` : "";
        const lessonCount = data.guestLearningProgress.filter(progress => progress.userId === application.userId).length;
        return `<article class="staff-activity-row"><div><strong>${escapeHTML(application.fullName || "Guest participant")}</strong><span>${escapeHTML(application.email || "")} · ${escapeHTML(program?.title || "Training program")}</span></div><div>${badge(application.status)}<small>${formatDate(String(application.createdAt || "").slice(0, 10))}</small></div><p>${escapeHTML(application.reviewNote || "Awaiting organizer decision.")} · ${lessonCount}/${guestLessonIds.length} public lessons completed</p><div class="staff-operation-actions"><button class="button button-primary" data-action="review-guest-application" data-application-id="${escapeHTML(application.id)}" data-status="approved">Approve</button><button class="button button-secondary" data-action="review-guest-application" data-application-id="${escapeHTML(application.id)}" data-status="rejected">Reject</button>${issueAction}</div></article>`;
      }).join("");
    const approved = data.guestApplications.filter(application => application.status === "approved")
      .map(application => {
        const program = byId("programs", application.programId);
        const certificate = data.guestCertificates.find(item => item.userId === application.userId && item.programId === application.programId);
        const participant = data.participants.find(person => person.userId === application.userId && person.programId === application.programId);
        const present = participant && data.staffActivities.some(activity => activity.operationType === "Attendance check-in" &&
          activity.status === "Present" && activity.programId === application.programId && activity.participantId === participant.id);
        const action = program?.status === "Completed" && present && !certificate
          ? `<button class="button button-secondary" data-action="issue-guest-certificate" data-application-id="${escapeHTML(application.id)}">Issue Guest certificate</button>`
          : certificate ? `<span class="badge badge-green">Certificate issued</span>` : "";
        const lessonCount = data.guestLearningProgress.filter(progress => progress.userId === application.userId).length;
        return `<article class="staff-activity-row"><div><strong>${escapeHTML(application.fullName || "Guest participant")}</strong><span>${escapeHTML(program?.title || "Training program")} · ${lessonCount}/${guestLessonIds.length} lessons</span></div><div>${badge("Approved")}</div>${action}</article>`;
      }).join("");
    return `<section class="panel guest-application-review"><div class="panel-header"><div><p class="eyebrow">GUEST PARTICIPATION</p><h2>Application review &amp; completion</h2></div><span class="badge badge-blue">${data.guestApplications.filter(application => application.status === "pending").length} pending</span></div><p class="panel-note">Guest applications are separate from Resident registrations. Approved Guests appear in the assigned attendance roster with their Guest classification.</p>${rows || `<div class="empty-state"><strong>No Guest applications awaiting review</strong>Applications for Guest-enabled programs will appear here.</div>`}${approved ? `<div class="guest-approved-list"><h3>Approved Guests</h3>${approved}</div>` : ""}</section>`;
  }
  function renderGuestDashboard() {
    const applications = data.guestApplications;
    const upcoming = applications
      .filter(application => application.status === "approved")
      .map(application => ({ application, program: byId("programs", application.programId) }))
      .filter(item => item.program?.status === "Scheduled" && item.program.date >= todayDate())
      .sort((a, b) => a.program.date.localeCompare(b.program.date));
    const completedLessons = guestLessonIds.filter(guestLessonIsComplete).length;
    const averageScore = data.guestDrillResults.length
      ? Math.round(data.guestDrillResults.reduce((sum, result) => sum + Number(result.finalScore || 0), 0) / data.guestDrillResults.length)
      : null;
    const next = upcoming[0];
    return `<div class="role-dashboard role-dashboard-guest">${pageHeader("GUEST / NON-RESIDENT WORKSPACE", "Guest Dashboard", "Your public learning, approved programs, simulation results, and participation records.", `<button class="button button-primary" data-navigate="guest-programs">Browse Guest programs</button>`)}
      <section class="callout"><span>ⓘ</span><span>Guest access is limited to public materials and organizer-approved activities. Guest participation certificates are not proof of Cainta residency or Barangay membership.</span></section>
      <section class="stats-grid" aria-label="Guest participation overview"><article class="stat-card"><div class="stat-top"><span class="stat-label">My applications</span><span class="stat-icon">▤</span></div><p class="stat-value">${applications.length}</p><p class="stat-note">${applications.filter(application => application.status === "pending").length} awaiting review</p></article><article class="stat-card"><div class="stat-top"><span class="stat-label">Lessons completed</span><span class="stat-icon">✓</span></div><p class="stat-value">${completedLessons}/${guestLessonIds.length}</p><p class="stat-note">Flood, fire, earthquake, and typhoon</p></article><article class="stat-card"><div class="stat-top"><span class="stat-label">Simulation score</span><span class="stat-icon">◈</span></div><p class="stat-value">${averageScore === null ? "—" : `${averageScore}%`}</p><p class="stat-note">${data.guestDrillResults.length} personal result${data.guestDrillResults.length === 1 ? "" : "s"}</p></article><article class="stat-card"><div class="stat-top"><span class="stat-label">Certificates</span><span class="stat-icon">▧</span></div><p class="stat-value">${data.guestCertificates.length}</p><p class="stat-note">Issued after verified completion</p></article></section>
      <section class="content-grid"><article class="panel"><div class="panel-header"><div><p class="eyebrow">NEXT APPROVED ACTIVITY</p><h2>${escapeHTML(next?.program?.title || "No approved upcoming program")}</h2></div>${next ? badge(next.application.status) : ""}</div>${next ? `<p>${formatDate(next.program.date)}${next.program.time ? ` · ${escapeHTML(next.program.time)}` : ""} · ${escapeHTML(next.program.location)}</p><button class="button button-primary" data-navigate="guest-participation">View participation details</button>` : `<p class="panel-note">Apply to a Guest-enabled program and wait for organizer approval before joining restricted activities.</p><button class="button button-primary" data-navigate="guest-programs">Find programs</button>`}</article><article class="panel"><div class="panel-header"><div><p class="eyebrow">PUBLIC LEARNING</p><h2>Build your preparedness</h2></div><span class="badge badge-blue">${completedLessons} / ${guestLessonIds.length} lessons</span></div><p>Start with the public hazard guides. Your progress is private to your Guest account.</p><button class="button button-secondary" data-navigate="guest-learning">Continue learning</button></article></section></div>`;
  }
  function renderGuestPrograms() {
    const applicationsByProgram = new Map(data.guestApplications.map(application => [application.programId, application]));
    const programs = data.programs.filter(program => program.guestAccess === true &&
      program.status === "Scheduled" && program.date >= todayDate()).sort((a, b) => a.date.localeCompare(b.date));
    const cards = programs.map(program => {
      const application = applicationsByProgram.get(program.id);
      const action = application
        ? `<span class="badge ${application.status === "approved" ? "badge-green" : application.status === "rejected" ? "badge-red" : "badge-amber"}">${escapeHTML(application.status)}</span>`
        : `<button class="button button-primary" data-action="apply-guest-program" data-program-id="${escapeHTML(program.id)}">Apply as Guest</button>`;
      return `<article class="program-browser-card"><div class="program-browser-meta"><span class="badge badge-blue">${escapeHTML(program.disasterType || "General preparedness")}</span><span>${formatDate(program.date)}${program.time ? ` · ${escapeHTML(program.time)}` : ""}</span></div><h2>${escapeHTML(program.title)}</h2><p>${escapeHTML(program.description || program.type)}</p><div class="program-browser-location">${escapeHTML(program.location)} · ${escapeHTML(program.type)} · ${escapeHTML(program.capacity)} spaces</div><div class="staff-operation-actions">${action}</div></article>`;
    }).join("");
    const history = data.guestApplications.map(application => `<tr><td class="primary-cell">${escapeHTML(byId("programs", application.programId)?.title || "Program")}</td><td>${formatDate(String(application.createdAt || "").slice(0, 10))}</td><td>${badge(application.status)}</td><td>${escapeHTML(application.reviewNote || "No organizer note")}</td></tr>`).join("");
    content.innerHTML = `${pageHeader("GUEST PARTICIPATION", "Programs & Applications", "Apply to programs explicitly opened to Guest / Non-Resident participants. Organizer approval is required before restricted activities.")}<section class="callout"><span>ⓘ</span><span>Submitting an application does not enroll you automatically. An Admin or assigned instructor reviews it first.</span></section><section class="program-browser-grid">${cards || `<div class="panel empty-state"><strong>No Guest programs are currently open</strong>Check back when organizers publish a Guest-enabled training program.</div>`}</section><section class="panel table-panel"><div class="panel-header"><div><p class="eyebrow">YOUR APPLICATIONS</p><h2>Application status</h2></div></div><div class="table-wrap"><table><thead><tr><th>Program</th><th>Applied</th><th>Status</th><th>Organizer note</th></tr></thead><tbody>${history || emptyRow(4, "No applications yet", "Apply to a Guest-enabled program to track its status here.")}</tbody></table></div></section>`;
  }
  function renderGuestLearning() {
    const completed = guestLessonIds.filter(guestLessonIsComplete).length;
    const materialCards = data.materials.filter(material => material.published &&
      (!material.audience || ["All residents", "Other", "Guest participants", "Public"].includes(material.audience)))
      .map(material => `<article class="material-library-card"><div class="material-card-meta"><span class="badge badge-blue">${escapeHTML(material.materialType)}</span><span>${escapeHTML(material.disasterType || "Preparedness")}</span></div><h3>${escapeHTML(material.title)}</h3><p>${escapeHTML(material.description || "Public preparedness material")}</p>${material.storagePath ? `<button class="button button-secondary" data-action="open-material" data-path="${escapeHTML(material.storagePath)}">Open material ↗</button>` : material.url ? `<a class="button button-secondary" href="${escapeHTML(material.url)}" target="_blank" rel="noopener noreferrer">Open material ↗</a>` : ""}</article>`).join("");
    const lessons = guestLessons.map(lesson => {
      const done = guestLessonIsComplete(lesson.id);
      return `<article class="learning-guide-card"><span class="badge badge-blue">${escapeHTML(lesson.hazard)}</span><h2>${escapeHTML(lesson.title)}</h2><p>${escapeHTML(lesson.description)}</p><p class="resident-lesson-prerequisite">Public lesson · no prerequisites</p><button class="button button-secondary" data-action="complete-guest-lesson" data-lesson-id="${lesson.id}"${done ? " disabled aria-pressed=\"true\"" : " aria-pressed=\"false\""}>${done ? "Lesson completed" : "Mark lesson complete"}</button></article>`;
    }).join("");
    content.innerHTML = `${pageHeader("PUBLIC TRAINING MATERIALS", "Learning Materials", "Learn essential safety guidance for floods, fires, earthquakes, and typhoons; track progress in your own Guest account.")}<section class="panel resident-learning-progress-panel"><div class="panel-header"><div><p class="eyebrow">YOUR PRIVATE PROGRESS</p><h2>Hazard-based learning</h2></div><strong>${completed}/${guestLessonIds.length}</strong></div><div class="resident-progress-track" role="progressbar" aria-label="Guest lesson completion" aria-valuemin="0" aria-valuemax="${guestLessonIds.length}" aria-valuenow="${completed}" aria-valuetext="${completed} of ${guestLessonIds.length} lessons completed"><span style="width:${Math.round(completed / guestLessonIds.length * 100)}%"></span></div></section><section class="learning-guide-grid" aria-label="Public hazard lessons">${lessons}</section><section class="drill-browser-section"><div class="section-heading"><div><p class="eyebrow">PUBLISHED PUBLIC RESOURCES</p><h2>Additional learning materials</h2></div></div><section class="material-library-grid">${materialCards || `<div class="panel empty-state"><strong>No additional public materials yet</strong>Published materials made available to Guests will appear here.</div>`}</section></section>`;
  }
  function renderGuestSimulations() {
    const approvedProgramIds = new Set(data.guestApplications.filter(application => application.status === "approved").map(application => application.programId));
    const cards = data.scenarios.flatMap(scenario => {
      const program = data.programs.find(item => approvedProgramIds.has(item.id) && item.scenarioId === scenario.id);
      if (!program || scenario.guestAccess !== true) return [];
      const options = String(scenario.decisionOptions || "").split(/\r?\n/).map(option => option.trim()).filter(Boolean);
      const procedureSteps = String(scenario.proceduralSteps || "").split(/\r?\n/).map(step => step.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
      const prior = data.guestDrillResults.find(result => result.scenarioId === scenario.id && result.programId === program.id);
      return [`<article class="drill-browser-card"><span class="badge badge-amber">${escapeHTML(scenario.hazard)}</span><h3>${escapeHTML(scenario.title)}</h3><p>${escapeHTML(scenario.objectives || "Approved preparedness exercise")}</p><p>${escapeHTML(program.title)} · ${formatDate(program.date)}</p><details class="simulation-tutorial"><summary>Pre-simulation tutorial</summary><p>${escapeHTML(scenario.objectives || "Review the scenario before starting.")}</p>${String(scenario.steps || "").split(/\r?\n/).filter(Boolean).length ? `<ol>${String(scenario.steps).split(/\r?\n/).filter(Boolean).map(step => `<li>${escapeHTML(step.replace(/^\s*\d+[.)]\s*/, ""))}</li>`).join("")}</ol>` : `<p>Follow the organizer's briefing.</p>`}<p class="panel-note">Practice exercise only; it does not send an emergency alert.</p></details>${prior ? `<div class="simulation-feedback" role="status">Your latest result: ${escapeHTML(prior.finalScore)}% overall · Accuracy ${escapeHTML(prior.accuracyScore)}% · Response ${escapeHTML(prior.responseScore)}% · Procedure ${escapeHTML(prior.proceduralScore)}%.</div>` : ""}<form class="guest-simulation-form" data-program-id="${escapeHTML(program.id)}" data-scenario-id="${escapeHTML(scenario.id)}"><button class="button button-primary" type="button" data-action="start-guest-simulation">Start approved simulation</button><p class="simulation-countdown" data-guest-simulation-status aria-live="polite">Start the simulation to enable your decision.</p><label class="form-field"><span>${escapeHTML(scenario.decisionQuestion || "Choose the safest action.")}</span><select class="form-control" name="selectedOption" required disabled><option value="">Select a decision</option>${options.map(option => `<option value="${escapeHTML(option)}">${escapeHTML(option)}</option>`).join("")}</select></label>${procedureSteps.length ? `<div class="simulation-procedure-order"><strong>Practice procedural steps in order</strong><ol>${procedureSteps.map((step, index) => `<li><button class="button button-secondary" type="button" data-action="record-guest-procedure" data-step-index="${index}" disabled>${escapeHTML(step)}</button></li>`).join("")}</ol></div>` : `<p class="panel-note">This scenario has no procedure sequence configured.</p>`}<button class="button button-secondary" type="button" data-action="submit-guest-simulation" disabled>Submit simulation</button></form></article>`];
    }).join("");
    content.innerHTML = `${pageHeader("APPROVED ACTIVITIES ONLY", "Simulation Drills", "Choose only organizer-approved scenarios linked to your approved Guest applications.")}<section class="callout"><span>ⓘ</span><span>Simulation results are scored by the system and visible only in your Guest account and authorized program review. Exercises are not emergency alerts or a substitute for official instructions.</span></section><section class="drill-browser-grid">${cards || `<div class="panel empty-state"><strong>No approved simulations available</strong>Apply to a Guest-enabled program and wait for organizer approval.</div>`}</section>`;
  }
  function renderGuestParticipation() {
    const applications = data.guestApplications.map(application => {
      const program = byId("programs", application.programId);
      const resultRows = data.guestDrillResults.filter(result => result.programId === application.programId)
        .map(result => `<article class="staff-activity-row"><div><strong>${escapeHTML(byId("scenarios", result.scenarioId)?.title || "Simulation")}</strong><span>${formatDate(String(result.createdAt || "").slice(0, 10))} · ${escapeHTML(result.responseTimeSeconds)} sec</span></div><div class="score-pill">${escapeHTML(result.finalScore)}%</div><p>Accuracy ${escapeHTML(result.accuracyScore)}% · Response ${escapeHTML(result.responseScore)}% · Procedural adherence ${escapeHTML(result.proceduralScore)}%</p></article>`).join("");
      return `<article class="panel"><div class="panel-header"><div><p class="eyebrow">GUEST APPLICATION</p><h2>${escapeHTML(program?.title || "Training program")}</h2></div>${badge(application.status)}</div><p>${program ? `${formatDate(program.date)} · ${escapeHTML(program.location)}` : ""}</p><p>Applied ${formatDate(String(application.createdAt || "").slice(0, 10))} · Organizer note: ${escapeHTML(application.reviewNote || "No note")}</p><p>Attendance: ${application.attendanceVerifiedAt ? `Verified present on ${formatDate(String(application.attendanceVerifiedAt).slice(0, 10))}` : "Not yet verified"}</p><div class="guest-result-list">${resultRows || `<p class="panel-note">Simulation results for this application will appear here after an approved drill.</p>`}</div></article>`;
    }).join("");
    content.innerHTML = `${pageHeader("YOUR GUEST RECORDS", "My Participation", "Review application decisions, attendance, your own simulation results, and training history.")}<section class="guest-participation-list">${applications || `<div class="panel empty-state"><strong>No participation history yet</strong>Your applications and approved participation will appear here.</div>`}</section>`;
  }
  function renderGuestCertificates() {
    const certificates = data.guestCertificates.map(certificate => {
      const verificationUrl = `${window.location.origin}/?verifyGuestCertificate=${encodeURIComponent(certificate.verificationCode)}`;
      return `<article class="panel"><div class="panel-header"><div><p class="eyebrow">GUEST PARTICIPANT / NON-RESIDENT</p><h2>${escapeHTML(byId("programs", certificate.programId)?.title || "Training participation")}</h2></div><span class="badge badge-green">Verified completion</span></div><p>Issued to ${escapeHTML(certificate.fullName)} on ${formatDate(String(certificate.issuedAt || "").slice(0, 10))}.</p><p class="panel-note">This certificate records participation only. It is not proof of Cainta residency or Barangay membership.</p><div class="guest-certificate-verification-code"><p>Verification code: <code>${escapeHTML(certificate.verificationCode)}</code></p><a href="${escapeHTML(verificationUrl)}" target="_blank" rel="noopener noreferrer">Open public verification page</a><div class="guest-certificate-qr" data-certificate-qr data-verification-url="${escapeHTML(verificationUrl)}" role="img" aria-label="Certificate verification QR code"></div></div><div class="staff-operation-actions"><button class="button button-primary" data-action="print-guest-certificate" data-verification-code="${escapeHTML(certificate.verificationCode)}">Download / print certificate as PDF</button><button class="button button-secondary" data-action="email-guest-certificate" data-verification-code="${escapeHTML(certificate.verificationCode)}">Email certificate copy</button></div></article>`;
    }).join("");
    content.innerHTML = `${pageHeader("PARTICIPATION RECORDS", "Guest Certificates", "Download certificates issued after organizers verify your completed training participation.")}<section class="callout"><span>ⓘ</span><span>Certificates clearly identify Guest Participant / Non-Resident and do not establish residency, Barangay membership, or Resident privileges.</span></section><section class="guest-certificate-list">${certificates || `<div class="panel empty-state"><strong>No certificates issued yet</strong>Certificates become available after an approved program is completed and your attendance is verified by an organizer.</div>`}</section>`;
    content.querySelectorAll("[data-certificate-qr]").forEach(container => {
      try {
        const qr = window.qrcode(0, "M");
        qr.addData(container.dataset.verificationUrl);
        qr.make();
        const image = document.createElement("img");
        image.src = qr.createDataURL(5, 8);
        image.alt = "QR code to verify this Guest participation certificate";
        container.append(image);
      } catch (error) {
        console.error("Unable to render a Guest certificate QR code:", error);
        container.textContent = "QR code unavailable. Use the public verification link.";
      }
    });
  }
  function renderGuestFeedback() {
    const feedbackRows = data.guestFeedback.map(item => `<article class="staff-activity-row"><div><strong>${escapeHTML(item.category)}</strong><span>${formatDate(String(item.createdAt || "").slice(0, 10))} · ${escapeHTML(byId("programs", item.programId)?.title || "Platform feedback")}</span></div><div class="rating-stars" aria-label="${escapeHTML(item.rating)} out of 5">${"★".repeat(Number(item.rating))}${"☆".repeat(5 - Number(item.rating))}</div><p>${escapeHTML(item.comment)}</p></article>`).join("");
    const approved = data.guestApplications.filter(application => application.status === "approved");
    content.innerHTML = `${pageHeader("HELP US IMPROVE", "Feedback & Evaluation", "Rate public training, simulations, or the platform. Your comments are linked only to your Guest account.")}<section class="panel"><div class="panel-header"><div><p class="eyebrow">GUEST FEEDBACK</p><h2>Share your experience</h2></div></div><form data-guest-feedback-form><div class="form-field"><label for="guest-feedback-category">Feedback category</label><select class="form-control" id="guest-feedback-category" name="category" required><option value="">Choose category</option><option>Training material</option><option>Simulation realism</option><option>Platform usability</option><option>Suggestion</option></select></div><div class="form-field"><label for="guest-feedback-program">Program (optional)</label><select class="form-control" id="guest-feedback-program" name="programId"><option value="">General platform feedback</option>${approved.map(application => `<option value="${escapeHTML(application.programId)}">${escapeHTML(byId("programs", application.programId)?.title || "Approved program")}</option>`).join("")}</select></div><div class="form-field"><label for="guest-feedback-rating">Rating (1–5 stars)</label><select class="form-control" id="guest-feedback-rating" name="rating" required><option value="">Choose rating</option><option value="1">1 · Needs improvement</option><option value="2">2 · Fair</option><option value="3">3 · Good</option><option value="4">4 · Very good</option><option value="5">5 · Excellent</option></select></div><div class="form-field"><label for="guest-feedback-comment">Comment or suggestion</label><textarea class="form-control" id="guest-feedback-comment" name="comment" rows="4" maxlength="1000" required></textarea></div><button class="button button-primary" type="submit">Submit feedback</button></form></section><section class="panel"><div class="panel-header"><div><p class="eyebrow">YOUR SUBMISSIONS</p><h2>Feedback history</h2></div></div>${feedbackRows || `<div class="empty-state"><strong>No feedback submitted</strong>Your submitted ratings and suggestions will appear here.</div>`}</section>`;
  }
  function renderDashboard() {
    const upcoming = data.programs.filter(program => program.status === "Scheduled" && program.date >= todayDate()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
    const average = data.evaluations.length
      ? Math.round(data.evaluations.reduce((sum, e) => sum + (Number(e.preparedness) + Number(e.response) + Number(e.teamwork) + Number(e.safety)) / 4, 0) / data.evaluations.length * 20)
      : 0;
    const rows = upcoming.map(item => `<tr><td class="primary-cell">${escapeHTML(item.title)}<span class="secondary-cell">${escapeHTML(item.location)}</span></td><td>${formatDate(item.date)}</td><td>${escapeHTML(item.type)}</td><td>${badge(item.status)}</td></tr>`).join("");
    const enrolled = data.participants.filter(person => person.status === "Confirmed").length;
    const aiAssessments = data.aiAssessments || [];
    const aiAverage = aiAssessments.length
      ? Math.round(aiAssessments.reduce((sum, item) => sum + Number(item.final_score || 0), 0) / aiAssessments.length)
      : null;
    const aiClassCounts = aiAssessments.reduce((counts, item) => {
      counts[item.readiness_class] = (counts[item.readiness_class] || 0) + 1;
      return counts;
    }, {});
    const aiGapCounts = new Map();
    aiAssessments.forEach(item => {
      (Array.isArray(item.knowledge_gaps) ? item.knowledge_gaps : []).forEach(gap => {
        aiGapCounts.set(gap, (aiGapCounts.get(gap) || 0) + 1);
      });
    });
    const aiZoneGroups = new Map();
    aiAssessments.forEach(item => {
      const zone = data.participants.find(person => person.id === item.participant_id)?.zone;
      if (!zone) return;
      const records = aiZoneGroups.get(zone) || [];
      records.push(item);
      aiZoneGroups.set(zone, records);
    });
    const aiZoneRows = [...aiZoneGroups.entries()].sort(([a], [b]) => a.localeCompare(b))
      .map(([zone, records]) => records.length < 5
        ? `<li>${escapeHTML(zone)} · suppressed until at least 5 assessed residents</li>`
        : `<li><strong>${escapeHTML(zone)}</strong> · ${records.length} practice assessment${records.length === 1 ? "" : "s"} · average ${Math.round(records.reduce((sum, item) => sum + Number(item.final_score || 0), 0) / records.length)}/100</li>`
      ).join("");
    if (isGuest()) return renderGuestDashboard();
    if (currentProfile?.role === "user") return renderUserDashboard();
    if (canManageAssignedPrograms()) {
      const assignedProgramIds = new Set(data.programs.map(program => program.id));
      const assignedParticipants = data.participants.filter(person => assignedProgramIds.has(person.programId));
      const assignedProgramsByParticipant = new Map(assignedParticipants.map(person => [person.id, byId("programs", person.programId)]));
      const upcomingAssigned = data.programs
        .filter(program => program.status === "Scheduled" && program.date >= todayDate())
        .sort((a, b) => a.date.localeCompare(b.date));
      const activeResidentCount = assignedParticipants.filter(person =>
        person.status === "Confirmed" &&
        byId("programs", person.programId)?.status === "Scheduled" &&
        byId("programs", person.programId)?.date >= todayDate()
      ).length;
      const completedResidentCount = new Set(data.staffActivities
        .filter(activity => activity.operationType === "Attendance check-in" &&
          activity.status === "Present" && byId("programs", activity.programId)?.status === "Completed")
        .map(activity => activity.participantId).filter(Boolean)).size;
      const attendanceCount = new Set(data.staffActivities
        .filter(activity => activity.operationType === "Attendance check-in")
        .map(activity => `${activity.programId}:${activity.participantId || activity.id}`)).size;
      const fieldNoteCount = data.staffActivities.filter(activity =>
        activity.operationType === "Field incident" || activity.operationType === "Headcount & AAR"
      ).length;
      const recentFieldNotes = data.staffActivities.filter(activity =>
        activity.operationType === "Field incident" || activity.operationType === "Headcount & AAR"
      ).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5);
      const hazardTypes = [...new Set(data.programs.map(program => program.disasterType || "General preparedness"))].sort();
      const hazardAnalytics = hazardTypes.map(hazard => {
        const evaluations = data.evaluations.filter(evaluation =>
          (assignedProgramsByParticipant.get(evaluation.participantId)?.disasterType || "General preparedness") === hazard
        );
        const averages = evaluations.map(evaluationRubricAverage).filter(Number.isFinite);
        const averageRubric = averages.length
          ? averages.reduce((sum, score) => sum + score, 0) / averages.length
          : null;
        const progress = averageRubric === null ? 0 : Math.round(averageRubric * 20);
        return `<article class="staff-hazard-card"><div><strong>${escapeHTML(hazard)}</strong><span>${evaluations.length} evaluation${evaluations.length === 1 ? "" : "s"}</span></div>${averageRubric === null
          ? `<p>No instructor ratings recorded yet.</p>`
          : `<div class="resident-progress-track" role="progressbar" aria-label="${escapeHTML(hazard)} rubric average" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%"></span></div><p>Average instructor rubric: ${averageRubric.toFixed(1)} / 5</p>`}</article>`;
      }).join("");
      return `<div class="role-dashboard role-dashboard-staff">${pageHeader("STAFF · INSTRUCTOR", "My assigned training", "View and update only the training programs assigned to your instructor account.", `<button class="button button-primary" data-navigate="programs">View assigned programs</button>`)}
        <section class="stats-grid" aria-label="Assigned training overview">
          <article class="stat-card"><div class="stat-top"><span class="stat-label">Assigned programs</span><span class="stat-icon">▤</span></div><p class="stat-value">${data.programs.length}</p><p class="stat-note">${upcomingAssigned.length} scheduled</p></article>
          <article class="stat-card"><div class="stat-top"><span class="stat-label">Registered residents</span><span class="stat-icon">♙</span></div><p class="stat-value">${assignedParticipants.length}</p><p class="stat-note">In assigned sessions and zones</p></article>
          <article class="stat-card"><div class="stat-top"><span class="stat-label">Active residents</span><span class="stat-icon">◷</span></div><p class="stat-value">${activeResidentCount}</p><p class="stat-note">Confirmed in scheduled sessions</p></article>
          <article class="stat-card"><div class="stat-top"><span class="stat-label">Completed training</span><span class="stat-icon">✓</span></div><p class="stat-value">${completedResidentCount}</p><p class="stat-note">Present in completed sessions</p></article>
          <article class="stat-card"><div class="stat-top"><span class="stat-label">Recorded evaluations</span><span class="stat-icon">▥</span></div><p class="stat-value">${data.evaluations.length}</p><p class="stat-note">${attendanceCount} manual check-ins recorded</p></article>
        </section>
        <section class="panel staff-hazard-analytics"><div class="panel-header"><div><p class="eyebrow">ASSIGNED PROGRAMS ONLY</p><h2>Hazard readiness summary</h2></div><button class="panel-link" data-navigate="evaluations">Review assessments →</button></div><p class="panel-note">Bars show averages of instructor rubric ratings for evaluated residents in your assigned sessions. This is not an AI score, geographic heatmap, or community-wide readiness estimate.</p><div class="staff-hazard-grid">${hazardAnalytics || `<div class="empty-state"><strong>No assigned hazard categories</strong>Assigned training categories will appear here.</div>`}</div></section>
        <section class="content-grid">
          <article class="panel"><div class="panel-header"><h2>My upcoming training</h2><button class="panel-link" data-navigate="programs">View assigned programs →</button></div><div class="table-wrap"><table><thead><tr><th>Program</th><th>Disaster type</th><th>Date</th><th>Location</th><th>Status</th></tr></thead><tbody>${upcomingAssigned.slice(0, 5).map(item => `<tr><td class="primary-cell">${escapeHTML(item.title)}</td><td>${escapeHTML(item.disasterType || "General preparedness")}</td><td>${formatDate(item.date)}</td><td>${escapeHTML(item.location)}</td><td>${badge(item.status)}</td></tr>`).join("") || emptyRow(5, "No upcoming assigned training", "Programs assigned to your instructor account will appear here.")}</tbody></table></div></article>
          <article class="panel"><div class="panel-header"><h2>Recent field activity</h2><button class="panel-link" data-navigate="reports">Open field reports →</button></div><div class="role-report-list">${recentFieldNotes.map(activity => `<article class="role-report-item"><strong>${escapeHTML(activity.operationType)}</strong><span>${escapeHTML(byId("programs", activity.programId)?.title || "Assigned session")} · ${formatDate(String(activity.createdAt || "").slice(0, 10))} · ${escapeHTML(activity.details || activity.aarNotes || "No additional notes.")}</span></article>`).join("") || `<div class="empty-state"><strong>No field activity yet</strong>Field incidents and after-action submissions will appear here.</div>`}</div></article>
        </section>
        <h2 class="section-title">Quick actions</h2>
        <section class="action-grid" aria-label="Instructor quick actions">
          <button class="action-card" data-navigate="participants"><span class="action-icon">♙</span><span><strong>Open assigned roster</strong><small>Check attendance or register a walk-in</small></span></button>
          <button class="action-card" data-action="staff-new" data-operation-type="Field incident"><span class="action-icon">⚑</span><span><strong>Log a field incident</strong><small>Record an observation for your assigned drill</small></span></button>
          <button class="action-card" data-action="staff-new" data-operation-type="Headcount &amp; AAR"><span class="action-icon">▧</span><span><strong>Submit headcount &amp; AAR</strong><small>Record totals and follow-up recommendations</small></span></button>
          <button class="action-card" data-action="export-staff-field-reports"><span class="action-icon">↓</span><span><strong>Export field reports</strong><small>Download assigned field records as CSV</small></span></button>
        </section>
        <h2 class="section-title">Field execution &amp; assistance</h2>
        <section class="workspace-module-grid" aria-label="Staff field operations">
          <article class="workspace-module-card"><span class="workspace-module-icon">♙</span><div><h3>Assigned resident roster</h3><p>Review enrolled residents and priority evacuation flags for your assigned sessions and zones.</p></div><button class="panel-link" data-navigate="participants">Open roster &amp; attendance →</button></article>
          <article class="workspace-module-card"><span class="workspace-module-icon">▣</span><div><h3>Attendance &amp; simulation</h3><p>Use the assigned digital roster or QR camera check-in, and log supervised exercise events.</p></div><button class="panel-link" data-navigate="participants">Open attendance roster →</button><span class="workspace-module-status">QR camera support depends on browser and secure context</span></article>
          <article class="workspace-module-card"><span class="workspace-module-icon">＋</span><div><h3>Walk-in registrations</h3><p>Capture on-ground resident details and assistance flags for an assigned session.</p></div><button class="panel-link" data-navigate="participants">Register a walk-in →</button></article>
          <article class="workspace-module-card"><span class="workspace-module-icon">⚑</span><div><h3>Field reports &amp; AAR notes</h3><p>Submit incident observations and zone headcounts to support municipal after-action review.</p></div><button class="panel-link" data-navigate="reports">Open field reporting →</button><span class="workspace-module-status">${fieldNoteCount} field note${fieldNoteCount === 1 ? "" : "s"} submitted</span></article>
          <article class="workspace-module-card"><span class="workspace-module-icon">☆</span><div><h3>Resident performance review</h3><p>Review instructor-recorded scores and rule-based follow-up suggestions for residents in your assigned sessions.</p></div><button class="panel-link" data-navigate="evaluations">Open resident assessments →</button></article>
          <article class="workspace-module-card"><span class="workspace-module-icon">◷</span><div><h3>Instructor &amp; peer evaluation</h3><p>Complete a self-assessment and give structured feedback to a co-responder.</p></div><button class="panel-link" data-navigate="evaluations">Open instructor reviews →</button></article>
        </section>
        <p class="panel-note">Account invitations, role changes, scenario authoring, announcements, and security settings remain Admin-controlled.</p>
      </div>`;
    }
    const isAdmin = currentProfile?.role === "admin";
    const title = "Operations dashboard";
    const subtitle = "Manage municipal preparedness programs, simulation scenarios, residents, and drill outcomes across Cainta, Rizal.";
    return `<div class="role-dashboard role-dashboard-admin">${pageHeader(isAdmin ? "ADMIN WORKSPACE" : "WORKSPACE", title, subtitle, `<button class="button button-primary" data-create="programs">＋ Create training</button>`)}
      <section class="stats-grid" aria-label="System overview">
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Training Program Management</span><span class="stat-icon">▤</span></div><p class="stat-value">${data.programs.length}</p><p class="stat-note">${data.programs.filter(p => p.status === "Scheduled").length} scheduled</p></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Resident registrations</span><span class="stat-icon">♙</span></div><p class="stat-value">${data.participants.length}</p><p class="stat-note">${enrolled} confirmed registrations</p></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Simulation Scenario Builder</span><span class="stat-icon">◈</span></div><p class="stat-value">${data.scenarios.length}</p><p class="stat-note">Ready to assign to a drill</p></article>
        <article class="stat-card"><div class="stat-top"><span class="stat-label">Disaster Drill Reporting</span><span class="stat-icon">▧</span></div><p class="stat-value">${data.reports.length}</p><p class="stat-note">${data.evaluations.length} performance evaluations recorded</p></article>
      </section>
      <section class="content-grid">
        <article class="panel"><div class="panel-header"><h2>Upcoming training</h2><button class="panel-link" data-navigate="programs">View programs →</button></div><div class="table-wrap"><table><thead><tr><th>Program</th><th>Date</th><th>Focus</th><th>Status</th></tr></thead><tbody>${rows || emptyRow(4, "No upcoming training", canManageWorkspace() ? "Schedule a training program to see it here." : "Upcoming programs will appear here when scheduled.")}</tbody></table></div></article>
        <article class="panel"><div class="panel-header"><h2>Municipal readiness</h2><span class="badge badge-green">Evaluation indicator</span></div><div class="readiness-card"><p class="eyebrow">AVERAGE DRILL EVALUATION</p><div class="readiness-score">${average}<span>/ 100</span></div><div class="progress-track"><div class="progress-fill" style="width:${average}%"></div></div><p>${data.evaluations.length ? `Based on ${data.evaluations.length} recorded participant ${data.evaluations.length === 1 ? "evaluation" : "evaluations"}. This is a drill-performance indicator, not a population-wide readiness index.` : "Record participant evaluations after municipal drills. Resident completion tracking is needed for a population-wide readiness index."}</p></div></article>
      </section>
      ${isAdmin ? `<section class="panel admin-ai-analytics"><div class="panel-header"><div><p class="eyebrow">KABALIKAT AI · AGGREGATE RESULTS</p><h2>Practice readiness &amp; knowledge gaps</h2></div><span class="badge badge-blue">${aiAssessments.length} assessments</span></div>${aiAssessmentsUnavailable
        ? `<div class="callout"><span>ⓘ</span><span>AI assessment storage is not installed. Apply the KABALIKAT AI migration before enabling saved scores.</span></div>`
        : aiAssessments.length
          ? `<p class="panel-note">Average rubric score: <strong>${aiAverage}/100</strong> · Need Improvement: ${aiClassCounts["Need Improvement"] || 0} · Competent: ${aiClassCounts.Competent || 0} · Disaster-Ready: ${aiClassCounts["Disaster-Ready"] || 0}. These are submitted practice attempts, not a population-wide or machine-learning readiness prediction.</p><div class="admin-ai-analytics-grid"><section><h3>Common learning gaps</h3>${[...aiGapCounts.entries()].sort((a, b) => b[1] - a[1]).map(([gap, count]) => `<p><strong>${escapeHTML(gap)}</strong><span>${count} assessment${count === 1 ? "" : "s"}</span></p>`).join("") || `<p>No rubric gaps recorded.</p>`}</section><section><h3>Zone-level practice trends</h3><ul>${aiZoneRows || "<li>Zone-level trends appear when assessments are linked to assigned sessions.</li>"}</ul><p class="panel-note">Groups with fewer than five assessed residents are suppressed for privacy.</p></section></div>`
          : `<div class="empty-state"><strong>No KABALIKAT assessments yet</strong>Resident practice attempts appear here after the AI assessment migration and secure function are configured.</div>`}</section>` : ""}
      ${canManageWorkspace() ? `<h2 class="section-title">Quick actions</h2>
      <section class="action-grid">
        <button class="action-card" data-create="programs"><span class="action-icon">＋</span><span><strong>Plan a training</strong><small>Schedule a preparedness session</small></span></button>
        <button class="action-card" data-create="scenarios"><span class="action-icon">◈</span><span><strong>Build a scenario</strong><small>Define a drill and its objectives</small></span></button>
        <button class="action-card" data-create="participants"><span class="action-icon">♙</span><span><strong>Register participant</strong><small>Enroll a community member</small></span></button>
        <button class="action-card" data-create="reports"><span class="action-icon">▧</span><span><strong>Write a drill report</strong><small>Record outcomes and lessons</small></span></button>
      </section>` : ""}
      ${isAdmin ? `<h2 class="section-title">System &amp; program management</h2>
      <section class="workspace-module-grid" aria-label="Admin management modules">
        <article class="workspace-module-card"><span class="workspace-module-icon">▤</span><div><h3>Training programs &amp; learning content</h3><p>Manage disaster-focused sessions, schedules, instructors, and training capacity.</p></div><button class="panel-link" data-navigate="programs">Manage training →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">◈</span><div><h3>Simulation scenarios</h3><p>Build supervised hazard exercises with objectives, steps, and safety notes.</p></div><button class="panel-link" data-navigate="scenarios">Open scenario builder →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">♙</span><div><h3>Resident &amp; user management</h3><p>Review pending registrations against official records and manage account roles.</p></div><button class="panel-link" data-navigate="users">Manage accounts →</button><span class="workspace-module-status">Responder permission level not configured</span></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">▥</span><div><h3>Performance analytics</h3><p>Review participant drill evaluations. Resident completion rates are required for a full municipal readiness index.</p></div><button class="panel-link" data-navigate="evaluations">Review evaluations →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">☆</span><div><h3>Instructor performance</h3><p>Track instructor ratings and resident feedback after municipal training sessions.</p></div><button class="panel-link" data-navigate="evaluations">Review instructor ratings →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">▧</span><div><h3>Drill summaries &amp; after-action reports</h3><p>Document attendance, outcomes, incidents, and lessons learned from municipal drills.</p></div><button class="panel-link" data-navigate="reports">Open drill reports →</button></article>
        <article class="workspace-module-card"><span class="workspace-module-icon">◷</span><div><h3>Audit trail &amp; system activity</h3><p>Accountability logs for administrative changes and system activity.</p></div><span class="workspace-module-status">Audit-log service not connected</span></article>
      </section>` : ""}
      ${isAdmin ? `<section class="panel admin-accounts-panel" id="admin-dashboard-accounts"><div class="panel-header"><div><p class="eyebrow">ACCESS CONTROL</p><h2>Registration verification</h2></div><div class="panel-header-actions"><button class="button button-secondary" data-action="retry-training-emails">Retry email alerts</button><button class="panel-link" data-navigate="users">Manage accounts →</button></div></div><div class="admin-accounts-content"><div class="empty-state">Loading account status…</div></div></section>` : ""}
      </div>`;
  }
  function renderMySessions() {
    const sessions = userSessionRecords().slice().sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
    const rows = sessions.map(session => {
      const program = byId("programs", session.programId);
      const feedback = data.trainingFeedback.find(item => item.programId === session.programId && item.userId === currentProfile.id);
      const attended = residentAttendedSession(session);
      const feedbackAction = session.status === "Confirmed" && program?.status === "Completed" && program.instructorId && attended
        ? `<button class="button button-secondary" data-action="training-feedback" data-program-id="${escapeHTML(session.programId)}"${feedback ? ` data-id="${escapeHTML(feedback.id)}"` : ""}>${feedback ? "Edit evaluation" : "Evaluate instructor"}</button>`
        : !attended
          ? "Available after staff confirms attendance"
          : "Available after the session is completed";
      return `<tr><td class="primary-cell">${escapeHTML(program?.title || "Training program unavailable")}</td><td>${escapeHTML(program?.disasterType || "—")}</td><td>${formatDate(program?.date)}${program?.time ? `<span class="secondary-cell">${escapeHTML(program.time)}</span>` : ""}</td><td>${escapeHTML(program?.location || "—")}</td><td>${badge(session.status)}</td><td>${session.status !== "Cancelled" && program?.status === "Scheduled" ? `<button class="button button-secondary" data-action="cancel-enrollment" data-participant-id="${escapeHTML(session.id)}">Cancel</button>` : "—"}</td><td>${feedbackAction}</td></tr>`;
    }).join("");
    content.innerHTML = `${pageHeader("MY TRAINING", "My Sessions", "See your enrolled training sessions and manage your registration.", `<button class="button button-primary" data-navigate="browse-drills">Browse drills</button>`)}
      <div class="callout"><span>ⓘ</span><span>Only residents whose attendance is marked Present by Staff can evaluate the instructor after the session is completed. Your certificate appears after the evaluation is submitted and you meet the passing score.</span></div>
      <section class="panel table-panel"><div class="table-wrap"><table class="resident-session-table"><thead><tr><th>Session</th><th>Disaster type</th><th>Date</th><th>Location</th><th>Enrollment</th><th>Action</th><th>Instructor evaluation</th></tr></thead><tbody>${rows || emptyRow(7, "No sessions yet", "Browse available training and enroll in a session.")}</tbody></table></div><div class="table-footer">${sessions.length} session${sessions.length === 1 ? "" : "s"}</div></section>`;
  }
  function renderMyPerformance() {
    const evaluations = userEvaluationRecords().slice().sort((a, b) => b.date.localeCompare(a.date));
    const average = evaluations.length
      ? Math.round(evaluations.reduce((sum, evaluation) => sum + averageScore(evaluation), 0) / evaluations.length)
      : 0;
    const rows = evaluations.map(evaluation => `<tr><td>${formatDate(evaluation.date)}</td><td>${escapeHTML(scenarioName(evaluation.scenarioId))}</td><td>${evaluation.preparedness} / 5</td><td>${evaluation.response} / 5</td><td>${evaluation.teamwork} / 5</td><td>${evaluation.safety} / 5</td><td class="score-pill">${averageScore(evaluation)}%</td><td>${escapeHTML(evaluation.feedback || "—")}</td></tr>`).join("");
    content.innerHTML = `${pageHeader("MY RESULTS", "My Performance", "Review evaluation scores and instructor feedback from your completed drills.")}
      <section class="stats-grid" aria-label="My performance summary"><article class="stat-card"><div class="stat-top"><span class="stat-label">Overall average</span><span class="stat-icon">▥</span></div><p class="stat-value">${evaluations.length ? `${average}%` : "—"}</p><p class="stat-note">Across your recorded evaluations</p></article><article class="stat-card"><div class="stat-top"><span class="stat-label">Evaluations</span><span class="stat-icon">✓</span></div><p class="stat-value">${evaluations.length}</p><p class="stat-note">Completed drill assessments</p></article></section>
      <section class="panel table-panel"><div class="table-wrap"><table><thead><tr><th>Date</th><th>Drill</th><th>Preparedness</th><th>Response</th><th>Teamwork</th><th>Safety</th><th>Overall</th><th>Instructor feedback</th></tr></thead><tbody>${rows || emptyRow(8, "No performance results yet", "Your evaluation results will appear here after an instructor records them.")}</tbody></table></div><div class="table-footer">${evaluations.length} evaluation${evaluations.length === 1 ? "" : "s"}</div></section>`;
  }
  function renderBrowseDrills() {
    const profile = residentProfileDefaults();
    const lessonProgress = residentLessonProgress(profile);
    const enrolledProgramIds = new Set(userSessionRecords()
      .filter(session => session.status !== "Cancelled").map(session => session.programId));
    const programs = data.programs
      .filter(program => program.status === "Scheduled" && program.date >= todayDate())
      .sort((a, b) => a.date.localeCompare(b.date));
    const cards = programs.map(program => {
      const alreadyEnrolled = enrolledProgramIds.has(program.id);
      return `<article class="program-browser-card" data-disaster-type="${escapeHTML(program.disasterType || "General preparedness")}">
        <div class="program-browser-meta"><span class="badge badge-blue">${escapeHTML(program.disasterType || "General preparedness")}</span><span>${formatDate(program.date)}${program.time ? ` · ${escapeHTML(program.time)}` : ""}</span></div>
        <h2>${escapeHTML(program.title)}</h2><p>${escapeHTML(program.description || program.type)}</p>
        <div class="program-browser-location">${escapeHTML(program.location)} · ${escapeHTML(program.type)}</div>
        <button class="button ${alreadyEnrolled ? "button-secondary" : "button-primary"}" type="button" data-action="enroll" data-program-id="${escapeHTML(program.id)}"${alreadyEnrolled ? " disabled" : ""}>${alreadyEnrolled ? "Already enrolled" : "Enroll in this session"}</button>
      </article>`;
    }).join("");
    const scenarios = data.scenarios.map(scenario => {
      const options = String(scenario.decisionOptions || "").split(/\r?\n/).map(option => option.trim()).filter(Boolean);
      const procedureSteps = String(scenario.proceduralSteps || "").split(/\r?\n/)
        .map(step => step.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
      const tutorialSteps = String(scenario.steps || "").split(/\r?\n/)
        .map(step => step.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
      const tutorial = `<details class="simulation-tutorial"><summary>Pre-simulation walkthrough</summary><p>${escapeHTML(scenario.objectives || "Review the scenario before starting.")}</p>${tutorialSteps.length ? `<ol>${tutorialSteps.map(step => `<li>${escapeHTML(step)}</li>`).join("")}</ol>` : `<p class="panel-note">No facilitator steps are configured for this scenario yet. Follow the instructor's briefing.</p>`}<p class="panel-note">Practice exercise only; it does not send an emergency alert or replace official instructions.</p></details>`;
      const decisionSeconds = scenarioDecisionWindowSeconds(scenario);
      const procedure = procedureSteps.length
        ? `<div class="simulation-procedure-order"><strong>Practice the action sequence</strong><p>Select each action in the safest order after starting the timer.</p><ol>${procedureSteps.map((step, index) => `<li><button class="button button-secondary" type="button" data-action="record-procedure-step" data-step-index="${index}" disabled>${escapeHTML(step)}</button></li>`).join("")}</ol></div>`
        : `<p class="panel-note">Procedural scoring is not configured for this scenario.</p>`;
      const decision = `<div class="simulation-decision"><button class="button button-primary" type="button" data-action="start-resident-simulation" data-scenario-id="${escapeHTML(scenario.id)}">Start ${decisionSeconds}-second scenario</button>${scenario.decisionQuestion ? `<strong>${escapeHTML(scenario.decisionQuestion)}</strong>` : `<strong>Review the scenario and follow the safety steps.</strong>`}<p class="simulation-countdown" data-simulation-countdown aria-live="polite">Start the scenario to begin the decision timer.</p><p class="simulation-event" data-simulation-events aria-live="polite"></p>${options.length ? `<div class="simulation-options">${options.map((option, index) => `<button class="button button-secondary" type="button" data-action="answer-scenario" data-scenario-id="${escapeHTML(scenario.id)}" data-option-index="${index}" disabled>${escapeHTML(option)}</button>`).join("")}</div>` : ""}${procedure}<p class="simulation-feedback" data-scenario-feedback aria-live="polite"></p></div>`;
      return `<article class="drill-browser-card"><span class="badge badge-amber">${escapeHTML(scenario.hazard)}</span><h3>${escapeHTML(scenario.title)}</h3><p>${escapeHTML(scenario.objectives || "Preparedness drill")}</p><span>${escapeHTML(scenario.duration)} minutes · ${escapeHTML(scenario.severity)} intensity${scenario.affectedZone ? ` · ${escapeHTML(scenario.affectedZone)}` : ""}${scenario.occurrenceTime ? ` · ${escapeHTML(scenario.occurrenceTime)}` : ""}</span>${tutorial}${decision}</article>`;
    }).join("");
    const disasterTypes = uniqueValues(programs, "disasterType");
    content.innerHTML = `${pageHeader("CAINTA, RIZAL · RESIDENT LEARNING", "Learning & Simulation", "Explore municipal safety guides, upcoming training, and practice scenarios.")}
      <div class="toolbar"><label class="search-box"><span>⌕</span><input type="search" data-drill-search placeholder="Search training or location" aria-label="Search training programs"></label><select data-user-drill-filter aria-label="Filter by disaster type"><option value="">All disaster types</option>${disasterTypes.map(type => `<option>${escapeHTML(type)}</option>`).join("")}</select></div>
      <div class="callout"><span>ⓘ</span><span>Upcoming sessions and in-app announcements are listed below. Enable phone alerts from the notification bell; device permission and the municipal push service are required. Email reminders depend on the municipal Gmail setup.</span></div>
      <section class="panel resident-learning-progress-panel" aria-label="Safety guide progress">
        <div class="panel-header"><div><p class="eyebrow">YOUR PROGRESS</p><h2>Hazard-based safety guides</h2></div><strong>${lessonProgress.completedCount}/${lessonProgress.total}</strong></div>
        <div class="resident-learning-panel-content">
          <div class="resident-progress-track" role="progressbar" aria-label="Safety guide completion" aria-valuemin="0" aria-valuemax="${lessonProgress.total}" aria-valuenow="${lessonProgress.completedCount}" aria-valuetext="${lessonProgress.completedCount} of ${lessonProgress.total} guides completed"><span style="width:${lessonProgress.percent}%"></span></div>
          <p>${lessonProgress.completedCount} of ${lessonProgress.total} guides marked complete. Supplementary materials may require completed guides; basic emergency safety information stays accessible.</p>
        </div>
      </section>
      <section class="learning-guide-grid" aria-label="Disaster safety lessons">
        <article class="learning-guide-card"><span class="badge badge-blue">Earthquake</span><h2>Drop, Cover, and Hold On</h2><p>Drop to your hands and knees, cover your head and neck beneath sturdy furniture if possible, and hold on until the shaking stops.</p><p class="resident-lesson-prerequisite">Prerequisite: none · always accessible</p><button class="button button-secondary" data-action="complete-resident-lesson" data-lesson-id="earthquake"${profile.completedLessons.includes("earthquake") ? " disabled aria-pressed=\"true\"" : " aria-pressed=\"false\""}>${profile.completedLessons.includes("earthquake") ? "Lesson completed" : "Mark lesson complete"}</button></article>
        <article class="learning-guide-card"><span class="badge badge-red">Fire</span><h2>PASS extinguisher method</h2><p>Pull the pin, Aim at the base of the fire, Squeeze the handle, and Sweep side to side. Use an extinguisher only when safe and trained; otherwise evacuate and call for help.</p><p class="resident-lesson-prerequisite">Prerequisite: none · always accessible</p><button class="button button-secondary" data-action="complete-resident-lesson" data-lesson-id="fire"${profile.completedLessons.includes("fire") ? " disabled aria-pressed=\"true\"" : " aria-pressed=\"false\""}>${profile.completedLessons.includes("fire") ? "Lesson completed" : "Mark lesson complete"}</button></article>
        <article class="learning-guide-card"><span class="badge badge-amber">Flood / Typhoon</span><h2>Follow evacuation guidance</h2><p>Follow official warnings and designated evacuation routes. Never walk or drive through floodwater.</p><p class="resident-lesson-prerequisite">Prerequisite: none · always accessible</p><button class="button button-secondary" data-action="complete-resident-lesson" data-lesson-id="flood-typhoon"${profile.completedLessons.includes("flood-typhoon") ? " disabled aria-pressed=\"true\"" : " aria-pressed=\"false\""}>${profile.completedLessons.includes("flood-typhoon") ? "Lesson completed" : "Mark lesson complete"}</button></article>
      </section>
      <section class="drill-browser-section"><div class="section-heading"><div><p class="eyebrow">MUNICIPAL LEARNING LIBRARY</p><h2>Guides &amp; materials</h2></div></div><section class="material-library-grid">${data.materials.filter(material => material.published).map(material => {
        const prerequisites = Array.isArray(material.prerequisiteLessons) ? material.prerequisiteLessons : [];
        const incompletePrerequisites = prerequisites.filter(lessonId => !profile.completedLessons.includes(lessonId));
        const lessonNames = { earthquake: "Earthquake basics", fire: "Fire safety", "flood-typhoon": "Flood and typhoon safety" };
        const prerequisiteText = prerequisites.length
          ? `Prerequisites: ${prerequisites.map(lessonId => lessonNames[lessonId] || lessonId).join(", ")}`
          : "Prerequisites: none";
        const action = incompletePrerequisites.length
          ? `<p class="material-prerequisite-lock">Locked until you complete: ${incompletePrerequisites.map(lessonId => lessonNames[lessonId] || lessonId).join(", ")}</p>`
          : material.storagePath
            ? `<button class="button button-secondary" type="button" data-action="open-material" data-path="${escapeHTML(material.storagePath)}">Open uploaded material ↗</button>`
            : material.url ? `<a class="button button-secondary" href="${escapeHTML(material.url)}" target="_blank" rel="noopener noreferrer">Open material ↗</a>` : "";
        return `<article class="material-library-card"><div class="material-card-meta"><span class="badge badge-blue">${escapeHTML(material.materialType)}</span><span>${escapeHTML(material.disasterType || "General preparedness")}</span></div><h3>${escapeHTML(material.title)}</h3><p>${escapeHTML(material.description || "Preparedness learning resource")}</p><small>${escapeHTML(prerequisiteText)}</small>${action}</article>`;
      }).join("") || `<div class="panel empty-state"><strong>No published materials yet</strong>Municipal learning guides and media will appear here when published.</div>`}</section><p class="panel-note">Basic emergency safety guides stay accessible; only supplementary materials can have prerequisites.</p></section>
      <section class="program-browser-grid" id="program-browser-grid">${cards || `<div class="panel empty-state"><strong>No upcoming training</strong>New training programs will appear here when announced.</div>`}</section>
      <section class="drill-browser-section"><div class="section-heading"><div><p class="eyebrow">PRACTICE & PREPARE</p><h2>Drill scenarios</h2></div></div><section class="drill-browser-grid">${scenarios || `<div class="panel empty-state"><strong>No drills available</strong>Preparedness drills will appear here when added.</div>`}</section></section>`;
  }
  async function openTrainingMaterial(storagePath) {
    const material = data.materials.find(item => item.storagePath === storagePath);
    if (!material || (!canManageWorkspace() && !material.published)) {
      showToast("This learning material is not available to your account.", true);
      return;
    }
    if (workspaceOffline || !navigator.onLine || !supabaseClient) {
      showToast("Reconnect to the internet to open this uploaded material.", true);
      return;
    }
    const { data: signedFile, error } = await supabaseClient.storage
      .from("training-materials")
      .createSignedUrl(storagePath, 300);
    if (error || !signedFile?.signedUrl) {
      console.error("Unable to create a signed link for training material:", error);
      showToast(`Could not open this material: ${error?.message || "A signed download link was not returned."}`, true);
      return;
    }
    window.location.assign(signedFile.signedUrl);
  }
  async function enrollInProgram(programId) {
    const program = byId("programs", programId);
    if (!program || program.status !== "Scheduled" || program.date < todayDate()) {
      showToast("This training session is no longer available for enrollment.", true);
      return;
    }
    if (userSessionRecords().some(session => session.programId === program.id && session.status !== "Cancelled")) {
      showToast("You are already enrolled in this training session.", true);
      return;
    }
    const previousData = clone(data);
    const participant = {
      id: uid("u"),
      userId: currentProfile.id,
      name: currentProfile.full_name || currentProfile.email,
      email: currentProfile.email,
      phone: currentProfile.phone || "",
      affiliation: "Community member",
      programId: program.id,
      registeredAt: todayDate(),
      status: "Pending",
      emergencyContact: ""
    };
    data.participants.push(participant);
    try {
      await saveData(previousData);
      render();
      showToast("Your enrollment request was sent. The Admin will confirm your session.");
    } catch (error) {
      console.error("Unable to enroll in training:", error);
      data = previousData;
      render();
      showToast(`Enrollment failed: ${error.message}`, true);
    }
  }
  async function cancelUserEnrollment(participantId) {
    const participant = userSessionRecords().find(session => session.id === participantId);
    if (!participant || participant.status === "Cancelled") return;
    const previousData = clone(data);
    participant.status = "Cancelled";
    try {
      await saveData(previousData);
      render();
      showToast("Your enrollment has been cancelled.");
    } catch (error) {
      console.error("Unable to cancel training enrollment:", error);
      data = previousData;
      render();
      showToast(`Could not cancel enrollment: ${error.message}`, true);
    }
  }
  function filterBrowseDrills() {
    const query = content.querySelector("[data-drill-search]")?.value.trim().toLowerCase() || "";
    const disasterType = content.querySelector("[data-user-drill-filter]")?.value || "";
    content.querySelectorAll(".program-browser-card").forEach(card => {
      const matchesDisaster = !disasterType || card.dataset.disasterType === disasterType;
      const matchesText = !query || card.textContent.toLowerCase().includes(query);
      card.hidden = !matchesDisaster || !matchesText;
    });
  }
  async function loadAdminDashboard() {
    const host = document.querySelector("#admin-dashboard-accounts .admin-accounts-content");
    if (!host || currentProfile?.role !== "admin") return;
    const { data: profiles, error } = await supabaseClient.from("user_profiles")
      .select("id,email,full_name,role,created_at").order("created_at", { ascending: false });
    if (!host.isConnected || currentPage !== "dashboard") return;
    if (error) {
      console.error("Unable to load Admin dashboard account summary:", error);
      host.innerHTML = `<div class="empty-state"><strong>Account summary unavailable</strong>Open User management to retry. ${escapeHTML(error.message)}</div>`;
      return;
    }
    const pending = profiles.filter(profile => profile.role === "pending");
    const admins = profiles.filter(profile => profile.role === "admin").length;
    const staff = profiles.filter(profile => profile.role === "staff").length;
    const users = profiles.filter(profile => profile.role === "user").length;
    const guests = profiles.filter(profile => profile.role === "guest").length;
    const preview = pending.slice(0, 4);
    host.innerHTML = `<div class="account-summary-strip"><span><strong>${profiles.length}</strong> total accounts</span><span><strong>${admins}</strong> Admins</span><span><strong>${staff}</strong> Staff</span><span><strong>${users}</strong> Residents</span><span><strong>${guests}</strong> Guests</span><span class="${pending.length ? "pending-count" : ""}"><strong>${pending.length}</strong> Pending Verification</span></div>
      ${preview.length ? `<ul class="pending-account-list">${preview.map(profile => `<li><span class="pending-account-avatar" aria-hidden="true">${escapeHTML((profile.full_name || profile.email || "?").slice(0, 1).toUpperCase())}</span><span class="pending-account-identity"><strong>${escapeHTML(profile.full_name || "Name not provided")}</strong><small>${escapeHTML(profile.email)}</small></span><span class="badge badge-amber">Pending Verification</span></li>`).join("")}</ul><div class="pending-account-actions"><span>${pending.length > preview.length ? `Showing ${preview.length} of ${pending.length} accounts awaiting verification` : `${pending.length} account${pending.length === 1 ? "" : "s"} need${pending.length === 1 ? "s" : ""} review`}</span><button class="button button-secondary" data-navigate="users">Review registrations</button></div>` : `<div class="empty-state"><strong>All accounts are up to date</strong>No accounts are awaiting verification.</div>`}`;
  }
  function renderPrograms() {
    const rows = data.programs.slice().sort((a, b) => a.date.localeCompare(b.date)).map(item => `<tr><td class="primary-cell">${escapeHTML(item.title)}<span class="secondary-cell">${escapeHTML(item.description || item.location)}</span></td><td>${escapeHTML(item.disasterType || "General preparedness")}</td><td>${formatDate(item.date)}${item.time ? `<span class="secondary-cell">${escapeHTML(item.time)}</span>` : ""}</td><td>${escapeHTML(item.type)}</td><td>${escapeHTML(item.location)}</td><td>${data.participants.filter(p => p.programId === item.id).length} / ${escapeHTML(item.capacity)}</td><td>${badge(item.guestAccess ? "Guest applications open" : "Guest applications closed")}</td><td>${badge(item.status)}</td>${actionsCell("programs", item.id)}</tr>`).join("");
    const canAddPrograms = canManageWorkspace();
    const canEditPrograms = canAddPrograms || canManageAssignedPrograms();
    const action = canAddPrograms ? `<button class="button button-primary" data-create="programs">＋ Add program</button>` : "";
    const isStaff = canManageAssignedPrograms();
    const subtitle = canAddPrograms
      ? "Manage municipal disaster-preparedness training, assign instructors, and coordinate schedules and venues."
      : canManageAssignedPrograms()
        ? "View and update only the training programs assigned to your instructor account."
        : "Browse training schedules by disaster type, location, and status.";
    content.innerHTML = `${pageHeader(isStaff ? "ASSIGNED MUNICIPAL TRAINING" : "CAINTA, RIZAL · TRAINING MANAGEMENT", pageTitles.programs, subtitle, action)}
      <div class="toolbar"><label class="search-box"><span>⌕</span><input type="search" data-search="programs" placeholder="Search programs, focus, or location" aria-label="Search training programs"></label><select data-filter="programs" data-filter-key="status" aria-label="Filter programs by status"><option value="">All statuses</option><option>Scheduled</option><option>Completed</option><option>Cancelled</option></select><select data-filter="programs" data-filter-key="disasterType" aria-label="Filter programs by disaster type"><option value="">All disaster types</option>${uniqueValues(data.programs, "disasterType").map(type => `<option>${escapeHTML(type)}</option>`).join("")}</select></div>
      ${tableShell(["Program", "Disaster type", "Date & time", "Focus", "Venue", "Enrolled", "Guest access", "Status", "Actions"].filter((header) => canEditPrograms || header !== "Actions"), rows, "records-table")}
      ${canManageWorkspace() ? `<section class="panel program-protocol-panel"><div class="panel-header"><div><p class="eyebrow">DISASTER TYPES &amp; PROTOCOLS</p><h2>Standard safety guidelines</h2></div><span class="badge badge-blue">Municipal reference</span></div><div class="program-protocol-grid"><article><strong>Earthquake</strong><span>Drop, Cover, and Hold On. Protect your head and neck; after shaking stops, follow the designated evacuation route.</span></article><article><strong>Fire</strong><span>Use PASS only if trained and it is safe: Pull the pin, Aim at the fire's base, Squeeze, and Sweep. Otherwise evacuate and alert responders.</span></article><article><strong>Flood / Typhoon</strong><span>Follow official warnings and pre-emptive evacuation instructions. Move to designated safe areas and never enter floodwater.</span></article></div><p class="panel-note">Review official advisories and local emergency-management guidance when maintaining municipal protocols.</p></section>
      <section class="panel program-protocol-panel"><div class="panel-header"><div><p class="eyebrow">RESIDENT-FACING RESOURCES</p><h2>Learning material repository</h2></div><button class="button button-primary" data-create="materials">＋ Add material</button></div><div class="material-library-grid">${data.materials.slice().sort((a, b) => a.title.localeCompare(b.title)).map(material => `<article class="material-library-card"><div class="material-card-meta"><span class="badge badge-blue">${escapeHTML(material.materialType)}</span>${badge(material.published ? "Published" : "Draft")}</div><h3>${escapeHTML(material.title)}</h3><p>${escapeHTML(material.description || material.disasterType || "Municipal learning resource")}</p><small>${escapeHTML(material.disasterType || "General preparedness")} · ${escapeHTML(material.audience || "Residents")}</small><div class="material-card-actions">${material.storagePath ? `<button class="button button-secondary" type="button" data-action="open-material" data-path="${escapeHTML(material.storagePath)}">Open upload ↗</button>` : material.url ? `<a class="button button-secondary" href="${escapeHTML(material.url)}" target="_blank" rel="noopener noreferrer">Open material ↗</a>` : ""}${actions("materials", material.id)}</div></article>`).join("") || `<div class="empty-state"><strong>No learning materials yet</strong>Add a document, presentation, video, hazard map, or family-preparedness guide link.</div>`}</div><p class="panel-note">Upload PDFs, images, and short videos to private workspace storage, or add an external HTTPS resource link.</p></section>` : ""}${canManageAssignedPrograms() ? `<section class="panel program-protocol-panel"><div class="panel-header"><div><p class="eyebrow">INSTRUCTOR RESOURCES</p><h2>Materials for assigned sessions</h2></div><span class="badge badge-blue">${data.materials.length} published</span></div><div class="material-library-grid">${data.materials.slice().sort((a, b) => a.title.localeCompare(b.title)).map(material => `<article class="material-library-card"><div class="material-card-meta"><span class="badge badge-blue">${escapeHTML(material.materialType)}</span><span>${escapeHTML(material.disasterType || "General preparedness")}</span></div><h3>${escapeHTML(material.title)}</h3><p>${escapeHTML(material.description || "Instructor learning resource")}</p><small>${escapeHTML(material.audience || "Municipal responders")}</small>${material.storagePath ? `<button class="button button-secondary" type="button" data-action="open-material" data-path="${escapeHTML(material.storagePath)}">View upload ↗</button>` : material.url ? `<a class="button button-secondary" href="${escapeHTML(material.url)}" target="_blank" rel="noopener noreferrer">View resource ↗</a>` : ""}</article>`).join("") || `<div class="empty-state"><strong>No published instructor materials</strong>Published municipal resources will be listed here.</div>`}</div><p class="panel-note">Only published links are available to instructors; uploaded files use private signed links.</p></section>` : ""}`;
  }
  function renderStaffActivityLog(types, title) {
    const records = data.staffActivities.filter(activity => types.includes(activity.operationType))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 20);
    return `<section class="panel staff-activity-log"><div class="panel-header"><div><p class="eyebrow">ACTIVITY LOG</p><h2>${escapeHTML(title)}</h2></div><span class="badge badge-blue">${records.length} recent</span></div>${records.map(activity => `<article class="staff-activity-row"><div><strong>${escapeHTML(activity.operationType)}</strong><span>${escapeHTML(byId("programs", activity.programId)?.title || "Assigned session")} · ${escapeHTML(activity.attendeeName || (activity.participantId ? participantName(activity.participantId) : ""))}</span></div><div>${activity.status ? badge(activity.status) : ""}<small>${formatDate(String(activity.createdAt || "").slice(0, 10))} ${escapeHTML(String(activity.createdAt || "").slice(11, 16))}</small></div><p>${escapeHTML(activity.details || activity.aarNotes || "No additional notes.")}${activity.zone ? ` · Zone: ${escapeHTML(activity.zone)}` : ""}${activity.specialNeeds?.length ? ` · Priority: ${escapeHTML(activity.specialNeeds.join(", "))}` : ""}</p></article>`).join("") || `<div class="empty-state"><strong>No activity recorded</strong>Activity entries will appear here after you submit a control, response, or field note.</div>`}</section>`;
  }
  function renderScenarios() {
    if (canManageAssignedPrograms()) {
      const assigned = data.programs.filter(program => program.scenarioId && byId("scenarios", program.scenarioId));
      const scenarioCards = assigned.map(program => {
        const scenario = byId("scenarios", program.scenarioId);
        const controls = data.staffActivities
          .filter(activity => activity.operationType === "Scenario control" && activity.programId === program.id && activity.scenarioId === scenario.id)
          .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        const currentState = controls[0]?.status || "Not deployed";
        const events = data.staffActivities.filter(activity => activity.programId === program.id && activity.scenarioId === scenario.id);
        return `<article class="panel staff-operation-card"><div class="panel-header"><div><p class="eyebrow">${escapeHTML(program.title)}</p><h2>${escapeHTML(scenario.title)}</h2></div>${badge(currentState)}</div><p>${escapeHTML(scenario.hazard)} · ${escapeHTML(scenario.severity)} · ${escapeHTML(scenario.affectedZone || program.zone || "Zone not specified")} · ${escapeHTML(scenario.occurrenceTime || "Time not specified")} · ${scenarioDecisionWindowSeconds(scenario)}s decision window</p><p>${escapeHTML(scenario.objectives || "No objectives recorded")}</p><div class="staff-operation-actions"><button class="button button-primary" data-action="staff-new" data-operation-type="Scenario control" data-status="Active" data-program-id="${program.id}" data-scenario-id="${scenario.id}">Activate</button><button class="button button-secondary" data-action="staff-new" data-operation-type="Scenario control" data-status="Paused" data-program-id="${program.id}" data-scenario-id="${scenario.id}">Pause</button><button class="button button-secondary" data-action="staff-new" data-operation-type="Scenario control" data-status="Completed" data-program-id="${program.id}" data-scenario-id="${scenario.id}">End exercise</button><button class="button button-secondary" data-action="staff-new" data-operation-type="Facilitator intervention" data-program-id="${program.id}" data-scenario-id="${scenario.id}">Add facilitator prompt</button><button class="button button-secondary" data-action="staff-new" data-operation-type="Simulation response" data-program-id="${program.id}" data-scenario-id="${scenario.id}">Log participant response</button></div><p class="panel-note">${events.length} manually recorded live exercise event${events.length === 1 ? "" : "s"}. Status and response updates are not automatic GPS or background tracking.</p></article>`;
      }).join("");
      content.innerHTML = `${pageHeader("STAFF · SCENARIO OPERATIONS", "Simulation deployment & live monitor", "Deploy only scenarios assigned to your training. Log facilitator prompts and participant responses as they occur.", `<button class="button button-secondary" data-navigate="programs">View assigned sessions</button>`)}
        <div class="callout"><span>ⓘ</span><span><strong>Supervised exercise only.</strong> Deployment controls record exercise state and instructor-entered events; they do not activate physical hazards or automatically track resident location.</span></div>
        <section class="staff-operation-grid">${scenarioCards || `<div class="panel empty-state"><strong>No scenario assigned</strong>Ask an Admin to assign a scenario to one of your training sessions before deployment.</div>`}</section>
        ${renderStaffActivityLog(["Scenario control", "Facilitator intervention", "Simulation response"], "Recent simulation events")}`;
      return;
    }
    const rows = data.scenarios.map(item => `<tr><td class="primary-cell">${escapeHTML(item.title)}<span class="secondary-cell scenario-details">${escapeHTML(item.objectives || "No objectives added")}</span></td><td>${escapeHTML(item.hazard)}</td><td>${badge(item.severity)}</td><td>${escapeHTML(item.affectedZone || "Not set")} · ${escapeHTML(item.occurrenceTime || "Not set")}</td><td>${item.decisionQuestion ? "Decision set" : item.steps ? "Steps defined" : "Not defined"}</td><td>${escapeHTML(item.duration)} min</td><td>${scenarioDecisionWindowSeconds(item)} sec</td>${actionsCell("scenarios", item.id)}</tr>`).join("");
    content.innerHTML = `${pageHeader("CAINTA, RIZAL · SCENARIO BUILDER", pageTitles.scenarios, canManageWorkspace() ? "Set hazard intensity, affected zone, decision timer, demo guide, and choice feedback for supervised drills." : "Review hazard simulations, assigned zones, objectives, and safety considerations.", canManageWorkspace() ? `<button class="button button-primary" data-create="scenarios">＋ Build scenario</button>` : "")}
      <div class="callout"><span>ⓘ</span><span><strong>Safety first.</strong> Keep exercises controlled and supervised. Clearly brief participants, identify a safety officer, and never introduce real hazards during a simulation.</span></div>
      <div class="toolbar"><label class="search-box"><span>⌕</span><input type="search" data-search="scenarios" placeholder="Search scenarios or hazard type" aria-label="Search scenarios"></label><select data-filter="scenarios" data-filter-key="hazard" aria-label="Filter scenarios by hazard"><option value="">All hazards</option>${uniqueValues(data.scenarios, "hazard").map(v => `<option>${escapeHTML(v)}</option>`).join("")}</select></div>
      ${tableShell(["Scenario", "Hazard", "Intensity", "Zone / time", "Decision prompt", "Duration", "Decision timer", "Actions"].filter((header) => canManageWorkspace() || header !== "Actions"), rows, "records-table")}`;
  }
  function renderParticipants() {
    if (canManageAssignedPrograms()) {
      renderStaffRoster();
      return;
    }
    const rows = data.participants.slice().sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)).map(item => {
      const needs = Array.isArray(item.specialNeeds) ? item.specialNeeds : [];
      return `<tr><td class="primary-cell">${escapeHTML(item.name)}<span class="secondary-cell">${escapeHTML(item.age ? `${item.age} years old` : "Age not recorded")} · ${escapeHTML(item.gender || "Gender not recorded")}</span></td><td>${escapeHTML(item.email)}<span class="secondary-cell">${escapeHTML(item.phone)}</span></td><td>${escapeHTML(item.zone || "Zone not recorded")}<span class="secondary-cell">${escapeHTML([item.address, item.barangay, item.municipality || "Cainta", item.province || "Rizal"].filter(Boolean).join(", "))}</span></td><td>${escapeHTML(item.participantType || item.affiliation || "Resident")}</td><td>${needs.length ? needs.map(need => badge(need)).join(" ") : "None recorded"}${item.specialNeedsNotes ? `<span class="secondary-cell">${escapeHTML(item.specialNeedsNotes)}</span>` : ""}</td><td>${escapeHTML(programName(item.programId))}</td><td>${badge(item.status)}</td>${actionsCell("participants", item.id)}</tr>`;
    }).join("");
    const isStaff = canManageAssignedPrograms();
    content.innerHTML = `${pageHeader(isStaff ? "ASSIGNED TRAINING ROSTER" : "CAINTA, RIZAL · RESIDENT DIRECTORY", isStaff ? "Assigned residents" : pageTitles.participants, isStaff ? "View resident enrollment and assistance flags for programs assigned to your instructor account." : canManageWorkspace() ? "Maintain the municipal resident directory, address zones, participant classifications, and priority evacuation flags." : "Review your training enrollment details.", canManageWorkspace() ? `<button class="button button-primary" data-create="participants">＋ Register resident</button>` : "")}
      ${renderGuestApplicationReviewPanel()}
      ${canManageWorkspace() ? `<div class="callout"><span>ⓘ</span><span>Priority evacuation flags contain sensitive personal information. Restrict access to authorized municipal and response personnel and collect only details needed for assistance.</span></div>` : ""}
      <div class="toolbar"><label class="search-box"><span>⌕</span><input type="search" data-search="participants" placeholder="Search name, email, phone, zone, or classification" aria-label="Search resident directory"></label><select data-filter="participants" data-filter-key="participantType" aria-label="Filter residents by classification"><option value="">All classifications</option>${uniqueValues(data.participants, "participantType").map(type => `<option>${escapeHTML(type)}</option>`).join("")}</select><select data-filter="participants" data-filter-key="status" aria-label="Filter residents by enrollment status"><option value="">All enrollment statuses</option><option>Confirmed</option><option>Pending</option></select></div>
      ${tableShell(["Resident / age / gender", "Contact", "Address / zone", "Classification", "Priority needs", "Training", "Enrollment", "Actions"].filter((header) => canManageWorkspace() || header !== "Actions"), rows, "records-table")}
      ${canManageWorkspace() ? renderStaffActivityLog(["Walk-in registration"], "Staff walk-in registration intake") : ""}`;
  }
  function renderStaffRoster() {
    const checkins = data.staffActivities.filter(activity => activity.operationType === "Attendance check-in")
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const walkIns = data.staffActivities.filter(activity => activity.operationType === "Walk-in registration")
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const rows = data.participants.slice().sort((a, b) => String(a.name).localeCompare(String(b.name))).map(person => {
      const recentCheckin = checkins.find(activity => activity.participantId === person.id && activity.programId === person.programId);
      const needs = Array.isArray(person.specialNeeds) ? person.specialNeeds : [];
      const zone = person.zone || byId("programs", person.programId)?.zone || "";
      return `<tr data-program-id="${escapeHTML(person.programId)}" data-zone="${escapeHTML(zone)}"><td class="primary-cell">${escapeHTML(person.name)}<span class="secondary-cell">${escapeHTML(person.age ? `${person.age} years old` : "Age not recorded")} · ${escapeHTML(person.gender || "Gender not recorded")}</span></td><td>${escapeHTML(person.phone || "No phone recorded")}<span class="secondary-cell">${escapeHTML(person.email || "")}</span></td><td>${escapeHTML(zone || "Zone not recorded")}<span class="secondary-cell">${escapeHTML([person.address, person.barangay].filter(Boolean).join(", "))}</span></td><td>${needs.length ? needs.map(need => badge(need)).join(" ") : "No priority flag"}${person.specialNeedsNotes ? `<span class="secondary-cell">${escapeHTML(person.specialNeedsNotes)}</span>` : ""}</td><td>${escapeHTML(programName(person.programId))}</td><td>${recentCheckin ? badge(recentCheckin.status || "Present") : badge("Not checked in")}</td><td>${recentCheckin ? `<button class="button button-secondary" data-action="edit" data-collection="staffActivities" data-id="${recentCheckin.id}">Update check-in</button>` : `<button class="button button-secondary" data-action="staff-new" data-operation-type="Attendance check-in" data-status="Present" data-program-id="${person.programId}" data-participant-id="${person.id}">Check in</button>`}</td></tr>`;
    }).join("");
    const walkInRows = walkIns.map(person => `<article class="staff-activity-row"><div><strong>${escapeHTML(person.attendeeName || "Walk-in participant")}</strong><span>${escapeHTML(person.programTitle || byId("programs", person.programId)?.title || "Assigned session")} · ${escapeHTML(person.zone || "Zone not recorded")}</span></div><div>${badge(person.status || "Registered")}<small>${formatDate(String(person.createdAt || "").slice(0, 10))}</small></div><p>${escapeHTML([person.phone, person.email, person.specialNeeds?.join(", ")].filter(Boolean).join(" · ") || "No additional details.")}</p></article>`).join("");
    content.innerHTML = `${pageHeader("STAFF · ASSIGNED ZONE ROSTER", "Resident roster & attendance", "View the residents enrolled in your assigned sessions, priority assistance flags, and manually recorded check-ins.", `<button class="button button-primary" data-action="staff-new" data-operation-type="Walk-in registration">＋ Register walk-in</button>`)}
      ${renderGuestApplicationReviewPanel()}
      <div class="callout"><span>ⓘ</span><span>Priority flags are sensitive personal information and should be used only for the assigned exercise and necessary evacuation support.</span></div>
      <section class="panel qr-scanner-panel"><div class="panel-header"><div><p class="eyebrow">OPTIONAL CAMERA CHECK-IN</p><h2>QR roster scanner</h2></div><div class="staff-operation-actions"><button class="button button-secondary" data-action="start-qr-scanner">Start camera scanner</button><button class="button button-secondary hidden" data-action="stop-qr-scanner">Stop scanner</button></div></div><p>Scan a resident QR containing their participant ID or <code>ONECAINTA:&lt;participant ID&gt;</code>. Camera scanning requires a supported browser and secure context; manual roster check-in remains available.</p><video class="qr-scanner-video hidden" playsinline muted aria-label="QR scanner camera preview"></video><p class="qr-scanner-status" aria-live="polite"></p></section>
      <div class="toolbar"><select data-staff-program-filter aria-label="Filter roster by assigned session"><option value="">All assigned sessions</option>${data.programs.map(program => `<option value="${escapeHTML(program.id)}">${escapeHTML(program.title)}</option>`).join("")}</select><select data-staff-zone-filter aria-label="Filter roster by assigned zone"><option value="">All assigned zones</option>${uniqueValues(data.programs, "zone").map(zone => `<option>${escapeHTML(zone)}</option>`).join("")}</select></div>
      ${tableShell(["Resident", "Contact", "Zone / address", "Priority assistance", "Assigned session", "Attendance", "Check-in"], rows, "records-table")}
      <section class="panel staff-activity-log"><div class="panel-header"><div><p class="eyebrow">ON-GROUND REGISTRATION</p><h2>Walk-in participants</h2></div><span class="badge badge-blue">${walkIns.length} registered</span></div>${walkInRows || `<div class="empty-state"><strong>No walk-ins registered</strong>Use Register walk-in to capture a participant who did not enroll online.</div>`}<p class="panel-note">Walk-ins are added to the participant directory and linked to this assigned training session.</p></section>`;
  }
  function averageScore(item) {
    const rubricScores = [item.preparedness, item.response, item.teamwork, item.safety, item.accuracy]
      .filter(score => Number.isFinite(Number(score)) && Number(score) >= 1);
    const rubricScore = rubricScores.length
      ? rubricScores.reduce((total, score) => total + Number(score), 0) / rubricScores.length * 20
      : 0;
    const targetSeconds = Number(data.evaluationSettings[0]?.targetResponseSeconds) || 120;
    const responseSeconds = Number(item.responseTimeSeconds);
    if (!Number.isFinite(responseSeconds) || responseSeconds <= 0) return Math.round(rubricScore);
    const responseScore = Math.min(100, targetSeconds / responseSeconds * 100);
    return Math.round(rubricScore * 0.8 + responseScore * 0.2);
  }
  function evaluationRecommendations(item) {
    const recommendations = [];
    if (Number(item.preparedness) < 3) recommendations.push("Review preparedness guides before the next drill.");
    if (Number(item.response) < 3) recommendations.push("Practice recognizing alerts and following official instructions.");
    if (Number(item.teamwork) < 3) recommendations.push("Practice clear communication and assigned team roles.");
    if (Number(item.safety) < 3 || Number(item.accuracy) < 3) recommendations.push("Repeat the safety protocols and evacuation route exercise.");
    const targetSeconds = Number(data.evaluationSettings[0]?.targetResponseSeconds) || 120;
    if (Number(item.responseTimeSeconds) > targetSeconds) recommendations.push("Practice the response sequence to improve response time.");
    return recommendations.length ? recommendations : ["Maintain safe decisions and continue participating in municipal preparedness activities."];
  }
  function renderEvaluations() {
    if (canManageAssignedPrograms()) {
      const reviews = data.staffActivities.filter(activity =>
        ["Instructor self-assessment", "Peer review"].includes(activity.operationType)
      ).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const guestDrillRows = data.guestDrillResults.map(item => `<tr><td class="primary-cell">${escapeHTML(data.guestApplications.find(application => application.userId === item.userId)?.fullName || "Guest participant")}<span class="secondary-cell">${escapeHTML(byId("programs", item.programId)?.title || "Assigned program")}</span></td><td>${escapeHTML(byId("scenarios", item.scenarioId)?.title || "Simulation")}<span class="secondary-cell">${formatDate(String(item.createdAt || "").slice(0, 10))}</span></td><td>${escapeHTML(item.accuracyScore)}%</td><td>${escapeHTML(item.responseScore)}% · ${escapeHTML(item.responseTimeSeconds)} sec</td><td>${escapeHTML(item.proceduralScore)}%</td><td class="score-pill">${escapeHTML(item.finalScore)}%</td></tr>`).join("");
      const feedbackScores = reviews.filter(item => item.operationType === "Instructor self-assessment")
        .flatMap(item => [item.preparedness, item.facilitation, item.teamwork].map(Number))
        .filter(Number.isFinite);
      const selfAverage = feedbackScores.length
        ? (feedbackScores.reduce((sum, score) => sum + score, 0) / feedbackScores.length).toFixed(1)
        : "—";
      const reviewRows = reviews.map(item => `<article class="staff-activity-row"><div><strong>${escapeHTML(item.operationType)}</strong><span>${escapeHTML(byId("programs", item.programId)?.title || "Assigned session")}${item.peerName ? ` · Peer: ${escapeHTML(item.peerName)}` : ""}</span></div><div><span class="rating-stars" aria-label="${escapeHTML([item.preparedness, item.facilitation, item.teamwork].filter(Boolean).join(", "))} out of 5">${escapeHTML([item.preparedness, item.facilitation, item.teamwork].filter(Boolean).join(" / "))} / 5</span><small>${formatDate(String(item.createdAt || "").slice(0, 10))}</small></div><p>${escapeHTML(item.details || item.aarNotes || "No written notes.")}</p></article>`).join("");
      const residentFeedback = data.trainingFeedback.slice()
        .sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const residentRating = residentFeedback.length
        ? (residentFeedback.reduce((sum, item) => sum + Number(item.rating), 0) / residentFeedback.length).toFixed(1)
        : "—";
      const residentFeedbackRows = residentFeedback.map(item => `<article class="staff-activity-row"><div><strong>${escapeHTML(byId("programs", item.programId)?.title || "Assigned session")}</strong><span>${formatDate(item.date)}</span></div><div><span class="rating-stars" aria-label="${escapeHTML(item.rating)} out of 5">${"★".repeat(Number(item.rating))}${"☆".repeat(5 - Number(item.rating))}</span><small>${escapeHTML(item.rating)} / 5</small></div><p>${escapeHTML(item.comment || "No written comment.")}</p></article>`).join("");
      const residentEvaluations = data.evaluations.slice()
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
      const passingScore = Number(data.evaluationSettings[0]?.passingScore) || 80;
      const residentEvaluationRows = residentEvaluations.map(item => {
        const score = averageScore(item);
        const participant = data.participants.find(person => person.id === item.participantId);
        return `<tr><td class="primary-cell">${escapeHTML(participantName(item.participantId))}<span class="secondary-cell">${escapeHTML(programName(participant?.programId))}</span></td><td>${escapeHTML(scenarioName(item.scenarioId))}<span class="secondary-cell">${formatDate(item.date)}</span></td><td>${escapeHTML(item.preparedness)} / 5 · ${escapeHTML(item.response)} / 5 · ${escapeHTML(item.teamwork)} / 5</td><td>${escapeHTML(item.safety)} / 5 · ${escapeHTML(item.accuracy)} / 5</td><td>${item.responseTimeSeconds ? `${escapeHTML(item.responseTimeSeconds)} sec` : "Not recorded"}</td><td class="score-pill">${score}%<span class="secondary-cell">${badge(score >= passingScore ? "Meets target" : "Below target")}</span></td><td>${escapeHTML(item.feedback || "No instructor remarks.")}<span class="secondary-cell">${escapeHTML(evaluationRecommendations(item).join(" "))}</span></td></tr>`;
      }).join("");
      const aiAssessmentRows = data.aiAssessments.map(item => `<tr><td class="primary-cell">${escapeHTML(participantName(item.participant_id))}<span class="secondary-cell">${escapeHTML(item.hazard)} · ${formatDate(String(item.created_at || "").slice(0, 10))}</span></td><td>${escapeHTML(item.accuracy_score)}/100</td><td>${escapeHTML(item.response_time_seconds)} sec · ${escapeHTML(item.response_score)}/100</td><td>${item.procedural_score == null ? "Not configured" : `${escapeHTML(item.procedural_score)}/100`}</td><td class="score-pill">${escapeHTML(item.final_score)}/100<span class="secondary-cell">${escapeHTML(item.readiness_class)}</span></td><td>${escapeHTML(Array.isArray(item.knowledge_gaps) ? item.knowledge_gaps.join(", ") : "") || "No gaps recorded"}<span class="secondary-cell">${escapeHTML(item.feedback)}</span></td></tr>`).join("");
      const knowledgeGaps = instructorRubricFields.map(field => {
        const scores = residentEvaluations.map(item => Number(item[field.key]))
          .filter(score => Number.isFinite(score) && score >= 1 && score <= 5);
        return {
          label: field.label,
          belowTarget: scores.filter(score => score < 3).length,
          average: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null
        };
      }).sort((a, b) => b.belowTarget - a.belowTarget || (a.average ?? 6) - (b.average ?? 6));
      const knowledgeGapMarkup = knowledgeGaps.map(gap => `<article class="staff-gap-card"><div><strong>${escapeHTML(gap.label)}</strong><span>${gap.belowTarget} rating${gap.belowTarget === 1 ? "" : "s"} below 3/5</span></div><p>${gap.average === null ? "No ratings recorded." : `Assigned-resident average: ${gap.average.toFixed(1)} / 5`}</p></article>`).join("");
      content.innerHTML = `${pageHeader("STAFF · INSTRUCTOR REVIEWS", "Resident assessments & feedback", "Review recorded scores and resident comments for assigned programs, then complete your instructor and peer reviews.", `<button class="button button-primary" data-action="staff-new" data-operation-type="Instructor self-assessment">＋ Self-assessment</button><button class="button button-secondary" data-action="staff-new" data-operation-type="Peer review">＋ Peer review</button>`)}
        <section class="panel staff-resident-assessments"><div class="panel-header"><div><p class="eyebrow">ASSIGNED GUEST PARTICIPANTS · READ ONLY</p><h2>Guest simulation results</h2></div><span class="badge badge-blue">${data.guestDrillResults.length} results</span></div><p class="panel-note">Guest results are limited to programs assigned to your instructor account. Guest records remain separate from Resident records.</p><div class="table-wrap"><table><thead><tr><th>Guest / program</th><th>Simulation / date</th><th>Accuracy</th><th>Response</th><th>Procedure</th><th>Overall</th></tr></thead><tbody>${guestDrillRows || emptyRow(6, "No Guest simulation results", "Approved Guest results from your assigned programs will appear here.")}</tbody></table></div></section>
        <section class="panel staff-resident-assessments"><div class="panel-header"><div><p class="eyebrow">ASSIGNED RESIDENTS · READ ONLY</p><h2>Instructor-recorded assessment review</h2></div><span class="badge badge-blue">${residentEvaluations.length} results</span></div><div class="callout"><span>ⓘ</span><span>These are instructor-recorded rubric scores with rule-based suggestions, not AI-generated assessments. Staff can review assigned results; score editing and approval overrides remain Admin-controlled.</span></div><div class="table-wrap"><table><thead><tr><th>Resident / program</th><th>Scenario / date</th><th>Preparedness / response / teamwork</th><th>Safety / accuracy</th><th>Response time</th><th>Score / target</th><th>Instructor remarks &amp; suggestions</th></tr></thead><tbody>${residentEvaluationRows || emptyRow(7, "No resident assessments yet", "Assigned resident results appear after an Admin records an evaluation.")}</tbody></table></div></section>
        <section class="panel staff-resident-assessments"><div class="panel-header"><div><p class="eyebrow">KABALIKAT AI · PRACTICE RUBRIC</p><h2>Automated practice assessments</h2></div><span class="badge badge-blue">${data.aiAssessments.length} results</span></div><p class="panel-note">Scores, classification, and feedback are calculated locally by a transparent rubric. No external AI provider is used. This is not a validated machine-learning model. Results are visible only for residents assigned to your sessions.</p><div class="table-wrap"><table><thead><tr><th>Resident / hazard</th><th>Accuracy</th><th>Response</th><th>Procedure</th><th>Overall</th><th>Learning gaps &amp; feedback</th></tr></thead><tbody>${aiAssessmentRows || emptyRow(6, aiAssessmentsUnavailable ? "AI assessment storage is not installed" : "No assigned practice assessments", aiAssessmentsUnavailable ? "Apply the KABALIKAT AI migration to enable this review." : "Resident practice results will appear after a scored scenario.")}</tbody></table></div></section>
        <section class="panel staff-knowledge-gaps"><div class="panel-header"><div><p class="eyebrow">INSTRUCTOR RUBRIC TRENDS</p><h2>Follow-up learning areas</h2></div><span class="badge badge-blue">${residentEvaluations.length} evaluated residents</span></div><p class="panel-note">Counts ratings below 3/5 across your assigned residents. Individual answer choices are not stored, so this is not question-level analytics or an AI finding.</p><div class="staff-gap-grid">${knowledgeGapMarkup}</div></section>
        <section class="stats-grid" aria-label="Instructor review summary"><article class="stat-card"><div class="stat-top"><span class="stat-label">Self-assessments</span><span class="stat-icon">☆</span></div><p class="stat-value">${reviews.filter(item => item.operationType === "Instructor self-assessment").length}</p><p class="stat-note">Submitted for assigned sessions</p></article><article class="stat-card"><div class="stat-top"><span class="stat-label">Peer reviews</span><span class="stat-icon">♙</span></div><p class="stat-value">${reviews.filter(item => item.operationType === "Peer review").length}</p><p class="stat-note">Co-responder feedback entries</p></article><article class="stat-card"><div class="stat-top"><span class="stat-label">Self-rating average</span><span class="stat-icon">★</span></div><p class="stat-value">${selfAverage}<span class="stat-unit"> / 5</span></p><p class="stat-note">Based on your submitted self-assessments</p></article></section>
        <section class="panel staff-activity-log"><div class="panel-header"><div><p class="eyebrow">PERSONAL REVIEW HISTORY</p><h2>Self &amp; peer assessments</h2></div></div>${reviewRows || `<div class="empty-state"><strong>No instructor reviews yet</strong>Submit a self-assessment or peer review after an assigned training session.</div>`}</section>
        <section class="panel staff-activity-log"><div class="panel-header"><div><p class="eyebrow">RESIDENT FEEDBACK</p><h2>Performance feedback viewer</h2></div><span class="badge badge-blue">${residentFeedback.length} responses</span></div><div class="account-summary-strip"><span>Average resident rating <strong>${residentRating} / 5</strong></span></div>${residentFeedbackRows || `<div class="empty-state"><strong>No resident feedback yet</strong>Ratings and comments appear after residents review completed sessions.</div>`}</section>`;
      return;
    }
    const passingScore = Number(data.evaluationSettings[0]?.passingScore) || 80;
    const rows = data.evaluations.slice().sort((a, b) => b.date.localeCompare(a.date)).map(item => {
      const score = averageScore(item);
      const passed = score >= passingScore;
      return `<tr><td class="primary-cell">${escapeHTML(participantName(item.participantId))}<span class="secondary-cell">${escapeHTML(scenarioName(item.scenarioId))}</span></td><td>${formatDate(item.date)}</td><td>${item.preparedness} / 5</td><td>${item.response} / 5</td><td>${item.accuracy ?? "—"} / 5</td><td>${item.responseTimeSeconds ? `${escapeHTML(item.responseTimeSeconds)} sec` : "—"}</td><td class="score-pill">${score}%</td><td>${badge(passed ? "Passed" : "Needs improvement")}${passed ? `<span class="secondary-cell">Certificate eligible · ${escapeHTML(data.evaluationSettings[0]?.certificateTitle || "Certificate of Completion")}</span>` : ""}<span class="secondary-cell">${escapeHTML(evaluationRecommendations(item).join(" "))}</span></td>${actionsCell("evaluations", item.id)}</tr>`;
    }).join("");
    const feedbackByInstructor = new Map();
    data.trainingFeedback.forEach(item => {
      const entries = feedbackByInstructor.get(item.instructorId) || [];
      entries.push(item);
      feedbackByInstructor.set(item.instructorId, entries);
    });
    const instructorFeedbackRows = [...feedbackByInstructor.entries()].map(([instructorId, entries]) => {
      const average = entries.reduce((sum, item) => sum + Number(item.rating), 0) / entries.length;
      const instructorName = staffProfiles.find(profile => profile.id === instructorId)?.full_name || "Instructor";
      const comments = entries.filter(item => item.comment)
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .slice(0, 3)
        .map(item => `<li>${escapeHTML(item.comment)}</li>`).join("");
      return `<article class="staff-activity-row"><div><strong>${escapeHTML(instructorName)}</strong><span>${entries.length} resident rating${entries.length === 1 ? "" : "s"}</span></div><div><span class="rating-stars" aria-label="${average.toFixed(1)} out of 5">${"★".repeat(Math.round(average))}${"☆".repeat(5 - Math.round(average))}</span><small>${average.toFixed(1)} / 5</small></div>${comments ? `<ul>${comments}</ul>` : `<p>No written comments.</p>`}</article>`;
    }).join("");
    content.innerHTML = `${pageHeader("MUNICIPAL DRILL PERFORMANCE", pageTitles.evaluations, canManageWorkspace() ? "Score resident preparedness, safety-protocol accuracy, teamwork, and response time; review automatic recommendations and certificate eligibility." : "Review your recorded drill scores and instructor feedback.", canManageWorkspace() ? `<button class="button button-secondary" data-create="evaluationSettings">${data.evaluationSettings.length ? "⚙ Edit scoring & certificate settings" : "⚙ Configure scoring & certificates"}</button><button class="button button-primary" data-create="evaluations">＋ Add evaluation</button>` : "")}
      <div class="callout"><span>ⓘ</span><span><strong>Rubric:</strong> preparedness, response, teamwork, safety, and protocol accuracy are rated 1–5. Together they contribute 80% of the score; response time contributes 20% against the configured target. Passing residents are marked certificate-eligible; downloadable PDFs and QR verification require a configured certificate service.</span></div>
      <div class="toolbar"><label class="search-box"><span>⌕</span><input type="search" data-search="evaluations" placeholder="Search participant or scenario" aria-label="Search evaluations"></label></div>
      ${data.evaluationSettings.length ? `<div class="account-summary-strip evaluation-settings-strip"><span>Target response time <strong>${escapeHTML(data.evaluationSettings[0].targetResponseSeconds)} sec</strong></span><span>Passing score <strong>${escapeHTML(passingScore)}%</strong></span><span>Certificate <strong>${escapeHTML(data.evaluationSettings[0].certificateTitle)}</strong></span></div>` : ""}
      ${canManageWorkspace() ? `<section class="panel staff-activity-log"><div class="panel-header"><div><p class="eyebrow">INSTRUCTOR PERFORMANCE</p><h2>Resident satisfaction ratings</h2></div><span class="badge badge-blue">${data.trainingFeedback.length} responses</span></div>${instructorFeedbackRows || `<div class="empty-state"><strong>No resident feedback yet</strong>Ratings from completed municipal sessions will appear here.</div>`}</section>` : ""}
      ${tableShell(["Resident / scenario", "Date", "Preparedness", "Response", "Accuracy", "Response time", "Overall", "Result & recommendations", "Actions"].filter((header) => canManageWorkspace() || header !== "Actions"), rows, "records-table")}`;
  }
  function staffFieldReports() {
    return data.staffActivities.filter(activity =>
      ["Field incident", "Headcount & AAR"].includes(activity.operationType)
    ).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }
  function renderReports() {
    if (canManageAssignedPrograms()) {
      const fieldReports = staffFieldReports();
      content.innerHTML = `${pageHeader("STAFF · FIELD REPORTING", "Field incidents & after-action notes", "Record on-ground hazards, zone headcounts, and recommendations for Admin review.", `<div class="field-report-header-actions"><div class="field-report-primary-actions"><button class="button button-secondary" data-action="generate-ai-report-summary">Generate AI draft summary</button><button class="button button-primary" data-action="staff-new" data-operation-type="Field incident">＋ Log field incident</button></div><div class="field-report-export-actions"><button class="button button-secondary" data-action="export-staff-field-reports">↓ Export CSV</button><button class="button button-secondary" data-action="print-staff-field-reports">Print / Save PDF</button></div><button class="button button-secondary" data-action="staff-new" data-operation-type="Headcount &amp; AAR">＋ Submit headcount &amp; AAR</button></div>`)}
        <div class="callout"><span>ⓘ</span><span>Report observations factually. Headcount totals must reconcile. These entries are staff-submitted field reports, not automatic live sensor data.</span></div>
        <section class="panel ai-report-summary"><div class="panel-header"><div><p class="eyebrow">LOCAL SYSTEM DATA · HUMAN REVIEW REQUIRED</p><h2>After-action draft</h2></div></div><p data-ai-report-summary-text aria-live="polite">Generate a concise template summary from approved aggregate data. No external AI provider is used.</p></section>
        <section class="stats-grid" aria-label="Field reporting summary"><article class="stat-card"><div class="stat-top"><span class="stat-label">Incident observations</span><span class="stat-icon">⚑</span></div><p class="stat-value">${fieldReports.filter(item => item.operationType === "Field incident").length}</p><p class="stat-note">Across assigned sessions</p></article><article class="stat-card"><div class="stat-top"><span class="stat-label">Headcount / AAR submissions</span><span class="stat-icon">▧</span></div><p class="stat-value">${fieldReports.filter(item => item.operationType === "Headcount & AAR").length}</p><p class="stat-note">Available to municipal Admin</p></article></section>
        ${renderStaffActivityLog(["Field incident", "Headcount & AAR"], "Submitted field notes")}`;
      return;
    }
    const cards = data.reports.slice().sort((a, b) => b.date.localeCompare(a.date)).map(item => {
      const attendanceRate = item.targetPopulation ? Math.round(Number(item.attendance) / Number(item.targetPopulation) * 100) : null;
      return `<article class="report-card"><div><h3>${escapeHTML(item.title)} ${badge(item.outcome)}</h3><p>${formatDate(item.date)} · ${escapeHTML(item.startTime || "Start time not recorded")}–${escapeHTML(item.endTime || "End time not recorded")} · ${escapeHTML(item.location)} · ${escapeHTML(scenarioName(item.scenarioId))}<br>${escapeHTML(item.attendance)} attended${item.targetPopulation ? ` of ${escapeHTML(item.targetPopulation)} target (${attendanceRate}%)` : ""} · ${escapeHTML(item.summary)}</p><div class="report-headcount"><span><strong>${escapeHTML(item.safeCount ?? 0)}</strong> safe</span><span><strong>${escapeHTML(item.missingCount ?? 0)}</strong> missing</span><span><strong>${escapeHTML(item.injuredCount ?? 0)}</strong> injured</span></div>${item.bottlenecks ? `<p><strong>Bottlenecks:</strong> ${escapeHTML(item.bottlenecks)}</p>` : ""}${item.aarNotes ? `<p><strong>After-action review:</strong> ${escapeHTML(item.aarNotes)}</p>` : ""}${item.incidents ? `<p><strong>Incidents:</strong> ${escapeHTML(item.incidents)}</p>` : ""}</div><div class="report-card-actions">${canManageWorkspace() ? `<button class="icon-action" data-action="edit" data-collection="reports" data-id="${item.id}" aria-label="Edit report" title="Edit">✎</button>` : ""}<button class="icon-action" data-action="print-report" data-id="${item.id}" aria-label="Print report" title="Print">▧</button>${canManageWorkspace() ? `<button class="icon-action delete" data-action="delete" data-collection="reports" data-id="${item.id}" aria-label="Delete report" title="Delete">×</button>` : ""}</div></article>`;
    }).join("");
    content.innerHTML = `${pageHeader("DRILL REPORTING", pageTitles.reports, canManageWorkspace() ? "Document attendance, outcomes, incidents, and lessons learned; print or export your records." : "Review drill outcomes and lessons learned; print or export reports.", `<button class="button button-secondary" data-action="generate-ai-report-summary">Generate AI draft summary</button><button class="button button-secondary" data-action="export-reports">↓ Export CSV</button>${canManageWorkspace() ? `<button class="button button-primary" data-create="reports">＋ New report</button>` : ""}`)}
      <div class="callout"><span>ⓘ</span><span>Reports help identify what worked and what needs improvement. Record incidents factually, protect personal information, and share reports only with authorized people.</span></div>
      ${canManageWorkspace() ? `<section class="panel ai-report-summary"><div class="panel-header"><div><p class="eyebrow">LOCAL SYSTEM DATA · HUMAN REVIEW REQUIRED</p><h2>After-action draft</h2></div></div><p data-ai-report-summary-text aria-live="polite">Generate a concise template summary from approved aggregate data. No external AI provider is used.</p></section>` : ""}
      <section class="panel">${cards || `<div class="empty-state"><strong>No drill reports yet</strong>Record your first exercise outcome to build an after-action history.</div>`}</section>
      ${canManageWorkspace() ? `<section class="panel staff-activity-log"><div class="panel-header"><div><p class="eyebrow">RESIDENT SAFETY CHECK-INS</p><h2>Latest household status reports</h2></div><span class="badge badge-blue">${data.residentCheckins.length} check-ins</span></div>${data.residentCheckins.slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).map(checkin => {
        const household = data.residentHouseholds.find(item => item.userId === checkin.userId);
        const severity = checkin.status === "Needs Assistance" ? "Needs Assistance" : checkin.status;
        return `<article class="staff-activity-row"><div><strong>${escapeHTML(household?.name || "Resident account")}</strong><span>${escapeHTML([household?.barangay, household?.zone].filter(Boolean).join(" · ") || "Location not provided")}</span></div><div>${badge(severity)}<small>${formatDate(String(checkin.updatedAt || "").slice(0, 10))} ${escapeHTML(String(checkin.updatedAt || "").slice(11, 16))}</small></div></article>`;
      }).join("") || `<div class="empty-state"><strong>No resident status reports</strong>Resident check-ins will appear here when submitted.</div>`}<p class="panel-note">These check-ins are not emergency-dispatch alerts. Follow up through authorized municipal channels.</p></section>${renderStaffActivityLog(["Field incident", "Headcount & AAR"], "Staff field reports & AAR submissions")}` : ""}`;
  }
  function uniqueValues(items, key) { return [...new Set(items.map(item => item[key]).filter(Boolean))].sort(); }
  async function renderAnnouncements() {
    if (!canManageWorkspace()) {
      currentPage = "dashboard";
      render();
      return;
    }
    if (workspaceOffline || !navigator.onLine) {
      content.innerHTML = `${pageHeader("ADMIN · BROADCAST", pageTitles.announcements, "Publish role-targeted in-app notices to the One Cainta workspace.")}<div class="panel empty-state"><strong>Connect to manage announcements</strong>Broadcasts require an online Admin session.</div>`;
      return;
    }
    const { data: announcements, error } = await supabaseClient.from("workspace_announcements")
      .select("id,title,message,target_roles,published,expires_at,created_at,updated_at")
      .order("created_at", { ascending: false }).limit(200);
    if (error) {
      console.error("Unable to load Admin announcements:", error);
      content.innerHTML = `${pageHeader("ADMIN · BROADCAST", pageTitles.announcements, "Publish role-targeted in-app notices to the One Cainta workspace.")}<div class="panel empty-state"><strong>Announcements are unavailable</strong>${escapeHTML(error.message)}<p>Apply the announcements and emergency-resources migration before using this module.</p></div>`;
      return;
    }
    adminAnnouncements = announcements || [];
    const rows = adminAnnouncements.map(item => `<article class="admin-announcement-row">
      <div><div class="admin-announcement-heading"><h3>${escapeHTML(item.title)}</h3>${badge(item.published ? "Published" : "Draft")}</div><p>${escapeHTML(item.message)}</p><small>Audience: ${escapeHTML(item.target_roles.map(role => roleLabel(role)).join(", "))} · ${item.expires_at ? `Expires ${formatDate(item.expires_at.slice(0, 10))}` : "No expiry"}</small></div>
      <div class="admin-announcement-actions"><button class="button button-secondary" type="button" data-action="edit-announcement" data-id="${escapeHTML(item.id)}">Edit</button><button class="button button-danger" type="button" data-action="delete-announcement" data-id="${escapeHTML(item.id)}">Delete</button></div>
    </article>`).join("");
    content.innerHTML = `${pageHeader("ADMIN · BROADCAST", pageTitles.announcements, "Publish role-targeted in-app notices to Residents, Staff, or all workspace accounts.")}
      <div class="callout"><span>ⓘ</span><span>Published announcements create in-app notifications for the selected roles. This page does not send email or SMS. Keep advisories factual and verify emergency instructions before publishing.</span></div>
      <section class="panel"><div class="panel-header"><div><p class="eyebrow">ADMIN ONLY</p><h2 data-announcement-form-title>Create announcement</h2></div></div>
        <form class="admin-announcement-form" data-announcement-form>
          <input type="hidden" name="id">
          <label>Title<input class="form-control" name="title" maxlength="140" required></label>
          <label>Message<textarea class="form-control" name="message" maxlength="3000" rows="5" required></textarea></label>
          <fieldset><legend>Target roles</legend><label><input type="checkbox" name="targetRoles" value="user"> Residents</label><label><input type="checkbox" name="targetRoles" value="guest"> Guests / Non-Residents</label><label><input type="checkbox" name="targetRoles" value="staff"> Staff / Instructors</label><label><input type="checkbox" name="targetRoles" value="admin"> Admins</label></fieldset>
          <label>Optional expiry<input class="form-control" name="expiresAt" type="datetime-local"></label>
          <label class="inline-checkbox"><input type="checkbox" name="published"> Publish immediately</label>
          <div class="form-actions"><button class="button button-primary" type="submit">Save announcement</button><button class="button button-secondary" type="reset">Clear form</button></div>
        </form>
      </section>
      <section class="panel admin-announcement-list"><div class="panel-header"><h2>Announcements</h2><span class="badge badge-blue">${adminAnnouncements.length} records</span></div>${rows || `<div class="empty-state"><strong>No announcements yet</strong>Create a role-targeted in-app notice above.</div>`}</section>`;
    content.querySelector("[data-announcement-form]")?.addEventListener("reset", () => {
      content.querySelector("[data-announcement-form-title]").textContent = "Create announcement";
    });
  }
  function editAnnouncement(id) {
    const item = adminAnnouncements.find(announcement => announcement.id === id);
    const form = content.querySelector("[data-announcement-form]");
    if (!item || !form) return;
    form.elements.namedItem("id").value = item.id;
    form.elements.namedItem("title").value = item.title;
    form.elements.namedItem("message").value = item.message;
    form.elements.namedItem("expiresAt").value = item.expires_at
      ? new Date(new Date(item.expires_at).getTime() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
      : "";
    form.elements.namedItem("published").checked = item.published;
    form.querySelectorAll("input[name='targetRoles']").forEach(input => {
      input.checked = item.target_roles.includes(input.value);
    });
    content.querySelector("[data-announcement-form-title]").textContent = "Edit announcement";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function saveAnnouncement(form) {
    const formData = new FormData(form);
    const roles = formData.getAll("targetRoles").filter(role => ["user", "guest", "staff", "admin"].includes(String(role)));
    if (!roles.length) {
      showToast("Select at least one target role.", true);
      return;
    }
    const expiresLocal = String(formData.get("expiresAt") || "");
    const expiresAt = expiresLocal ? new Date(expiresLocal).toISOString() : null;
    const id = String(formData.get("id") || "");
    const values = {
      title: String(formData.get("title") || "").trim(),
      message: String(formData.get("message") || "").trim(),
      target_roles: roles,
      published: formData.get("published") === "on",
      expires_at: expiresAt,
      updated_at: new Date().toISOString()
    };
    const query = id
      ? supabaseClient.from("workspace_announcements").update(values).eq("id", id)
      : supabaseClient.from("workspace_announcements").insert({ ...values, created_by: currentProfile.id });
    const { error } = await query;
    if (error) {
      console.error("Unable to save Admin announcement:", error);
      showToast(`Announcement was not saved: ${error.message}`, true);
      return;
    }
    showToast(values.published ? "Announcement published to the selected in-app audiences." : "Announcement saved as a draft.");
    await renderAnnouncements();
  }
  async function deleteAnnouncement(id) {
    if (!canManageWorkspace() || !window.confirm("Delete this announcement? This cannot be undone.")) return;
    const { error } = await supabaseClient.from("workspace_announcements").delete().eq("id", id);
    if (error) {
      console.error("Unable to delete Admin announcement:", error);
      showToast(`Announcement was not deleted: ${error.message}`, true);
      return;
    }
    showToast("Announcement deleted.");
    await renderAnnouncements();
  }
  async function renderSystemSettings() {
    if (!canManageWorkspace()) {
      currentPage = "dashboard";
      render();
      return;
    }
    if (workspaceOffline || !navigator.onLine) {
      content.innerHTML = `${pageHeader("ADMIN · SYSTEM ADMINISTRATION", pageTitles["system-settings"], "Configure verified community emergency information and review platform controls.")}<div class="panel empty-state"><strong>Connect to manage system settings</strong>Emergency resources require an online Admin session.</div>`;
      return;
    }
    const { data: resources, error } = await supabaseClient.from("community_emergency_resources")
      .select("id,resource_type,title,barangay,address,phone,details,source_url,is_verified,verified_at,updated_at")
      .order("resource_type").order("title");
    if (error) {
      console.error("Unable to load emergency resources:", error);
      content.innerHTML = `${pageHeader("ADMIN · SYSTEM ADMINISTRATION", pageTitles["system-settings"], "Configure verified community emergency information and review platform controls.")}<div class="panel empty-state"><strong>Emergency directory is unavailable</strong>${escapeHTML(error.message)}<p>Apply the announcements and emergency-resources migration before using this module.</p></div>`;
      return;
    }
    emergencyResources = resources || [];
    const rows = emergencyResources.map(resource => `<article class="admin-resource-row">
      <div><div class="admin-announcement-heading"><h3>${escapeHTML(resource.title)}</h3>${badge(resource.is_verified ? "Verified" : "Unverified")}</div><p>${escapeHTML(resource.resource_type === "hotline" ? "Hotline" : "Evacuation center")} · ${escapeHTML(resource.barangay || "Barangay not set")}</p>${resource.address ? `<p>${escapeHTML(resource.address)}</p>` : ""}${resource.phone ? `<p>Contact: ${escapeHTML(resource.phone)}</p>` : ""}${resource.details ? `<p>${escapeHTML(resource.details)}</p>` : ""}<a href="${escapeHTML(resource.source_url)}" target="_blank" rel="noopener noreferrer">Open verification source ↗</a></div>
      <div class="admin-announcement-actions"><button class="button button-secondary" type="button" data-action="edit-emergency-resource" data-id="${escapeHTML(resource.id)}">Edit</button><button class="button button-danger" type="button" data-action="delete-emergency-resource" data-id="${escapeHTML(resource.id)}">Delete</button></div>
    </article>`).join("");
    content.innerHTML = `${pageHeader("ADMIN · SYSTEM ADMINISTRATION", pageTitles["system-settings"], "Manage verified public emergency information and understand which controls are owned by Supabase.")}
      <div class="callout"><span>ⓘ</span><span>Only records marked Verified are visible to Residents and Staff or supplied as local facts to KABALIKAT AI. Verify every location, route, phone number, and source with an authorized municipal official before marking it verified.</span></div>
      <section class="panel"><div class="panel-header"><div><p class="eyebrow">PUBLIC SAFETY DIRECTORY</p><h2 data-emergency-resource-form-title>Add emergency resource</h2></div></div>
        <form class="admin-resource-form" data-emergency-resource-form>
          <input type="hidden" name="id">
          <label>Resource type<select class="form-control" name="resourceType" required><option value="evacuation_center">Evacuation center</option><option value="hotline">Emergency hotline</option></select></label>
          <label>Name / service<input class="form-control" name="title" maxlength="140" required></label>
          <label>Barangay<input class="form-control" name="barangay" maxlength="100"></label>
          <label>Address<input class="form-control" name="address" maxlength="300"></label>
          <label>Phone number<input class="form-control" name="phone" maxlength="50"></label>
          <label>Details / hours<textarea class="form-control" name="details" maxlength="1000" rows="3"></textarea></label>
          <label>Official HTTPS verification source<input class="form-control" name="sourceUrl" type="url" pattern="https://.*" maxlength="1000" required placeholder="https://..."></label>
          <label class="inline-checkbox"><input type="checkbox" name="verified"> Mark verified (only after official confirmation)</label>
          <div class="form-actions"><button class="button button-primary" type="submit">Save resource</button><button class="button button-secondary" type="reset">Clear form</button></div>
        </form>
      </section>
      <section class="panel admin-resource-list"><div class="panel-header"><h2>Emergency directory</h2><span class="badge badge-blue">${emergencyResources.length} records</span></div>${rows || `<div class="empty-state"><strong>No emergency resources configured</strong>Local hotline and evacuation guidance stays disabled until an Admin adds and verifies official information.</div>`}</section>
      <section class="panel"><div class="panel-header"><h2>Platform security controls</h2><span class="badge badge-amber">Supabase managed</span></div><p>Password rules, account sign-in methods, and authentication/session controls are enforced by Supabase Auth and its database policies. This app does not expose a control to change OTP expiry or provider security from the browser. Review those settings in the Supabase Dashboard; do not treat display-only account status as a sign-in block.</p><p class="panel-note">Branding and language defaults are currently shipped with the application and are not dynamically editable from this page.</p></section>`;
    content.querySelector("[data-emergency-resource-form]")?.addEventListener("reset", () => {
      content.querySelector("[data-emergency-resource-form-title]").textContent = "Add emergency resource";
    });
  }
  function editEmergencyResource(id) {
    const resource = emergencyResources.find(item => item.id === id);
    const form = content.querySelector("[data-emergency-resource-form]");
    if (!resource || !form) return;
    form.elements.namedItem("id").value = resource.id;
    form.elements.namedItem("resourceType").value = resource.resource_type;
    form.elements.namedItem("title").value = resource.title;
    form.elements.namedItem("barangay").value = resource.barangay || "";
    form.elements.namedItem("address").value = resource.address || "";
    form.elements.namedItem("phone").value = resource.phone || "";
    form.elements.namedItem("details").value = resource.details || "";
    form.elements.namedItem("sourceUrl").value = resource.source_url;
    form.elements.namedItem("verified").checked = resource.is_verified;
    content.querySelector("[data-emergency-resource-form-title]").textContent = "Edit emergency resource";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function saveEmergencyResource(form) {
    const formData = new FormData(form);
    const id = String(formData.get("id") || "");
    const values = {
      resource_type: formData.get("resourceType"),
      title: String(formData.get("title") || "").trim(),
      barangay: String(formData.get("barangay") || "").trim() || null,
      address: String(formData.get("address") || "").trim() || null,
      phone: String(formData.get("phone") || "").trim() || null,
      details: String(formData.get("details") || "").trim() || null,
      source_url: String(formData.get("sourceUrl") || "").trim(),
      is_verified: formData.get("verified") === "on",
      verified_by: formData.get("verified") === "on" ? currentProfile.id : null,
      updated_at: new Date().toISOString()
    };
    const query = id
      ? supabaseClient.from("community_emergency_resources").update(values).eq("id", id)
      : supabaseClient.from("community_emergency_resources").insert(values);
    const { error } = await query;
    if (error) {
      console.error("Unable to save emergency resource:", error);
      showToast(`Emergency resource was not saved: ${error.message}`, true);
      return;
    }
    showToast(values.is_verified ? "Verified emergency resource saved." : "Emergency resource saved as unverified.");
    await renderSystemSettings();
  }
  async function deleteEmergencyResource(id) {
    if (!canManageWorkspace() || !window.confirm("Delete this emergency resource? This cannot be undone.")) return;
    const { error } = await supabaseClient.from("community_emergency_resources").delete().eq("id", id);
    if (error) {
      console.error("Unable to delete emergency resource:", error);
      showToast(`Emergency resource was not deleted: ${error.message}`, true);
      return;
    }
    showToast("Emergency resource deleted.");
    await renderSystemSettings();
  }
  async function renderUsers() {
    if (accountActivityTimer !== null) window.clearInterval(accountActivityTimer);
    accountActivityTimer = null;
    if (!canManageWorkspace()) {
      currentPage = "dashboard";
      render();
      return;
    }
    await refreshPendingRegistrationCount();
    const seedAction = Object.values(data).every(records => records.length === 0)
      ? `<button class="button button-secondary" data-action="seed-demo">Load demo records</button>` : "";
    content.innerHTML = `${pageHeader("ADMIN", pageTitles.users, "Review pending registrations against official records, assign Resident or Guest access, and manage invited accounts.", `${seedAction}<button class="button button-primary" data-action="show-invite">＋ Invite account</button>`)}
      <div class="callout"><span>ⓘ</span><span>Only authorized Admins should verify residency against official Barangay Cainta records. Do not rely on a name alone: a missing match is not proof of non-residency, and uncertain or incomplete cases must remain Pending Verification. Do not request government ID or upload or publish resident lists. Username is the account's saved full name. Staff accounts can update only assigned programs. Active / Inactive is display-only; account changes require your Admin password.</span></div>
      <form class="inline-invite hidden" id="invite-admin-form"><div class="form-field"><label for="invite-name">Full name</label><input class="form-control" id="invite-name" name="fullName" maxlength="100" required></div><div class="form-field"><label for="invite-email">Email address</label><input class="form-control" id="invite-email" name="email" type="email" maxlength="150" required></div><div class="form-field"><label for="invite-role">Account role</label><select class="form-control" id="invite-role" name="role" required><option value="staff" selected>Staff / Instructor</option><option value="user">Resident</option><option value="admin">Admin</option></select></div><button class="button button-primary" type="submit">Send secure invitation</button><button class="button button-secondary" type="button" data-action="hide-invite">Cancel</button></form>
      <section class="panel"><div class="panel-header"><h2>Workspace accounts</h2><div class="panel-header-actions"><span class="badge badge-blue">Admin only</span><span class="badge badge-red hidden" id="pending-registration-page-count"></span></div></div>
        <div class="account-filters"><input class="form-control" type="search" data-account-search placeholder="Search by username or email" aria-label="Search accounts by username or email">
          <select class="form-control" data-account-filter="role" aria-label="Filter accounts by role"><option value="">All roles</option><option value="pending">Pending Verification</option><option value="user">Resident</option><option value="guest">Guest / Non-Resident</option><option value="staff">Staff / Instructor</option><option value="admin">Admin</option></select>
          <select class="form-control" data-account-filter="status" aria-label="Filter accounts by status"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
        <div class="table-wrap"><table class="account-management-table"><thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Account status</th><th>Last activity</th><th>Joined</th><th>Actions</th></tr></thead><tbody><tr><td colspan="7"><div class="empty-state">Loading workspace accounts…</div></td></tr></tbody></table></div></section>`;
    const { data: users, error } = await supabaseClient.from("user_profiles")
      .select("id,email,full_name,role,account_status,last_seen_at,created_at").order("created_at", { ascending: true });
    const tbody = content.querySelector("tbody");
    if (!tbody?.isConnected || currentPage !== "users") return;
    if (error) {
      console.error("Unable to load workspace accounts:", error);
      tbody.innerHTML = emptyRow(7, "Could not load accounts", error.message);
      return;
    }
    staffProfiles = users.filter(user => user.role === "staff").map(({ id, email, full_name }) => ({ id, email, full_name }));
    pendingRegistrationCount = users.filter(user => user.role === "pending").length;
    renderPendingRegistrationBadges();
    tbody.innerHTML = users.map(user => `<tr data-account-row data-account-search="${escapeHTML(`${user.full_name || ""} ${user.email}`.toLowerCase())}" data-account-role="${escapeHTML(user.role)}" data-account-state="${user.account_status === "inactive" ? "inactive" : "active"}">
      <td class="primary-cell">${escapeHTML(user.full_name || "—")}${user.id === currentProfile.id ? '<span class="secondary-cell">You</span>' : ""}</td>
      <td>${escapeHTML(user.email)}</td>
      <td><div class="account-role-editor"><select class="form-control role-select" data-role-user="${escapeHTML(user.id)}" data-original-role="${escapeHTML(user.role)}" aria-label="Role for ${escapeHTML(user.email)}"${user.id === currentProfile.id ? " disabled" : ""}><option value="pending"${user.role === "pending" ? " selected" : ""}>Pending Verification</option><option value="user"${user.role === "user" ? " selected" : ""}>Resident</option><option value="guest"${user.role === "guest" ? " selected" : ""}>Guest / Non-Resident</option><option value="staff"${user.role === "staff" ? " selected" : ""}>Staff / Instructor</option><option value="admin"${user.role === "admin" ? " selected" : ""}>Admin</option></select><button class="button button-secondary account-role-save" type="button" data-action="save-account-role" data-account-id="${escapeHTML(user.id)}" data-account-email="${escapeHTML(user.email)}" data-original-role="${escapeHTML(user.role)}" aria-label="Save role for ${escapeHTML(user.email)}" disabled>Save</button></div></td>
      <td><select class="form-control account-status-select" data-account-status="${escapeHTML(user.id)}" data-original-status="${user.account_status === "inactive" ? "inactive" : "active"}" aria-label="Account status for ${escapeHTML(user.email)}"><option value="active"${user.account_status !== "inactive" ? " selected" : ""}>Active</option><option value="inactive"${user.account_status === "inactive" ? " selected" : ""}>Inactive</option></select></td>
      <td><span class="account-activity" data-account-activity="${escapeHTML(user.id)}"><span class="account-activity-dot"></span><span class="account-activity-label"></span></span></td>
      <td>${formatDate(user.created_at?.slice(0, 10))}</td>
      <td><div class="account-row-actions"><button class="button button-secondary account-email-resend" data-action="resend-role-email" data-account-id="${escapeHTML(user.id)}" data-account-email="${escapeHTML(user.email)}" aria-label="Resend role confirmation email to ${escapeHTML(user.email)}" title="Resend role confirmation email"${user.id === currentProfile.id || user.role === "pending" ? " disabled" : ""}>Resend email</button><button class="button button-danger account-delete-button" data-action="delete-account" data-account-id="${escapeHTML(user.id)}" data-account-email="${escapeHTML(user.email)}" aria-label="Delete account ${escapeHTML(user.email)}" title="${user.role === "admin" ? "Change this account's role before deleting it" : "Delete account"}"${user.id === currentProfile.id || user.role === "admin" ? " disabled" : ""}>Delete</button></div></td>
    </tr>`).join("") + `<tr data-account-empty${users.length ? " hidden" : ""}><td colspan="7"><div class="empty-state"><strong>No workspace accounts</strong>Invite a user or administrator to get started.</div></td></tr>`;
    tbody.insertAdjacentHTML("beforeend", '<tr data-account-filter-empty hidden><td colspan="7"><div class="empty-state">No accounts match these search and filter settings.</div></td></tr>');
    tbody.querySelectorAll("[data-account-activity]").forEach((element, index) => {
      updateAccountActivityElement(element, users[index]?.last_seen_at);
    });
    filterWorkspaceAccounts();
    accountActivityTimer = window.setInterval(() => { void refreshAccountActivity(); }, 15_000);
  }
  function filterWorkspaceAccounts() {
    const search = content.querySelector("[data-account-search]")?.value.trim().toLowerCase() || "";
    const role = content.querySelector('[data-account-filter="role"]')?.value || "";
    const status = content.querySelector('[data-account-filter="status"]')?.value || "";
    const rows = [...content.querySelectorAll("[data-account-row]")];
    let visibleCount = 0;
    rows.forEach(row => {
      const matches = row.dataset.accountSearch.includes(search) &&
        (!role || row.dataset.accountRole === role) &&
        (!status || row.dataset.accountState === status);
      row.hidden = !matches;
      if (matches) visibleCount++;
    });
    const noResults = content.querySelector("[data-account-filter-empty]");
    if (noResults) noResults.hidden = rows.length === 0 || visibleCount > 0;
    const emptyState = content.querySelector("[data-account-empty]");
    if (emptyState) emptyState.hidden = rows.length > 0;
  }
  function openAccountSecurityDialog(action) {
    pendingAccountAction = action;
    const dialog = document.getElementById("account-security-backdrop");
    const form = document.getElementById("account-security-form");
    const title = document.getElementById("account-security-title");
    const description = document.getElementById("account-security-description");
    const submit = document.getElementById("account-security-submit");
    const password = document.getElementById("account-security-password");
    const passwordToggle = dialog.querySelector("[data-password-toggle='account-security-password']");
    password.type = "password";
    passwordToggle.setAttribute("aria-pressed", "false");
    passwordToggle.setAttribute("aria-label", "Show confirmation password");
    passwordToggle.title = "Show password";
    passwordToggle.querySelector(".password-eye-slash").classList.add("hidden");
    document.getElementById("account-security-feedback").replaceChildren();
    form.reset();
    if (action.type === "delete") {
      title.textContent = "Permanently delete account?";
      description.textContent = `You are about to permanently delete ${action.email}. This removes their sign-in account and profile and cannot be undone. Enter your Admin password to confirm.`;
      submit.textContent = "Confirm and delete";
      submit.classList.add("button-danger");
    } else if (action.type === "resend-role-email") {
      title.textContent = "Resend role confirmation email?";
      description.textContent = `Send the verification message again to this account's registered sign-in email, including their currently assigned role? Their role will not be changed. Enter your Admin password to confirm.`;
      submit.textContent = "Send verification email";
      submit.classList.remove("button-danger");
    } else {
      title.textContent = "Confirm role change";
      description.textContent = `Change ${action.email}'s role to ${roleLabel(action.role)}? For Resident or Guest access, first verify official records; leave uncertain cases Pending Verification. The new permissions take effect immediately. Enter your Admin password to confirm.`;
      submit.textContent = "Confirm and save";
      submit.classList.remove("button-danger");
    }
    dialog.classList.remove("hidden");
    password.focus();
  }
  function closeAccountSecurityDialog() {
    const dialog = document.getElementById("account-security-backdrop");
    dialog.classList.add("hidden");
    document.getElementById("account-security-form").reset();
    document.getElementById("account-security-feedback").replaceChildren();
    pendingAccountAction = null;
  }
  function applyUpdatedAccountRole(action) {
    const row = content.querySelector(`[data-account-row] [data-role-user="${CSS.escape(action.userId)}"]`)?.closest("[data-account-row]");
    const selector = row?.querySelector("[data-role-user]");
    const saveButton = row?.querySelector("[data-action='save-account-role']");
    const deleteButton = row?.querySelector("[data-action='delete-account']");
    const resendButton = row?.querySelector("[data-action='resend-role-email']");
    if (row && selector && saveButton) {
      selector.value = action.role;
      selector.dataset.originalRole = action.role;
      saveButton.dataset.originalRole = action.role;
      saveButton.disabled = true;
      row.dataset.accountRole = action.role;
      if (deleteButton) {
        const isAdmin = action.role === "admin";
        deleteButton.disabled = isAdmin || action.userId === currentProfile.id;
        deleteButton.title = isAdmin ? "Change this account's role before deleting it" : "Delete account";
      }
      if (resendButton) resendButton.disabled = action.role === "pending" || action.userId === currentProfile.id;
      filterWorkspaceAccounts();
    }
    staffProfiles = staffProfiles.filter(profile => profile.id !== action.userId);
    if (action.role === "staff") {
      staffProfiles.push({ id: action.userId, email: action.email, full_name: "" });
    }
    void refreshPendingRegistrationCount();
  }
  async function submitAccountSecurityAction(password, submitButton) {
    if (!pendingAccountAction || !canManageWorkspace()) return;
    const action = pendingAccountAction;
    const submitLabel = action.type === "delete"
      ? "Confirm and delete"
      : action.type === "resend-role-email" ? "Send verification email" : "Confirm and save";
    submitButton.disabled = true;
    submitButton.textContent = action.type === "delete"
      ? "Deleting…"
      : action.type === "resend-role-email" ? "Sending email…" : "Saving…";
    const feedback = document.getElementById("account-security-feedback");
    feedback.replaceChildren();
    let error;
    let result;
    try {
      ({ data: result, error } = await supabaseClient.functions.invoke("delete-account", {
        body: {
          action: action.type,
          userId: action.userId,
          ...(action.type === "update-role" ? { role: action.role } : {}),
          password
        }
      }));
    } catch (requestError) {
      console.error("Unable to complete the Admin account action:", requestError);
      const errorMessage = document.createElement("p");
      errorMessage.className = "auth-message";
      errorMessage.setAttribute("role", "alert");
      errorMessage.textContent = `Account action failed: ${requestError.message || "Check your connection and try again."}`;
      feedback.replaceChildren(errorMessage);
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
      return;
    }
    if (error) {
      const actionLabel = action.type === "delete"
        ? "delete account"
        : action.type === "resend-role-email" ? "resend role confirmation email" : "update account role";
      console.error(`Unable to ${actionLabel}:`, error);
      let message = error.message;
      let responseBody = null;
      if (error.context instanceof Response) {
        try {
          responseBody = await error.context.clone().json();
          if (responseBody && typeof responseBody.error === "string") message = responseBody.error;
        } catch (parseError) {
          console.error("Unable to read account action error details:", parseError);
        }
      }
      if (action.type === "update-role" && responseBody?.role_updated === true && responseBody.role === action.role) {
        const completedAction = action;
        closeAccountSecurityDialog();
        applyUpdatedAccountRole(completedAction);
        showToast(`Role for ${completedAction.email} was updated to ${roleLabel(completedAction.role)}, but the confirmation email could not be sent. ${message}`, true);
        return;
      }
      const errorMessage = document.createElement("p");
      errorMessage.className = "auth-message";
      errorMessage.setAttribute("role", "alert");
      const failureLabel = action.type === "delete"
        ? "Account deletion"
        : action.type === "resend-role-email" ? "Email resend" : "Role update";
      errorMessage.textContent = `${failureLabel} failed: ${message}`;
      feedback.replaceChildren(errorMessage);
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
      return;
    }
    if (action.type === "update-role" && result?.role !== action.role) {
      console.error("The account role update did not return the requested role:", result);
      const errorMessage = document.createElement("p");
      errorMessage.className = "auth-message";
      errorMessage.setAttribute("role", "alert");
      errorMessage.textContent = "The server did not confirm this role change. The account has not been updated in the list; try again or contact the project owner.";
      feedback.replaceChildren(errorMessage);
      submitButton.disabled = false;
      submitButton.textContent = "Confirm and save";
      return;
    }
    if (action.type === "update-role" && result?.email_required === true && result?.email_sent !== true) {
      const completedAction = action;
      closeAccountSecurityDialog();
      applyUpdatedAccountRole(completedAction);
      showToast(`Role for ${completedAction.email} was updated, but no role confirmation email was sent. Contact the project owner.`, true);
      return;
    }
    if (action.type === "resend-role-email" && result?.email_sent !== true) {
      console.error("The server did not confirm the role confirmation email resend:", result);
      const errorMessage = document.createElement("p");
      errorMessage.className = "auth-message";
      errorMessage.setAttribute("role", "alert");
      errorMessage.textContent = "The server did not confirm that Gmail accepted the email. You can try again.";
      feedback.replaceChildren(errorMessage);
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
      return;
    }
    const completedAction = action;
    closeAccountSecurityDialog();
    if (completedAction.type === "update-role") {
      applyUpdatedAccountRole(completedAction);
      const emailStatus = result?.email_sent === true
        ? "Gmail accepted the role confirmation email for delivery."
        : "No new role confirmation email was needed.";
      showToast(`Role for ${completedAction.email} updated to ${roleLabel(completedAction.role)}. ${emailStatus} The account must sign in again to refresh access.`);
    } else if (completedAction.type === "resend-role-email") {
      showToast("Gmail accepted the role confirmation email for delivery.");
    } else {
      content.querySelector(`[data-account-row] [data-account-id="${CSS.escape(completedAction.userId)}"]`)?.closest("[data-account-row]")?.remove();
      filterWorkspaceAccounts();
      showToast(`Account ${completedAction.email} was permanently deleted.`);
    }
  }
  async function refreshAccountActivity() {
    if (!canManageWorkspace() || currentPage !== "users") return;
    const { data: accounts, error } = await supabaseClient.from("user_profiles").select("id,last_seen_at");
    if (error) {
      console.error("Unable to refresh account activity:", error);
      return;
    }
    const accountsById = new Map(accounts.map(account => [account.id, account]));
    content.querySelectorAll("[data-account-activity]").forEach(element => {
      const account = accountsById.get(element.dataset.accountActivity);
      if (account) updateAccountActivityElement(element, account.last_seen_at);
    });
  }
  function render() {
    if (currentProfile && !allowedPagesForRole(currentProfile.role).includes(currentPage)) {
      currentPage = "dashboard";
    }
    if (currentPage !== "participants" || !canManageAssignedPrograms()) stopStaffQRScanner();
    if (currentPage === "users" && (workspaceOffline || !navigator.onLine)) {
      currentPage = "dashboard";
      showToast("User management requires an internet connection.", true);
    }
    if (currentPage !== "users" && accountActivityTimer !== null) {
      window.clearInterval(accountActivityTimer);
      accountActivityTimer = null;
    }
    document.getElementById("page-crumb").textContent = currentProfile?.role === "staff" && currentPage === "participants"
      ? "Resident Roster"
      : pageTitles[currentPage];
    document.querySelectorAll(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.page === currentPage));
    if (window.location.hash !== `#${currentPage}`) {
      window.history.replaceState(null, "", `#${currentPage}`);
    }
    if (currentPage === "dashboard") content.innerHTML = renderDashboard();
    if (currentPage === "guest-programs") renderGuestPrograms();
    if (currentPage === "guest-learning") renderGuestLearning();
    if (currentPage === "guest-simulations") renderGuestSimulations();
    if (currentPage === "guest-participation") renderGuestParticipation();
    if (currentPage === "guest-certificates") renderGuestCertificates();
    if (currentPage === "guest-feedback") renderGuestFeedback();
    if (currentPage === "my-sessions") renderMySessions();
    if (currentPage === "my-performance") renderMyPerformance();
    if (currentPage === "browse-drills") renderBrowseDrills();
    if (currentPage === "my-household" && currentProfile?.role === "user") renderResidentHousehold();
    if (currentPage === "my-certificates" && currentProfile?.role === "user") renderResidentCertificates();
    if (currentPage === "programs") renderPrograms();
    if (currentPage === "scenarios") renderScenarios();
    if (currentPage === "participants") renderParticipants();
    if (currentPage === "evaluations") renderEvaluations();
    if (currentPage === "reports") renderReports();
    if (currentPage === "announcements") renderAnnouncements();
    if (currentPage === "system-settings") renderSystemSettings();
    if (currentPage === "users") renderUsers();
    if (currentPage === "notifications") renderNotificationsPage();
    if (currentPage === "dashboard" && currentProfile?.role === "admin" && !workspaceOffline && navigator.onLine) loadAdminDashboard();
    if (pageEnterAnimationTimer !== null) window.clearTimeout(pageEnterAnimationTimer);
    content.classList.remove("is-entering");
    void content.offsetWidth;
    content.classList.add("is-entering");
    pageEnterAnimationTimer = window.setTimeout(() => {
      content.classList.remove("is-entering");
      pageEnterAnimationTimer = null;
    }, 700);
    updateKabalikatWidgetVisibility();
  }
  const commonStatus = (values = ["Scheduled", "Completed", "Cancelled"]) => ({ label: "Status", type: "select", options: values, required: true });
  const schemas = {
    programs: {
      title: "Training program", prefix: "p",
      fields: [
        { key: "title", label: "Program name", required: true, full: true, max: 100 },
        { key: "disasterType", label: "Disaster type", type: "select", options: ["Earthquake", "Fire", "Flood", "Typhoon", "General preparedness", "Other"], required: true },
        { key: "type", label: "Training focus", type: "select", options: ["Emergency response", "First aid", "Evacuation", "General preparedness", "Other", "Earthquake", "Flood", "Fire", "Typhoon"], required: true },
        { key: "guestAccess", label: "Guest applications", type: "select", options: ["Closed", "Open to Guest applicants"], required: true },
        { key: "instructorId", label: "Assigned instructor", type: "instructor" },
        { key: "date", label: "Date", type: "date", required: true },
        { key: "time", label: "Start time", type: "time", required: true },
        { key: "location", label: "Location / venue in Cainta, Rizal", type: "program-location", required: true, max: 120, full: true },
        { key: "locationLat", label: "Map latitude", type: "map-coordinate", min: 14.52, max: 14.63 },
        { key: "locationLng", label: "Map longitude", type: "map-coordinate", min: 121.07, max: 121.18 },
        { key: "zone", label: "Assigned zone / purok", max: 100 },
        { key: "scenarioId", label: "Assigned simulation scenario", type: "scenario" },
        { key: "capacity", label: "Participant capacity", type: "number", required: true, min: 1, max: 10000 },
        { key: "status", ...commonStatus() },
        { key: "description", label: "Program description", type: "textarea", full: true, max: 500 }
      ]
    },
    scenarios: {
      title: "Simulation scenario", prefix: "s",
      fields: [
        { key: "title", label: "Scenario name", required: true, full: true, max: 100 },
        { key: "hazard", label: "Hazard type", type: "select", options: ["Earthquake", "Fire", "Flood", "Typhoon", "General preparedness", "Other"], required: true },
        { key: "severity", label: "Hazard intensity / magnitude (e.g. Intensity 8, Signal No. 4)", required: true, max: 80 },
        { key: "affectedZone", label: "Affected zone / purok", max: 100 },
        { key: "occurrenceTime", label: "Time of occurrence", type: "select", options: ["Day", "Night"] },
        { key: "duration", label: "Duration (minutes)", type: "number", required: true, min: 1, max: 1440 },
        { key: "decisionWindowSeconds", label: "Decision timer (seconds)", type: "number", required: true, min: 5, max: 300 },
        { key: "objectives", label: "Learning objectives", type: "textarea", full: true, required: true, max: 1000 },
        { key: "steps", label: "Pre-simulation demo guide and safety notes", type: "textarea", full: true, required: true, max: 2000 },
        { key: "proceduralSteps", label: "Scored procedure steps (one expected action per line)", type: "textarea", full: true, max: 1500 },
        { key: "decisionQuestion", label: "Decision-making question", type: "textarea", full: true, max: 500 },
        { key: "decisionOptions", label: "Decision options (one per line)", type: "textarea", full: true, max: 1000 },
        { key: "decisionConsequences", label: "Consequences (one per option, same order)", type: "textarea", full: true, max: 1500 },
        { key: "correctDecision", label: "Correct decision (must match one option)", type: "textarea", full: true, max: 250 },
        { key: "decisionFeedback", label: "Decision feedback / explanation", type: "textarea", full: true, max: 1000 },
        { key: "guestAccess", label: "Guest simulation access", type: "select", options: ["Closed", "Open to Guest applicants"], required: true }
      ]
    },
    participants: {
      title: "Participant registration", prefix: "u",
      fields: [
        { key: "name", label: "Full name", required: true, max: 100 },
        { key: "age", label: "Age", type: "number", min: 1, max: 120, required: true },
        { key: "gender", label: "Gender", type: "select", options: ["Female", "Male", "Another identity", "Prefer not to say"], required: true },
        { key: "email", label: "Email address", type: "email", required: true, max: 150 },
        { key: "phone", label: "Phone number", required: true, max: 30 },
        { key: "address", label: "House number / street / address", required: true, max: 200 },
        { key: "zone", label: "Zone / block", required: true, max: 100 },
        { key: "barangay", label: "Barangay", required: true, max: 100 },
        { key: "municipality", label: "Municipality / city", required: true, max: 100 },
        { key: "province", label: "Province", required: true, max: 100 },
        { key: "participantType", label: "Resident / responder classification", type: "select", options: ["Ordinary Resident", "BDRRMC Member", "Evacuation Marshal", "First Responder"], required: true },
        { key: "specialNeeds", label: "Priority evacuation needs (select all that apply)", type: "multiselect", options: ["Senior citizen", "Person with disability", "Pregnant", "Serious medical condition"] },
        { key: "specialNeedsNotes", label: "Assistance notes (minimum necessary information)", type: "textarea", full: true, max: 300 },
        { key: "programId", label: "Training program", type: "program", required: true },
        { key: "status", label: "Registration status", type: "select", options: ["Confirmed", "Pending"], required: true },
        { key: "emergencyContact", label: "Emergency contact name and phone", full: true, max: 150 },
        { key: "registeredAt", label: "Registration date", type: "date", required: true }
      ]
    },
    evaluations: {
      title: "Performance evaluation", prefix: "e",
      fields: [
        { key: "participantId", label: "Participant", type: "participant", required: true },
        { key: "scenarioId", label: "Simulation scenario", type: "scenario", required: true },
        { key: "date", label: "Evaluation date", type: "date", required: true },
        { key: "preparedness", label: "Preparedness (1–5)", type: "score", min: 1, max: 5, required: true },
        { key: "response", label: "Response (1–5)", type: "score", min: 1, max: 5, required: true },
        { key: "teamwork", label: "Teamwork (1–5)", type: "score", min: 1, max: 5, required: true },
        { key: "safety", label: "Safety (1–5)", type: "score", min: 1, max: 5, required: true },
        { key: "accuracy", label: "Safety protocol accuracy (1–5)", type: "score", min: 1, max: 5, required: true },
        { key: "responseTimeSeconds", label: "Response time (seconds)", type: "number", min: 1, max: 86400, required: true },
        { key: "feedback", label: "Evaluator feedback", type: "textarea", full: true, required: true, max: 1000 }
      ]
    },
    trainingFeedback: {
      title: "Instructor evaluation", prefix: "tf",
      fields: [
        { key: "programId", label: "Completed training session", type: "feedbackProgram", required: true },
        { key: "rating", label: "Overall training session rating", type: "rating", required: true },
        { key: "comment", label: "Feedback on material clarity, scenario realism, interface usability, or suggestions", type: "textarea", full: true, required: true, max: 1000 }
      ]
    },
    evaluationSettings: {
      title: "Scoring and certificate settings", prefix: "es",
      fields: [
        { key: "targetResponseSeconds", label: "Target response time (seconds)", type: "number", min: 1, max: 86400, required: true },
        { key: "passingScore", label: "Passing score (%)", type: "number", min: 1, max: 100, required: true },
        { key: "certificateTitle", label: "Certificate title", required: true, max: 100 },
        { key: "achievementBadge", label: "Passing achievement badge", required: true, max: 60 }
      ]
    },
    materials: {
      title: "Learning material", prefix: "mat",
      fields: [
        { key: "title", label: "Material title", required: true, max: 120 },
        { key: "materialType", label: "Material type", type: "select", options: ["Reading guide", "Slide presentation", "Video", "Hazard map", "Family preparedness guide", "Other"], required: true },
        { key: "disasterType", label: "Disaster type", type: "select", options: ["Earthquake", "Fire", "Flood", "Typhoon", "General preparedness", "Other"], required: true },
        { key: "audience", label: "Audience", type: "select", options: ["All residents", "Children", "Older adults", "PWD and caregivers", "Municipal responders", "Other"], required: true },
        { key: "prerequisiteLessons", label: "Required safety guides (select all that apply)", type: "multiselect", options: [["earthquake", "Earthquake basics"], ["fire", "Fire safety"], ["flood-typhoon", "Flood and typhoon safety"]] },
        { key: "url", label: "Optional external HTTPS material URL", type: "url", full: true, max: 1000 },
        { key: "description", label: "Description / learning guidance", type: "textarea", full: true, max: 500 },
        { key: "published", label: "Publishing status", type: "select", options: ["Draft", "Published"], required: true }
      ]
    },
    reports: {
      title: "Disaster drill report", prefix: "r",
      fields: [
        { key: "title", label: "Report title", required: true, full: true, max: 120 },
        { key: "scenarioId", label: "Simulation scenario", type: "scenario", required: true },
        { key: "date", label: "Drill date", type: "date", required: true },
        { key: "startTime", label: "Drill start time", type: "time", required: true },
        { key: "endTime", label: "Drill end time", type: "time", required: true },
        { key: "location", label: "Drill location", required: true, max: 120 },
        { key: "targetPopulation", label: "Target population / expected headcount", type: "number", required: true, min: 1, max: 100000 },
        { key: "attendance", label: "Participants present", type: "number", required: true, min: 0, max: 100000 },
        { key: "safeCount", label: "Confirmed safe", type: "number", required: true, min: 0, max: 100000 },
        { key: "missingCount", label: "Missing / unaccounted for", type: "number", required: true, min: 0, max: 100000 },
        { key: "injuredCount", label: "Injured / requiring medical assistance", type: "number", required: true, min: 0, max: 100000 },
        { key: "outcome", label: "Overall outcome", type: "select", options: ["Successful", "Needs improvement", "Unsuccessful"], required: true },
        { key: "bottlenecks", label: "Bottlenecks (e.g. communication delay, crowding)", type: "textarea", full: true, max: 1000 },
        { key: "aarNotes", label: "After-action review and recommended improvements", type: "textarea", full: true, max: 1500 },
        { key: "summary", label: "Summary and lessons learned", type: "textarea", full: true, required: true, max: 1500 },
        { key: "incidents", label: "Incidents or follow-up actions", type: "textarea", full: true, max: 1000 }
      ]
    },
    staffActivities: {
      title: "Staff field record", prefix: "sa",
      fields: [
        { key: "operationType", label: "Field activity", type: "select", options: ["Attendance check-in", "Walk-in registration", "Scenario control", "Facilitator intervention", "Simulation response", "Instructor self-assessment", "Peer review", "Field incident", "Headcount & AAR"], required: true },
        { key: "programId", label: "Assigned training session", type: "program", required: true },
        { key: "scenarioId", label: "Assigned simulation", type: "scenario" },
        { key: "participantId", label: "Resident / participant", type: "participant" },
        { key: "status", label: "Status / attendance result", type: "select", options: ["Present", "Absent", "Safe", "Missing", "Injured", "Active", "Paused", "Completed"] },
        { key: "attendeeName", label: "Walk-in full name", max: 100 },
        { key: "attendeeAge", label: "Walk-in age", type: "number", min: 1, max: 120 },
        { key: "attendeeGender", label: "Gender", type: "select", options: ["Female", "Male", "Another identity", "Prefer not to say"] },
        { key: "attendeeAddress", label: "Street / home address", max: 200 },
        { key: "phone", label: "Walk-in phone number", max: 30 },
        { key: "email", label: "Walk-in email address", type: "email", max: 150 },
        { key: "zone", label: "Zone / purok", max: 100 },
        { key: "specialNeeds", label: "Priority assistance flags", type: "multiselect", options: ["Senior citizen", "Person with disability", "Pregnant", "Serious medical condition"] },
        { key: "peerName", label: "Co-responder / peer name", max: 100 },
        { key: "preparedness", label: "Preparedness (1–5)", type: "score", min: 1, max: 5 },
        { key: "facilitation", label: "Facilitation (1–5)", type: "score", min: 1, max: 5 },
        { key: "teamwork", label: "Coordination / teamwork (1–5)", type: "score", min: 1, max: 5 },
        { key: "responseTimeSeconds", label: "Participant response time (seconds)", type: "number", min: 1, max: 86400 },
        { key: "targetPopulation", label: "Target population", type: "number", min: 1, max: 100000 },
        { key: "attendance", label: "Total participants present", type: "number", min: 0, max: 100000 },
        { key: "safeCount", label: "Confirmed safe", type: "number", min: 0, max: 100000 },
        { key: "missingCount", label: "Missing / unaccounted for", type: "number", min: 0, max: 100000 },
        { key: "injuredCount", label: "Injured / requiring medical assistance", type: "number", min: 0, max: 100000 },
        { key: "incidentLocation", label: "Incident location / zone", max: 120 },
        { key: "details", label: "Prompt, response, incident, or peer feedback", type: "textarea", full: true, max: 1000 },
        { key: "aarNotes", label: "After-action review / recommendations", type: "textarea", full: true, max: 1200 }
      ]
    }
  };
  function optionsFor(field) {
    if (field.type === "program") return data.programs.map(item => [item.id, item.title]);
    if (field.type === "feedbackProgram") {
      const eligibleProgramIds = new Set(userSessionRecords()
        .filter(session => session.status === "Confirmed")
        .map(session => session.programId)
        .filter(programId => byId("programs", programId)?.status === "Completed"));
      return data.programs.filter(program => eligibleProgramIds.has(program.id)).map(item => [item.id, item.title]);
    }
    if (field.type === "scenario") return data.scenarios.map(item => [item.id, item.title]);
    if (field.type === "participant") return data.participants.map(item => [item.id, item.name]);
    if (field.type === "instructor") return staffProfiles.map(profile => [profile.id, profile.full_name || profile.email]);
    return field.options.map(option => Array.isArray(option) ? option : [option, option]);
  }
  function fieldHTML(field, value) {
    const id = `field-${field.key}`;
    const required = field.required ? ' required aria-required="true"' : "";
    const maxLength = field.max ? ` maxlength="${field.max}"` : "";
    const common = `id="${id}" name="${field.key}" class="form-control"${required}${maxLength}`;
    let control;
    if (field.type === "map-coordinate") {
      return `<input type="hidden" ${common} value="${escapeHTML(value ?? "")}">`;
    }
    if (field.type === "program-location") {
      control = `<input ${common} type="text" value="${escapeHTML(value)}" placeholder="Enter a venue or address in Cainta, Rizal" autocomplete="street-address">
        <p class="form-help">Type the venue, select a spot on the map, or use both. The map is centered on Cainta; confirm the venue is within the municipality.</p>
        <div class="program-location-picker">
          <div class="program-location-map" id="program-location-map" role="application" aria-label="Choose a training venue in Cainta on the map"></div>
          <p class="program-location-status" id="program-location-status" aria-live="polite">Loading the Cainta map…</p>
          <a class="program-location-link" id="program-location-link" href="https://www.openstreetmap.org/?mlat=14.5764&mlon=121.1225#map=14/14.5764/121.1225" target="_blank" rel="noopener noreferrer">Open Cainta in OpenStreetMap</a>
        </div>`;
    }
    else if (field.type === "textarea") control = `<textarea ${common} rows="3" placeholder="Add clear, actionable details...">${escapeHTML(value)}</textarea>`;
    else if (field.type === "rating") {
      control = `<div class="resident-rating-field" role="radiogroup" aria-label="${escapeHTML(field.label)}">${[1, 2, 3, 4, 5].map(rating => `<label for="${id}-${rating}" aria-label="${rating} ${rating === 1 ? "star" : "stars"}"><input id="${id}-${rating}" type="radio" name="${field.key}" value="${rating}"${Number(value) === rating ? " checked" : ""} required><span aria-hidden="true">★</span><span class="sr-only">${rating} ${rating === 1 ? "star" : "stars"}</span></label>`).join("")}</div>`;
    }
    else if (field.type === "multiselect") {
      const selectedValues = Array.isArray(value) ? value : [];
      control = `<select ${common} multiple size="${Math.min(field.options.length, 4)}" aria-describedby="${id}-help">${optionsFor(field).map(([key, label]) => `<option value="${escapeHTML(key)}"${selectedValues.includes(key) ? " selected" : ""}>${escapeHTML(label)}</option>`).join("")}</select><span class="form-help" id="${id}-help">Select all that apply. Do not include unnecessary medical details.</span>`;
    }
    else if (field.type === "select" || ["program", "feedbackProgram", "scenario", "participant", "instructor"].includes(field.type)) {
      const options = optionsFor(field);
      const selectedValue = field.key === "published"
        ? (value === true || value === "Published" ? "Published" : "Draft")
        : field.key === "guestAccess"
          ? (value === true || value === "Open to Guest applicants" ? "Open to Guest applicants" : "Closed")
          : value;
      control = `<select ${common}><option value="">Select ${escapeHTML(field.label.toLowerCase())}</option>${options.map(([key, label]) => `<option value="${escapeHTML(key)}"${String(selectedValue) === String(key) ? " selected" : ""}>${escapeHTML(label)}</option>`).join("")}</select>`;
    } else {
      const type = field.type === "score" ? "number" : field.type || "text";
      const min = field.min !== undefined ? ` min="${field.min}"` : "";
      const max = ["number", "date", "time", "score"].includes(field.type) && field.max !== undefined ? ` max="${field.max}"` : "";
      const settingsDefaults = { targetResponseSeconds: 120, passingScore: 80, decisionWindowSeconds: 30, certificateTitle: "Certificate of Completion", achievementBadge: "Preparedness Ready" };
      const defaultValue = value || (type === "date" ? todayDate() : settingsDefaults[field.key] || "");
      control = `<input ${common} type="${type}"${min}${max}${field.type === "number" ? ' step="1"' : ""} value="${escapeHTML(defaultValue)}" placeholder="${field.type === "number" ? "Enter a number" : ""}">`;
    }
    return `<div class="form-field${field.full ? " full" : ""}"><label for="${id}">${escapeHTML(field.label)}${field.required ? ' <span class="required">*</span>' : ""}</label>${control}${field.type === "score" ? '<span class="form-help">1 = needs support · 5 = consistently effective</span>' : ""}</div>`;
  }
  function staffActivityFields(operationType) {
    const shared = ["operationType", "programId", "scenarioId"];
    const fieldsByType = {
      "Attendance check-in": [...shared, "participantId", "status", "details"],
      "Walk-in registration": [...shared, "attendeeName", "attendeeAge", "attendeeGender", "attendeeAddress", "phone", "email", "zone", "specialNeeds", "status", "details"],
      "Scenario control": [...shared, "status", "details"],
      "Facilitator intervention": [...shared, "participantId", "details"],
      "Simulation response": [...shared, "participantId", "status", "responseTimeSeconds", "details"],
      "Instructor self-assessment": [...shared, "preparedness", "facilitation", "teamwork", "aarNotes"],
      "Peer review": [...shared, "peerName", "preparedness", "facilitation", "teamwork", "details"],
      "Field incident": [...shared, "incidentLocation", "details"],
      "Headcount & AAR": [...shared, "targetPopulation", "attendance", "safeCount", "missingCount", "injuredCount", "incidentLocation", "details", "aarNotes"]
    };
    const keys = new Set(fieldsByType[operationType] || shared);
    return schemas.staffActivities.fields.filter(field => keys.has(field.key));
  }
  function openStaffActivity(operationType, programId = "", participantId = "", scenarioId = "", status = "") {
    if (!canManageAssignedPrograms()) {
      showToast("Only Staff accounts can create field operation records.", true);
      return;
    }
    if (!data.programs.length) {
      showToast("There are no training sessions assigned to your account.", true);
      return;
    }
    programId = programId || (data.programs.length === 1 ? data.programs[0].id : "");
    scenarioId = scenarioId || byId("programs", programId)?.scenarioId || "";
    status = status || (operationType === "Walk-in registration" ? "Present" : "");
    pendingStaffOperationType = operationType;
    openModal("staffActivities");
    const values = {
      programId,
      participantId,
      scenarioId,
      status,
      zone: operationType === "Walk-in registration" ? byId("programs", programId)?.zone || "" : ""
    };
    Object.entries(values).forEach(([key, value]) => {
      if (!value) return;
      const control = form.elements.namedItem(key);
      if (control) control.value = value;
    });
  }
  function openModal(collection, record = null) {
    if (collection === "evaluationSettings" && !record && data.evaluationSettings.length) {
      record = data.evaluationSettings[0];
    }
    if (record ? !canEditRecord(collection, record) :
      !(canManageWorkspace() ||
        (collection === "staffActivities" && canManageAssignedPrograms()) ||
        (collection === "trainingFeedback" && currentProfile?.role === "user"))) {
      showToast(canManageAssignedPrograms()
        ? "Staff can update only programs assigned to their instructor account."
        : "User accounts cannot create or edit shared workspace records.", true);
      return;
    }
    const schema = schemas[collection];
    if (!schema) return;
    if ((collection === "evaluations" && (!data.participants.length || !data.scenarios.length)) ||
        (collection === "reports" && !data.scenarios.length) ||
        (collection === "participants" && !data.programs.length) ||
        (collection === "staffActivities" && !data.programs.length)) {
      showToast("Add the required related records first.", true);
      return;
    }
    editingId = record?.id || null;
    document.getElementById("modal-eyebrow").textContent = (pageTitles[collection] || schema.title).toUpperCase();
    document.getElementById("modal-title").textContent = `${record ? "Edit" : "Add"} ${schema.title.toLowerCase()}`;
    document.getElementById("modal-submit").textContent = record ? "Save changes" : "Save record";
    form.dataset.collection = collection;
    const operationType = record?.operationType || pendingStaffOperationType;
    const sourceFields = collection === "staffActivities" ? staffActivityFields(operationType) : schema.fields;
    const fields = sourceFields.filter(field =>
      (field.type !== "instructor" || canManageWorkspace()) &&
      (field.key !== "guestAccess" || canManageWorkspace())
    );
    const defaults = record || (collection === "staffActivities" ? { operationType } : {});
    document.getElementById("modal-fields").innerHTML = fields.map(field => fieldHTML(field, defaults[field.key])).join("");
    if (collection === "materials") {
      document.getElementById("modal-fields").insertAdjacentHTML("beforeend", `<div class="form-field full"><label for="field-materialFile">Upload document, image, or video</label><input id="field-materialFile" name="materialFile" class="form-control" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4,.webm,application/pdf,image/png,image/jpeg,image/webp,video/mp4,video/webm"><span class="form-help">${record?.storagePath ? "An uploaded file is already attached. Choose a replacement or leave this blank to keep it." : "Choose one PDF, image, or short video up to 30 MB. You can also use an external HTTPS link above."} Uploaded files are private and available only to signed-in workspace users when published.</span></div>`);
    }
    if (collection === "staffActivities" && record && canManageAssignedPrograms()) {
      ["programId", "operationType"].forEach(key => {
        const fixedAssignment = form.elements.namedItem(key);
        if (fixedAssignment) fixedAssignment.disabled = true;
      });
    }
    if (collection === "programs" && record && canManageAssignedPrograms()) {
      ["zone", "scenarioId"].forEach(key => {
        const assignmentControl = form.elements.namedItem(key);
        if (assignmentControl) assignmentControl.disabled = true;
      });
    }
    pendingStaffOperationType = "";
    backdrop.classList.remove("hidden");
    if (collection === "programs") {
      window.setTimeout(() => initializeProgramLocationMap(record), 0);
    }
    setTimeout(() => document.getElementById("modal-fields").querySelector("input,select,textarea")?.focus(), 0);
  }
  function initializeProgramLocationMap(record) {
    const mapElement = document.getElementById("program-location-map");
    const status = document.getElementById("program-location-status");
    if (!mapElement || !status) return;
    if (!window.L) {
      status.textContent = "The map could not be loaded. You can still type the venue above.";
      return;
    }
    const bounds = L.latLngBounds([14.52, 121.07], [14.63, 121.18]);
    const defaultLocation = [14.5764, 121.1225];
    const latitude = Number(record?.locationLat);
    const longitude = Number(record?.locationLng);
    const hasSavedLocation = Number.isFinite(latitude) && Number.isFinite(longitude) &&
      bounds.contains([latitude, longitude]);
    const center = hasSavedLocation ? [latitude, longitude] : defaultLocation;
    destroyProgramLocationMap();
    programLocationMap = L.map(mapElement, {
      center,
      zoom: hasSavedLocation ? 16 : 13,
      maxBounds: bounds,
      maxBoundsViscosity: 0.8,
      scrollWheelZoom: false
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
    }).addTo(programLocationMap);
    const setLocationPin = location => {
      if (!bounds.contains(location)) {
        status.textContent = "Choose a map location within the Cainta area shown.";
        return;
      }
      if (!programLocationMarker) {
        programLocationMarker = L.marker(location, { draggable: true }).addTo(programLocationMap);
        programLocationMarker.on("dragend", () => setLocationPin(programLocationMarker.getLatLng()));
      } else {
        programLocationMarker.setLatLng(location);
      }
      const locationLat = form.elements.namedItem("locationLat");
      const locationLng = form.elements.namedItem("locationLng");
      locationLat.value = location.lat.toFixed(6);
      locationLng.value = location.lng.toFixed(6);
      const locationName = form.elements.namedItem("location");
      if (!locationName.value.trim()) locationName.value = "Pinned venue, Cainta, Rizal";
      status.textContent = `Pinned at ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}. Drag the pin to adjust it.`;
    };
    programLocationMap.on("click", event => setLocationPin(event.latlng));
    if (hasSavedLocation) {
      programLocationMarker = L.marker(center, { draggable: true }).addTo(programLocationMap);
      programLocationMarker.on("dragend", () => setLocationPin(programLocationMarker.getLatLng()));
      status.textContent = `Pinned at ${latitude.toFixed(6)}, ${longitude.toFixed(6)}. Drag the pin to adjust it.`;
    } else {
      status.textContent = "Click the map to pin the venue, or enter a location without a pin.";
    }
    window.setTimeout(() => programLocationMap?.invalidateSize(), 0);
  }
  function destroyProgramLocationMap() {
    programLocationMap?.remove();
    programLocationMap = null;
    programLocationMarker = null;
  }
  function closeModal() {
    destroyProgramLocationMap();
    backdrop.classList.add("hidden");
    form.reset();
    editingId = null;
  }
  function collectForm(collection) {
    const schema = schemas[collection];
    const record = {};
    for (const field of schema.fields) {
      const control = form.elements.namedItem(field.key);
      if (!control) continue;
      const value = control.multiple
          ? [...control.selectedOptions].map(option => option.value)
          : control.value.trim();
      if (field.required && (Array.isArray(value) ? value.length === 0 : !value)) {
        control.setCustomValidity(`${field.label} is required.`);
        control.reportValidity();
        control.setCustomValidity("");
        return null;
      }
      if (field.type === "email" && value && !control.validity.valid) {
        control.reportValidity();
        return null;
      }
      if (field.type === "url" && value) {
        let parsedUrl;
        try {
          parsedUrl = new URL(value);
        } catch {
          parsedUrl = null;
        }
        if (!parsedUrl || parsedUrl.protocol !== "https:") {
          control.setCustomValidity("Enter a valid HTTPS link to a municipal learning resource.");
          control.reportValidity();
          control.setCustomValidity("");
          return null;
        }
      }
      if (field.type === "map-coordinate") {
        const coordinate = value === "" ? null : Number(value);
        if (coordinate !== null && (!Number.isFinite(coordinate) || coordinate < field.min || coordinate > field.max)) {
          showToast("Choose a map pin within the Cainta area shown.", true);
          return null;
        }
        record[field.key] = coordinate;
      } else if (["number", "score"].includes(field.type) && value !== "") {
        const number = Number(value);
        if (!Number.isInteger(number) || number < field.min || number > field.max) {
          control.setCustomValidity(`Enter a whole number between ${field.min} and ${field.max}.`);
          control.reportValidity();
          control.setCustomValidity("");
          return null;
        }
        record[field.key] = number;
      } else if (collection === "materials" && field.key === "published") {
        record[field.key] = value === "Published";
      } else if (["programs", "scenarios"].includes(collection) && field.key === "guestAccess") {
        record[field.key] = value === "Open to Guest applicants";
      } else {
        record[field.key] = value;
      }
    }
    if (collection === "scenarios" &&
        (record.decisionQuestion || record.decisionOptions || record.correctDecision || record.decisionFeedback)) {
      const options = String(record.decisionOptions || "").split(/\r?\n/).map(option => option.trim()).filter(Boolean);
      const uniqueOptions = new Set(options.map(option => option.toLowerCase()));
      const correctDecision = String(record.correctDecision || "").trim().toLowerCase();
      const decisionField = form.elements.namedItem("decisionOptions");
      if (!record.decisionQuestion || options.length < 2 || uniqueOptions.size !== options.length ||
          !correctDecision || !options.some(option => option.toLowerCase() === correctDecision)) {
        decisionField.setCustomValidity("Add a decision question, at least two unique options, and choose the correct decision from those options.");
        decisionField.reportValidity();
        decisionField.setCustomValidity("");
        return null;
      }
      const consequences = String(record.decisionConsequences || "").split(/\r?\n/).map(line => line.trim());
      const hasConsequences = consequences.some(Boolean);
      if (hasConsequences && (consequences.length !== options.length || consequences.some(line => !line))) {
        const consequenceField = form.elements.namedItem("decisionConsequences");
        consequenceField.setCustomValidity("Provide exactly one consequence line for each decision option, in the same order.");
        consequenceField.reportValidity();
        consequenceField.setCustomValidity("");
        return null;
      }
    }
    if (collection === "staffActivities") {
      for (const key of ["scenarioId", "participantId"]) {
        if (record[key] === "") record[key] = null;
      }
      const requiredKeys = {
        "Attendance check-in": ["programId", "participantId", "status"],
        "Walk-in registration": ["programId", "attendeeName", "attendeeGender", "attendeeAddress", "phone", "zone"],
        "Scenario control": ["programId", "scenarioId", "status"],
        "Facilitator intervention": ["programId", "details"],
        "Simulation response": ["programId", "scenarioId", "participantId", "status", "responseTimeSeconds", "details"],
        "Instructor self-assessment": ["programId", "preparedness", "facilitation", "teamwork", "aarNotes"],
        "Peer review": ["programId", "peerName", "preparedness", "facilitation", "teamwork", "details"],
        "Field incident": ["programId", "incidentLocation", "details"],
        "Headcount & AAR": ["programId", "targetPopulation", "attendance", "safeCount", "missingCount", "injuredCount", "aarNotes"]
      }[record.operationType] || [];
      for (const key of requiredKeys) {
        const value = record[key];
        if (value === undefined || value === "" || (Array.isArray(value) && !value.length)) {
          const field = form.elements.namedItem(key);
          field.setCustomValidity("This field is required for the selected field activity.");
          field.reportValidity();
          field.setCustomValidity("");
          return null;
        }
      }
      if (record.operationType === "Scenario control" && !["Active", "Paused", "Completed"].includes(record.status)) {
        const statusField = form.elements.namedItem("status");
        statusField.setCustomValidity("Choose Active, Paused, or Completed for the scenario control.");
        statusField.reportValidity();
        statusField.setCustomValidity("");
        return null;
      }
      if (record.operationType === "Headcount & AAR") {
        const counted = Number(record.safeCount) + Number(record.missingCount) + Number(record.injuredCount);
        if (counted !== Number(record.attendance) || Number(record.attendance) > Number(record.targetPopulation)) {
          const field = form.elements.namedItem("attendance");
          field.setCustomValidity("Headcounts must add up to attendance, and attendance cannot exceed the target population.");
          field.reportValidity();
          field.setCustomValidity("");
          return null;
        }
      }
      if (!data.programs.some(program => program.id === record.programId)) {
        showToast("Choose a training session assigned to your staff account.", true);
        return null;
      }
      const selectedProgram = byId("programs", record.programId);
      if (record.scenarioId && (!data.scenarios.some(scenario => scenario.id === record.scenarioId) ||
          selectedProgram?.scenarioId !== record.scenarioId)) {
        showToast("Choose a simulation assigned to your training session.", true);
        return null;
      }
      if (record.participantId && !data.participants.some(person =>
        person.id === record.participantId && person.programId === record.programId)) {
        showToast("Choose a resident enrolled in this assigned training session.", true);
        return null;
      }
    }
    if (collection === "reports") {
      const accountedFor = Number(record.safeCount) + Number(record.missingCount) + Number(record.injuredCount);
      if (accountedFor !== Number(record.attendance)) {
        const attendanceField = form.elements.namedItem("attendance");
        attendanceField.setCustomValidity("Safe, missing, and injured counts must add up to the total participants present.");
        attendanceField.reportValidity();
        attendanceField.setCustomValidity("");
        return null;
      }
      if (record.endTime <= record.startTime) {
        const endTimeField = form.elements.namedItem("endTime");
        endTimeField.setCustomValidity("The drill end time must be after its start time.");
        endTimeField.reportValidity();
        endTimeField.setCustomValidity("");
        return null;
      }
      if (record.attendance > record.targetPopulation) {
        const attendanceField = form.elements.namedItem("attendance");
        attendanceField.setCustomValidity("Attendance cannot exceed the target population.");
        attendanceField.reportValidity();
        attendanceField.setCustomValidity("");
        return null;
      }
    }
    return record;
  }
  function deleteRecord(collection, id) {
    if (!canManageWorkspace()) {
      showToast(canManageAssignedPrograms() ? "Staff cannot delete training programs." : "User accounts cannot delete shared workspace records.", true);
      return;
    }
    const record = byId(collection, id);
    if (!record) return;
    document.getElementById("delete-confirmation-title").textContent =
      `Delete this ${schemas[collection].title.toLowerCase()}?`;
    document.getElementById("delete-confirmation-description").textContent =
      "This cannot be undone. Related records may be unlinked or removed.";
    deleteConfirmationFocusTarget = document.activeElement;
    deleteConfirmationBackdrop.dataset.collection = collection;
    deleteConfirmationBackdrop.dataset.recordId = id;
    deleteConfirmationBackdrop.classList.remove("hidden");
    document.getElementById("delete-confirmation-cancel").focus();
  }
  async function confirmDeleteRecord() {
    const { collection, recordId } = deleteConfirmationBackdrop.dataset;
    if (!collection || !recordId) return false;
    const record = byId(collection, recordId);
    if (!record) {
      closeDeleteConfirmation();
      return false;
    }
    if (!canManageWorkspace()) {
      closeDeleteConfirmation();
      showToast("This account cannot delete shared workspace records.", true);
      return false;
    }
    const previousData = clone(data);
    data[collection] = data[collection].filter(item => item.id !== recordId);
    if (collection === "programs") {
      data.participants.forEach(person => { if (person.programId === recordId) person.programId = ""; });
    }
    if (collection === "participants") data.evaluations = data.evaluations.filter(item => item.participantId !== recordId);
    if (collection === "scenarios") {
      data.evaluations = data.evaluations.filter(item => item.scenarioId !== recordId);
      data.reports.forEach(item => { if (item.scenarioId === recordId) item.scenarioId = ""; });
    }
    try {
      await saveData(previousData);
      let fileCleanupError = "";
      if (collection === "materials" && record.storagePath && supabaseClient && !workspaceOffline && navigator.onLine) {
        const { error } = await supabaseClient.storage.from("training-materials").remove([record.storagePath]);
        if (error) {
          fileCleanupError = error.message;
          console.error("Material record deleted, but its uploaded file could not be removed:", error);
        }
      }
      render();
      showToast(fileCleanupError
        ? `Material record deleted, but its uploaded file needs cleanup: ${fileCleanupError}`
        : workspaceOffline || !navigator.onLine
          ? "Record deleted on this device. It will sync when the internet returns."
          : "Record deleted.", Boolean(fileCleanupError));
      closeDeleteConfirmation(false);
      return true;
    } catch (error) {
      console.error("Unable to delete record:", error);
      data = previousData;
      render();
      showToast(`Delete failed: ${error.message}`, true);
      return false;
    }
  }
  function closeDeleteConfirmation(restoreFocus = true) {
    deleteConfirmationBackdrop.classList.add("hidden");
    deleteConfirmationBackdrop.removeAttribute("data-collection");
    deleteConfirmationBackdrop.removeAttribute("data-record-id");
    const focusTarget = deleteConfirmationFocusTarget;
    deleteConfirmationFocusTarget = null;
    if (restoreFocus && focusTarget?.isConnected) focusTarget.focus();
  }
  function filterCurrentTable() {
    const search = content.querySelector("[data-search]");
    const query = search?.value.toLowerCase().trim() || "";
    const filters = [...content.querySelectorAll("[data-filter]")].filter(filter => filter.value);
    const collection = search?.dataset.search;
    const table = content.querySelector("#records-table");
    if (!collection || !table) return;
    const passingScore = Number(data.evaluationSettings[0]?.passingScore) || 80;
    const searchable = {
      programs: item => [item.title, item.disasterType, item.type, item.location, item.description, item.status, item.instructorName],
      scenarios: item => [item.title, item.hazard, item.objectives, item.steps, item.severity, item.affectedZone, item.occurrenceTime, item.decisionQuestion, item.decisionOptions],
      participants: item => [item.name, item.age, item.gender, item.email, item.phone, item.address, item.zone, item.barangay, item.municipality, item.province, item.participantType, item.specialNeedsNotes, ...(Array.isArray(item.specialNeeds) ? item.specialNeeds : []), programName(item.programId), item.status],
      evaluations: item => [participantName(item.participantId), scenarioName(item.scenarioId), item.feedback, ...evaluationRecommendations(item)]
    }[collection];
    if (!searchable) return;
    const records = data[collection].filter(item => {
      const matchesSearch = !query || searchable(item).some(value => String(value || "").toLowerCase().includes(query));
      const matchesFilter = filters.every(filter => item[filter.dataset.filterKey] === filter.value);
      return matchesSearch && matchesFilter;
    });
    const renderers = {
      programs: item => `<tr><td class="primary-cell">${escapeHTML(item.title)}<span class="secondary-cell">${escapeHTML(item.description || item.location)}</span></td><td>${escapeHTML(item.disasterType || "General preparedness")}</td><td>${formatDate(item.date)}${item.time ? `<span class="secondary-cell">${escapeHTML(item.time)}</span>` : ""}</td><td>${escapeHTML(item.type)}</td><td>${escapeHTML(item.location)}</td><td>${data.participants.filter(p => p.programId === item.id).length} / ${escapeHTML(item.capacity)}</td><td>${badge(item.status)}</td>${actionsCell("programs", item.id)}</tr>`,
      scenarios: item => `<tr><td class="primary-cell">${escapeHTML(item.title)}<span class="secondary-cell scenario-details">${escapeHTML(item.objectives || "No objectives added")}</span></td><td>${escapeHTML(item.hazard)}</td><td>${badge(item.severity)}</td><td>${escapeHTML(item.affectedZone || "Not set")} · ${escapeHTML(item.occurrenceTime || "Not set")}</td><td>${item.decisionQuestion ? "Branching decision set" : item.steps ? "Steps defined" : "Not defined"}</td><td>${escapeHTML(item.duration)} min</td>${actionsCell("scenarios", item.id)}</tr>`,
      participants: item => {
        const needs = Array.isArray(item.specialNeeds) ? item.specialNeeds : [];
        return `<tr><td class="primary-cell">${escapeHTML(item.name)}<span class="secondary-cell">${escapeHTML(item.age ? `${item.age} years old` : "Age not recorded")} · ${escapeHTML(item.gender || "Gender not recorded")}</span></td><td>${escapeHTML(item.email)}<span class="secondary-cell">${escapeHTML(item.phone)}</span></td><td>${escapeHTML(item.zone || "Zone not recorded")}<span class="secondary-cell">${escapeHTML([item.address, item.barangay, item.municipality || "Cainta", item.province || "Rizal"].filter(Boolean).join(", "))}</span></td><td>${escapeHTML(item.participantType || item.affiliation || "Resident")}</td><td>${needs.length ? needs.map(need => badge(need)).join(" ") : "None recorded"}${item.specialNeedsNotes ? `<span class="secondary-cell">${escapeHTML(item.specialNeedsNotes)}</span>` : ""}</td><td>${escapeHTML(programName(item.programId))}</td><td>${badge(item.status)}</td>${actionsCell("participants", item.id)}</tr>`;
      },
      evaluations: item => {
        const score = averageScore(item);
        const passed = score >= passingScore;
        return `<tr><td class="primary-cell">${escapeHTML(participantName(item.participantId))}<span class="secondary-cell">${escapeHTML(scenarioName(item.scenarioId))}</span></td><td>${formatDate(item.date)}</td><td>${item.preparedness} / 5</td><td>${item.response} / 5</td><td>${item.accuracy ?? "—"} / 5</td><td>${item.responseTimeSeconds ? `${escapeHTML(item.responseTimeSeconds)} sec` : "—"}</td><td class="score-pill">${score}%</td><td>${badge(passed ? "Passed" : "Needs improvement")}${passed ? `<span class="secondary-cell">Certificate eligible · ${escapeHTML(data.evaluationSettings[0]?.certificateTitle || "Certificate of Completion")}</span>` : ""}<span class="secondary-cell">${escapeHTML(evaluationRecommendations(item).join(" "))}</span></td>${actionsCell("evaluations", item.id)}</tr>`;
      }
    };
    table.querySelector("tbody").innerHTML = records.map(renderers[collection]).join("") || emptyRow(table.rows[0].cells.length, "No matching records", "Try another search or filter.");
    const footer = content.querySelector(".table-footer");
    if (footer) footer.textContent = `${records.length} record${records.length === 1 ? "" : "s"}`;
  }
  function filterStaffRoster() {
    const programId = content.querySelector("[data-staff-program-filter]")?.value || "";
    const zone = content.querySelector("[data-staff-zone-filter]")?.value || "";
    content.querySelectorAll("#records-table tbody tr[data-program-id]").forEach(row => {
      row.hidden = Boolean((programId && row.dataset.programId !== programId) || (zone && row.dataset.zone !== zone));
    });
  }
  function stopStaffQRScanner() {
    qrScannerActive = false;
    qrScannerStream?.getTracks().forEach(track => track.stop());
    qrScannerStream = null;
    const video = content.querySelector(".qr-scanner-video");
    if (video) {
      video.pause();
      video.srcObject = null;
      video.classList.add("hidden");
    }
    content.querySelector("[data-action='start-qr-scanner']")?.classList.remove("hidden");
    content.querySelector("[data-action='stop-qr-scanner']")?.classList.add("hidden");
  }
  async function recordScannedAttendance(participant) {
    const previousData = clone(data);
    const existing = data.staffActivities.find(activity =>
      activity.operationType === "Attendance check-in" &&
      activity.programId === participant.programId &&
      activity.participantId === participant.id
    );
    const activity = {
      ...(existing || {}),
      id: existing?.id || uid(schemas.staffActivities.prefix),
      operationType: "Attendance check-in",
      programId: participant.programId,
      participantId: participant.id,
      status: "Present",
      details: "QR roster check-in",
      instructorId: currentProfile.id,
      createdAt: new Date().toISOString()
    };
    if (existing) {
      Object.assign(existing, activity);
    } else {
      data.staffActivities.push(activity);
    }
    try {
      await saveData(previousData);
      render();
      showToast(`${participant.name} checked in.`);
    } catch (error) {
      console.error("Unable to save QR attendance:", error);
      data = previousData;
      render();
      showToast(`QR check-in failed: ${error.message}`, true);
    }
  }
  async function startStaffQRScanner() {
    const status = content.querySelector(".qr-scanner-status");
    const video = content.querySelector(".qr-scanner-video");
    if (!status || !video) return;
    if (typeof BarcodeDetector === "undefined") {
      status.textContent = "QR scanning is not supported by this browser. Use the manual check-in roster.";
      showToast("This browser does not support QR detection. Use the manual roster.", true);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = "Camera access requires a secure browser context. Use the manual roster if camera access is unavailable.";
      showToast("Camera access is unavailable in this context. Use manual roster check-in.", true);
      return;
    }
    try {
      stopStaffQRScanner();
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      qrScannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      video.srcObject = qrScannerStream;
      video.classList.remove("hidden");
      await video.play();
      qrScannerActive = true;
      status.textContent = "Camera active. Scan a participant ID QR code.";
      content.querySelector("[data-action='start-qr-scanner']")?.classList.add("hidden");
      content.querySelector("[data-action='stop-qr-scanner']")?.classList.remove("hidden");
      const scan = async () => {
        if (!qrScannerActive) return;
        try {
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            const detections = await detector.detect(video);
            const rawValue = detections[0]?.rawValue?.trim();
            if (rawValue) {
              const participantId = rawValue.replace(/^ONECAINTA:/i, "");
              const participant = data.participants.find(person => person.id === participantId);
              if (!participant) {
                status.textContent = "QR code not found in your assigned roster. Continue scanning or use manual check-in.";
              } else {
                stopStaffQRScanner();
                await recordScannedAttendance(participant);
                return;
              }
            }
          }
        } catch (error) {
          console.error("QR scanner could not read the camera frame:", error);
          stopStaffQRScanner();
          status.textContent = `Scanner stopped: ${error.message}`;
          showToast(`QR scanner stopped: ${error.message}`, true);
          return;
        }
        if (qrScannerActive) window.requestAnimationFrame(scan);
      };
      window.requestAnimationFrame(scan);
    } catch (error) {
      stopStaffQRScanner();
      console.error("Unable to start the QR scanner:", error);
      status.textContent = `Camera could not start: ${error.message}`;
      showToast(`Camera could not start: ${error.message}`, true);
    }
  }
  async function generateAIDrillSummary(button) {
    if (!canManageWorkspace() && !canManageAssignedPrograms()) {
      showToast("Only authorized Staff and Admin accounts can generate drill summaries.", true);
      return;
    }
    const output = content.querySelector("[data-ai-report-summary-text]");
    if (!output) return;
    const reportCount = canManageAssignedPrograms() ? staffFieldReports().length : data.reports.length;
    const assessmentCount = data.aiAssessments.length + data.evaluations.length;
    const uniqueResidents = new Set(data.aiAssessments.map(item => item.resident_id).filter(Boolean));
    data.evaluations.forEach(item => {
      const participant = data.participants.find(person => person.id === item.participantId);
      if (participant?.userId) uniqueResidents.add(participant.userId);
    });
    const hazards = [...new Set([
      ...data.programs.map(program => program.disasterType || "General preparedness"),
      ...data.aiAssessments.map(item => item.hazard)
    ])].slice(0, 10);
    const gaps = [...new Set(data.aiAssessments.flatMap(item =>
      Array.isArray(item.knowledge_gaps) ? item.knowledge_gaps : []
    ))].slice(0, 10);
    const summary = {
      reportCount,
      evaluationCount: assessmentCount,
      residentCount: uniqueResidents.size,
      hazards,
      gaps
    };
    button.disabled = true;
    output.textContent = "Generating an aggregate-only draft. Please wait…";
    try {
      const { data: result, error } = await supabaseClient.functions.invoke("kabalikat-ai", {
        body: { action: "report-summary", summary }
      });
      if (error || result?.error || !result?.summary) {
        throw new Error(error?.message || result?.error || "No summary was returned.");
      }
      output.textContent = `${result.summary} Draft generated locally from system data; authorized staff must review and verify it before official use.`;
    } catch (error) {
      console.error("Unable to generate KABALIKAT report summary:", error);
      output.textContent = `AI summary unavailable: ${error.message}`;
      showToast(`AI summary could not be generated: ${error.message}`, true);
    } finally {
      button.disabled = false;
    }
  }
  function exportReports() {
    const header = [
      "Report title", "Date", "Start time", "End time", "Location", "Scenario",
      "Target population", "Attendance", "Confirmed safe", "Missing", "Injured",
      "Attendance rate (%)", "Outcome", "Bottlenecks", "After-action review",
      "Summary and lessons learned", "Incidents and follow-up actions"
    ];
    const quote = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const lines = [header, ...data.reports.map(report => [
      report.title, report.date, report.startTime, report.endTime, report.location,
      scenarioName(report.scenarioId), report.targetPopulation, report.attendance,
      report.safeCount, report.missingCount, report.injuredCount,
      report.targetPopulation ? Math.round(Number(report.attendance) / Number(report.targetPopulation) * 100) : "",
      report.outcome, report.bottlenecks, report.aarNotes, report.summary, report.incidents
    ])].map(row => row.map(quote).join(",")).join("\r\n");
    const blob = new Blob(["\ufeff", lines], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `one-cainta-drill-reports-${todayDate()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Drill reports exported as CSV.");
  }
  function exportStaffFieldReports() {
    if (!canManageAssignedPrograms()) {
      showToast("Only assigned Staff accounts can export field reports.", true);
      return;
    }
    const reports = staffFieldReports();
    if (!reports.length) {
      showToast("There are no assigned field reports to export.", true);
      return;
    }
    const header = [
      "Activity", "Date", "Program", "Scenario", "Status", "Zone", "Incident location",
      "Target population", "Attendance", "Confirmed safe", "Missing", "Injured",
      "Field details", "After-action review"
    ];
    const csvCell = value => {
      const text = String(value ?? "");
      const safe = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const lines = [header, ...reports.map(item => [
      item.operationType,
      String(item.createdAt || "").slice(0, 10),
      byId("programs", item.programId)?.title || "Assigned session",
      scenarioName(item.scenarioId),
      item.status,
      item.zone,
      item.incidentLocation,
      item.targetPopulation,
      item.attendance,
      item.safeCount,
      item.missingCount,
      item.injuredCount,
      item.details,
      item.aarNotes
    ])].map(row => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\ufeff", lines], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `one-cainta-assigned-field-reports-${todayDate()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Assigned field reports exported as CSV.");
  }
  function printStaffFieldReports() {
    if (!canManageAssignedPrograms()) {
      showToast("Only assigned Staff accounts can print field reports.", true);
      return;
    }
    const reports = staffFieldReports();
    if (!reports.length) {
      showToast("There are no assigned field reports to print.", true);
      return;
    }
    const popup = window.open("", "_blank", "width=850,height=700");
    if (!popup) {
      showToast("Allow pop-ups to print or save field reports.", true);
      return;
    }
    const sections = reports.map(item => `<article><h2>${escapeHTML(item.operationType)}</h2><p class="meta">${escapeHTML(byId("programs", item.programId)?.title || "Assigned session")} · ${escapeHTML(scenarioName(item.scenarioId))} · ${formatDate(String(item.createdAt || "").slice(0, 10))}</p><p><strong>Status:</strong> ${escapeHTML(item.status || "Not recorded")} · <strong>Zone:</strong> ${escapeHTML(item.zone || "Not recorded")}</p>${item.incidentLocation ? `<p><strong>Incident location:</strong> ${escapeHTML(item.incidentLocation)}</p>` : ""}${item.operationType === "Headcount & AAR" ? `<p><strong>Headcount:</strong> ${escapeHTML(item.attendance ?? "—")} present of ${escapeHTML(item.targetPopulation ?? "—")} · ${escapeHTML(item.safeCount ?? 0)} safe · ${escapeHTML(item.missingCount ?? 0)} missing · ${escapeHTML(item.injuredCount ?? 0)} injured</p>` : ""}<h3>Field details</h3><div class="box">${escapeHTML(item.details || "None recorded.")}</div><h3>After-action review</h3><div class="box">${escapeHTML(item.aarNotes || "None recorded.")}</div></article>`).join("");
    popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Assigned field reports</title><style>body{font:14px Arial,sans-serif;max-width:780px;margin:40px auto;color:#263746;line-height:1.55}h1{color:#102a43}h2{margin-top:30px;color:#176b75}h3{margin:16px 0 6px;font-size:14px}.meta{color:#627585}.box{padding:12px;border:1px solid #dce5e9;border-radius:6px;white-space:pre-wrap}article{break-inside:avoid;border-bottom:1px solid #dce5e9;padding-bottom:20px;margin-bottom:20px}.notice{padding:10px;background:#fff5dd;border:1px solid #f0d7a0}@media print{body{margin:20px auto}}</style></head><body><p>MUNICIPALITY OF CAINTA, RIZAL · STAFF FIELD RECORDS</p><h1>Assigned field reports &amp; after-action notes</h1><p class="notice">Draft staff-submitted records. Review and approve through authorized municipal channels before official distribution.</p>${sections}<script>window.onload=()=>window.print()<\/script></body></html>`);
    popup.document.close();
  }
  function printReport(id) {
    const report = byId("reports", id);
    if (!report) return;
    const scenario = scenarioName(report.scenarioId);
    const popup = window.open("", "_blank", "width=850,height=700");
    if (!popup) {
      showToast("Allow pop-ups to print a report.", true);
      return;
    }
    const attendanceRate = report.targetPopulation ? `${Math.round(Number(report.attendance) / Number(report.targetPopulation) * 100)}%` : "Not recorded";
    popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHTML(report.title)}</title><style>body{font:14px Arial,sans-serif;max-width:760px;margin:48px auto;color:#263746;line-height:1.6}h1{color:#102a43}h2{margin-top:25px;color:#176b75;font-size:15px}.meta{color:#627585}.box{padding:14px;border:1px solid #dce5e9;border-radius:6px;white-space:pre-wrap}.headcount{display:flex;gap:24px;padding:12px;border:1px solid #dce5e9;border-radius:6px}@media print{body{margin:20px auto}}</style></head><body><p>MUNICIPALITY OF CAINTA, RIZAL · DISASTER PREPAREDNESS</p><h1>${escapeHTML(report.title)}</h1><p class="meta">${formatDate(report.date)} · ${escapeHTML(report.startTime || "Start time not recorded")}–${escapeHTML(report.endTime || "End time not recorded")} · ${escapeHTML(report.location)}</p><p><strong>Scenario:</strong> ${escapeHTML(scenario)}<br><strong>Outcome:</strong> ${escapeHTML(report.outcome)}<br><strong>Attendance:</strong> ${escapeHTML(report.attendance)} of ${escapeHTML(report.targetPopulation ?? "Not recorded")} (${attendanceRate})</p><div class="headcount"><span><strong>${escapeHTML(report.safeCount ?? 0)}</strong> safe</span><span><strong>${escapeHTML(report.missingCount ?? 0)}</strong> missing</span><span><strong>${escapeHTML(report.injuredCount ?? 0)}</strong> injured</span></div><h2>Summary and lessons learned</h2><div class="box">${escapeHTML(report.summary)}</div><h2>Bottlenecks</h2><div class="box">${escapeHTML(report.bottlenecks || "None reported.")}</div><h2>After-action review and recommended improvements</h2><div class="box">${escapeHTML(report.aarNotes || "None recorded.")}</div><h2>Incidents and follow-up actions</h2><div class="box">${escapeHTML(report.incidents || "None reported.")}</div><script>window.onload=()=>window.print()<\/script></body></html>`);
    popup.document.close();
  }

  const sidebar = document.getElementById("sidebar");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");
  const mobileMenuButton = document.getElementById("mobile-menu");
  const mobileNavigation = window.matchMedia("(max-width: 700px)");
  function setSidebarOpen(isOpen, restoreFocus = false) {
    sidebar.classList.toggle("open", isOpen);
    sidebarBackdrop.classList.toggle("hidden", !isOpen);
    mobileMenuButton.setAttribute("aria-expanded", String(isOpen));
    mobileMenuButton.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    sidebar.setAttribute("aria-hidden", String(!isOpen && mobileNavigation.matches));
    sidebar.inert = !isOpen && mobileNavigation.matches;
    if (isOpen) document.getElementById("sidebar-close").focus();
    else if (restoreFocus) mobileMenuButton.focus();
  }
  setSidebarOpen(false);
  document.querySelector(".main-nav").addEventListener("click", event => {
    const button = event.target.closest(".nav-link");
    if (!button || button.classList.contains("hidden") || !currentProfile ||
        !allowedPagesForRole(currentProfile.role).includes(button.dataset.page)) return;
    currentPage = button.dataset.page;
    setSidebarOpen(false, true);
    render();
  });
  mobileMenuButton.addEventListener("click", () => setSidebarOpen(!sidebar.classList.contains("open")));
  document.getElementById("sidebar-close").addEventListener("click", () => setSidebarOpen(false, true));
  sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false, true));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && sidebar.classList.contains("open")) {
      setSidebarOpen(false, true);
    }
  });
  content.addEventListener("click", event => {
    if (event.target.closest("[data-navigate]")) setSidebarOpen(false);
  });
  mobileNavigation.addEventListener("change", event => {
    if (!event.matches) setSidebarOpen(false);
    else setSidebarOpen(sidebar.classList.contains("open"));
  });
  const syncStatusButton = document.getElementById("sync-status-button");
  const conflictsDialog = document.getElementById("offline-conflicts-dialog");
  syncStatusButton.addEventListener("click", async () => {
    if (!currentProfile) return;
    try {
      const conflicts = await window.OneCaintaOffline.getConflicts(currentProfile.id);
      workspaceConflicts = conflicts.filter(canViewWorkspaceConflict);
      if (workspaceConflicts.length) {
        renderWorkspaceConflicts();
        conflictsDialog.showModal();
      } else if (offlineWorkspaceOnly && navigator.onLine) {
        showToast("Sign in again while online to sync the changes saved on this device.", true);
      } else if (navigator.onLine) {
        await syncWorkspaceChanges();
      } else {
        showToast("Your changes are saved on this device. They will sync when the internet returns.");
      }
    } catch (error) {
      console.error("Unable to open offline sync details:", error);
      showToast(`Could not read offline sync status: ${error.message}`, true);
    }
  });
  document.getElementById("offline-conflicts-close").addEventListener("click", () => conflictsDialog.close());
  conflictsDialog.addEventListener("click", event => {
    if (event.target === conflictsDialog) conflictsDialog.close();
  });
  document.getElementById("offline-conflicts-list").addEventListener("click", event => {
    const choiceButton = event.target.closest("[data-conflict-choice]");
    if (!choiceButton) return;
    choiceButton.disabled = true;
    resolveWorkspaceConflict(choiceButton.dataset.conflictKey, choiceButton.dataset.conflictChoice).catch(error => {
      console.error("Unable to resolve an offline workspace conflict:", error);
      choiceButton.disabled = false;
      showToast(`Could not save your conflict choice: ${error.message}`, true);
    });
  });
  document.getElementById("today-label").textContent = new Intl.DateTimeFormat("en-PH", { weekday: "short", month: "short", day: "numeric" }).format(new Date());
  const deleteConfirmationButton = document.getElementById("delete-confirmation-confirm");
  const signOutConfirmButton = document.getElementById("sign-out-confirm");
  const profileMenuTrigger = document.getElementById("user-avatar");
  const profileMenu = document.getElementById("profile-menu");
  const profileSettingsDialog = document.getElementById("profile-settings-dialog");
  const notificationBell = document.getElementById("notification-bell");
  notificationBell.addEventListener("click", () => {
    currentPage = "notifications";
    render();
    void refreshWorkspaceNotifications(true);
  });
  profileMenuTrigger.addEventListener("click", () => {
    const isOpen = profileMenu.classList.toggle("hidden") === false;
    profileMenuTrigger.setAttribute("aria-expanded", String(isOpen));
  });
  profileSettingsDialog.addEventListener("click", event => {
    const passwordToggle = event.target.closest("[data-password-toggle]");
    if (passwordToggle) togglePasswordVisibility(passwordToggle);
  });
  document.getElementById("profile-menu-open").addEventListener("click", openProfileSettings);
  document.getElementById("profile-menu-sign-out").addEventListener("click", () => {
    profileMenu.classList.add("hidden");
    profileMenuTrigger.setAttribute("aria-expanded", "false");
    signOutBackdrop.classList.remove("hidden");
    document.getElementById("sign-out-cancel").focus();
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".profile-menu-wrap")) {
      profileMenu.classList.add("hidden");
      profileMenuTrigger.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (!profileMenu.classList.contains("hidden")) {
      profileMenu.classList.add("hidden");
      profileMenuTrigger.setAttribute("aria-expanded", "false");
      profileMenuTrigger.focus();
    }
  });
  document.getElementById("profile-settings-close").addEventListener("click", () => profileSettingsDialog.close());
  profileSettingsDialog.addEventListener("close", () => {
    const passwordForm = document.getElementById("profile-password-form");
    passwordForm.reset();
    hidePasswordInputs(passwordForm);
    updatePasswordMatch("profile-new-password", "profile-confirm-password", "profile-password-match");
    updateSignupPasswordStrength("profile-new-password", "profile-password-strength");
  });
  profileSettingsDialog.addEventListener("click", event => {
    if (event.target === profileSettingsDialog) profileSettingsDialog.close();
  });
  document.getElementById("profile-details-form").addEventListener("submit", async event => {
    event.preventDefault();
    const submitButton = document.getElementById("profile-details-submit");
    const feedbackId = "profile-details-feedback";
    const phone = String(new FormData(event.target).get("phone") || "").trim();
    if (phone.length > 30) {
      setProfileFeedback(feedbackId, "Enter a contact number using no more than 30 characters.");
      return;
    }
    if (!currentProfile || !currentSession || offlineWorkspaceOnly || workspaceOffline || !navigator.onLine) {
      setProfileFeedback(feedbackId, "Connect to the internet and sign in again to update account details.");
      return;
    }
    if (phone === (currentProfile.phone || "")) {
      setProfileFeedback(feedbackId, "Your contact number is already up to date.", true);
      return;
    }
    submitButton.disabled = true;
    submitButton.textContent = "Saving...";
    setProfileFeedback(feedbackId, "");
    const previousPhone = currentProfile.phone || "";
    try {
      const { data: updatedProfile, error: profileError } = await supabaseClient.from("user_profiles")
        .update({ phone }).eq("id", currentProfile.id)
        .select("id,phone").single();
      if (profileError) throw profileError;
      if (!updatedProfile || updatedProfile.id !== currentProfile.id ||
          updatedProfile.phone !== phone) {
        throw new Error("The server did not confirm the contact number update.");
      }
      const { error: metadataError } = await supabaseClient.auth.updateUser({
        data: { ...currentSession.user.user_metadata, phone }
      });
      if (metadataError) {
        const { error: rollbackError } = await supabaseClient.from("user_profiles")
          .update({ phone: previousPhone }).eq("id", currentProfile.id);
        if (rollbackError) console.error("Unable to roll back the contact number after the account metadata update failed:", rollbackError);
        throw metadataError;
      }
      currentProfile = { ...currentProfile, phone };
      try {
        const { data: sessionResult, error: sessionError } = await supabaseClient.auth.getSession();
        if (sessionError) throw sessionError;
        if (sessionResult.session) currentSession = sessionResult.session;
      } catch (error) {
        console.error("Profile details were saved, but the updated session could not be refreshed:", error);
      }
      let snapshotMessage = "";
      try {
        await saveWorkspaceSnapshot();
      } catch (error) {
        console.error("Profile details were saved, but the offline snapshot could not be refreshed:", error);
        snapshotMessage = " Your device could not refresh its offline profile copy.";
      }
      setProfileFeedback(feedbackId, `Contact number updated.${snapshotMessage}`, true);
      showToast("Your contact number has been updated.");
    } catch (error) {
      console.error("Unable to update the contact number:", error);
      setProfileFeedback(feedbackId, `Could not update the contact number: ${error.message}`);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Save contact number";
    }
  });
  document.getElementById("profile-email-form").addEventListener("submit", async event => {
    event.preventDefault();
    const submitButton = document.getElementById("profile-email-submit");
    const feedbackId = "profile-email-feedback";
    const email = String(new FormData(event.target).get("email") || "").trim().toLowerCase();
    if (!currentProfile || !currentSession || offlineWorkspaceOnly || workspaceOffline || !navigator.onLine) {
      setProfileFeedback(feedbackId, "Connect to the internet and sign in again to change your email address.");
      return;
    }
    if (!email || !event.target.elements.email.validity.valid) {
      setProfileFeedback(feedbackId, "Enter a valid email address.");
      return;
    }
    if (email === String(currentSession.user.email || currentProfile.email).toLowerCase()) {
      setProfileFeedback(feedbackId, "This is already your current email address.");
      return;
    }
    submitButton.disabled = true;
    submitButton.textContent = "Sending confirmation...";
    setProfileFeedback(feedbackId, "");
    try {
      const { error } = await supabaseClient.auth.updateUser({ email });
      if (error) throw error;
      setProfileFeedback(feedbackId, "Check your email inbox and confirm the change. Your current email stays active until confirmation.", true);
    } catch (error) {
      console.error("Unable to request an email address change:", error);
      setProfileFeedback(feedbackId, `Could not update the email address: ${error.message}`);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Update email address";
    }
  });
  document.getElementById("profile-password-form").addEventListener("submit", async event => {
    event.preventDefault();
    const submitButton = document.getElementById("profile-password-submit");
    const feedbackId = "profile-password-feedback";
    const formData = new FormData(event.target);
    const currentPassword = String(formData.get("currentPassword") || "");
    const newPassword = String(formData.get("newPassword") || "");
    if (newPassword !== String(formData.get("confirmPassword") || "")) {
      setProfileFeedback(feedbackId, "The new passwords do not match.");
      return;
    }
    if (!meetsPasswordRequirements(newPassword)) {
      setProfileFeedback(feedbackId, "Use at least 8 characters, including uppercase and lowercase letters, a number, and a special character.");
      return;
    }
    if (!currentProfile || !currentSession || offlineWorkspaceOnly || workspaceOffline || !navigator.onLine) {
      setProfileFeedback(feedbackId, "Connect to the internet and sign in again to update your password.");
      return;
    }
    submitButton.disabled = true;
    submitButton.textContent = "Updating password...";
    setProfileFeedback(feedbackId, "");
    try {
      const email = currentSession.user.email || currentProfile.email;
      const config = readConfig();
      if (!config) throw new Error("The Supabase connection settings could not be loaded.");
      const passwordVerifier = window.supabase.createClient(config.url, config.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
      const { error: authError } = await passwordVerifier.auth.signInWithPassword({
        email,
        password: currentPassword
      });
      if (authError) throw new Error(`Current password could not be verified: ${authError.message}`);
      const { error: clearError } = await passwordVerifier.auth.signOut({ scope: "local" });
      if (clearError) {
        console.error("Unable to clear the temporary password verification session:", clearError);
        throw new Error("The password was verified, but the temporary verification session could not be cleared. Please try again.");
      }
      const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
      if (error) throw error;
      event.target.reset();
      hidePasswordInputs(event.target);
      updatePasswordMatch("profile-new-password", "profile-confirm-password", "profile-password-match");
      updateSignupPasswordStrength("profile-new-password", "profile-password-strength");
      setProfileFeedback(feedbackId, "Password updated successfully.", true);
      showToast("Your password has been updated.");
    } catch (error) {
      console.error("Unable to update account password:", error);
      setProfileFeedback(feedbackId, `Could not update your password: ${error.message}`);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Update password";
    }
  });
  ["pointerdown", "keydown", "touchstart", "wheel", "scroll", "mousemove"].forEach(eventName => {
    document.addEventListener(eventName, handleWorkspaceActivity, { passive: true, capture: true });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !isAuthenticatedWorkspaceActive()) return;
    if (!idleTimeoutBackdrop.classList.contains("hidden")) {
      updateWorkspaceIdleCountdown();
    } else if (workspaceIdleDeadline && Date.now() >= workspaceIdleDeadline) {
      showWorkspaceIdleWarning();
    }
  });
  idleTimeoutContinueButton.addEventListener("click", resetWorkspaceIdleTimeout);
  idleTimeoutSignOutButton.addEventListener("click", () => { void endWorkspaceSessionAfterIdle(); });
  document.getElementById("delete-confirmation-cancel").addEventListener("click", () => closeDeleteConfirmation());
  deleteConfirmationBackdrop.addEventListener("click", event => {
    if (event.target === deleteConfirmationBackdrop) closeDeleteConfirmation();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !deleteConfirmationBackdrop.classList.contains("hidden")) {
      closeDeleteConfirmation();
    }
  });
  deleteConfirmationButton.addEventListener("click", async () => {
    deleteConfirmationButton.disabled = true;
    deleteConfirmationButton.textContent = "Deleting...";
    const deleted = await confirmDeleteRecord();
    if (!deleted && !deleteConfirmationBackdrop.classList.contains("hidden")) {
      deleteConfirmationButton.disabled = false;
      deleteConfirmationButton.textContent = "Delete";
    }
  });
  const closeSignOutDialog = (restoreFocus = true) => {
    signOutBackdrop.classList.add("hidden");
    signOutConfirmButton.disabled = false;
    signOutConfirmButton.textContent = "Sign out";
    if (restoreFocus) profileMenuTrigger.focus();
  };
  document.getElementById("sign-out-cancel").addEventListener("click", () => closeSignOutDialog());
  signOutBackdrop.addEventListener("click", event => {
    if (event.target === signOutBackdrop) closeSignOutDialog();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !signOutBackdrop.classList.contains("hidden")) closeSignOutDialog();
  });
  signOutConfirmButton.addEventListener("click", async () => {
    signOutConfirmButton.disabled = true;
    signOutConfirmButton.textContent = "Signing out...";
    signedOutScreenActive = true;
    showPageLoader("Signing out of One Cainta...");
    try {
      const { error } = offlineWorkspaceOnly
        ? { error: null }
        : await supabaseClient.auth.signOut({ scope: navigator.onLine ? "global" : "local" });
      if (error) throw error;
      closeSignOutDialog(false);
      if (offlineWorkspaceOnly) window.OneCaintaOffline.clearRememberedUser();
      currentSession = null;
      currentProfile = null;
      offlineWorkspaceOnly = false;
      workspaceOffline = false;
      data = emptyData();
      showSignedOutScreen();
    } catch (error) {
      signedOutScreenActive = false;
      closeSignOutDialog();
      console.error("Unable to sign out:", error);
      showToast(`Sign out failed: ${error.message || "Please try again."}`, true);
    } finally {
      hidePageLoader();
    }
  });
  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("modal-cancel").addEventListener("click", closeModal);
  backdrop.addEventListener("click", event => { if (event.target === backdrop) closeModal(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !backdrop.classList.contains("hidden")) closeModal(); });
  const accountSecurityBackdrop = document.getElementById("account-security-backdrop");
  accountSecurityBackdrop.addEventListener("click", event => {
    const passwordToggle = event.target.closest("[data-password-toggle='account-security-password']");
    if (passwordToggle) togglePasswordVisibility(passwordToggle);
  });
  document.querySelectorAll("[data-account-security-close]").forEach(button => {
    button.addEventListener("click", closeAccountSecurityDialog);
  });
  accountSecurityBackdrop.addEventListener("click", event => {
    if (event.target === accountSecurityBackdrop) closeAccountSecurityDialog();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !accountSecurityBackdrop.classList.contains("hidden")) {
      closeAccountSecurityDialog();
    }
  });
  document.getElementById("account-security-form").addEventListener("submit", async event => {
    event.preventDefault();
    const password = String(new FormData(event.target).get("password") || "");
    if (!password) {
      document.getElementById("account-security-password").focus();
      return;
    }
    await submitAccountSecurityAction(password, document.getElementById("account-security-submit"));
  });
  form.addEventListener("change", event => {
    if (event.target.name !== "programId" || form.dataset.collection !== "staffActivities") return;
    const operationType = form.elements.namedItem("operationType")?.value;
    if (operationType === "Walk-in registration") {
      const zoneField = form.elements.namedItem("zone");
      if (zoneField) zoneField.value = byId("programs", event.target.value)?.zone || "";
    }
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const collection = form.dataset.collection;
    const existing = editingId ? byId(collection, editingId) : null;
    if (existing ? !canEditRecord(collection, existing) :
      !(canManageWorkspace() ||
        (collection === "staffActivities" && canManageAssignedPrograms()) ||
        (collection === "trainingFeedback" && currentProfile?.role === "user"))) {
      showToast(canManageAssignedPrograms()
        ? "Staff can update only existing training programs assigned to their instructor account."
        : "User accounts cannot edit shared workspace records.", true);
      closeModal();
      return;
    }
    const record = collectForm(collection);
    if (!record) return;
    if (collection === "trainingFeedback") {
      const enrollment = userSessionRecords().find(session =>
        session.programId === record.programId && session.status === "Confirmed"
      );
      const program = byId("programs", record.programId);
      if (currentProfile?.role !== "user" || !enrollment || !residentAttendedSession(enrollment) ||
          program?.status !== "Completed" || !program.instructorId) {
        showToast("Instructor evaluation is available only after staff confirms your attendance at a completed session.", true);
        return;
      }
      record.userId = currentProfile.id;
      record.participantId = enrollment.id;
      record.instructorId = program.instructorId;
      record.date = todayDate();
    }
    if (collection === "participants" && record.status === "Confirmed") {
      const program = byId("programs", record.programId);
      const confirmed = data.participants.filter(person =>
        person.programId === record.programId && person.status === "Confirmed" && person.id !== editingId
      ).length;
      if (program && confirmed >= Number(program.capacity)) {
        showToast("This program has reached capacity. Register as pending or choose another program.", true);
        return;
      }
    }
    const previousData = clone(data);
    const wasEditing = Boolean(editingId);
    const materialFile = collection === "materials" ? form.elements.namedItem("materialFile")?.files?.[0] : null;
    if (collection === "materials" && !record.url && !materialFile && !existing?.storagePath) {
      const urlControl = form.elements.namedItem("url");
      urlControl.setCustomValidity("Add an HTTPS link or upload a file.");
      urlControl.reportValidity();
      urlControl.setCustomValidity("");
      return;
    }
    if (materialFile) {
      const allowedTypes = ["application/pdf", "image/png", "image/jpeg", "image/webp", "video/mp4", "video/webm"];
      if (!allowedTypes.includes(materialFile.type) || materialFile.size > 30 * 1024 * 1024) {
        showToast("Upload a PDF, PNG/JPEG/WebP image, or MP4/WebM video no larger than 30 MB.", true);
        return;
      }
      if (workspaceOffline || !navigator.onLine || !supabaseClient) {
        showToast("File uploads require an online connection to the workspace.", true);
        return;
      }
    }
    if (wasEditing) record.id = editingId;
    else record.id = uid(schemas[collection].prefix);
    let uploadedStoragePath = null;
    let replacedFileCleanupFailed = false;
    const oldStoragePath = existing?.storagePath || null;
    try {
      if (materialFile) {
        const extension = materialFile.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
        const storagePath = `${record.id}/${uid("asset")}.${extension}`;
        const { error: uploadError } = await supabaseClient.storage
          .from("training-materials")
          .upload(storagePath, materialFile, { cacheControl: "3600", contentType: materialFile.type, upsert: false });
        if (uploadError) throw new Error(`The material file could not be uploaded: ${uploadError.message}`);
        uploadedStoragePath = storagePath;
        record.storagePath = storagePath;
      }
      if (wasEditing) {
        const index = data[collection].findIndex(item => item.id === editingId);
        if (index >= 0) data[collection][index] = { ...data[collection][index], ...record };
      } else {
        if (collection === "staffActivities") {
          record.instructorId = currentProfile.id;
          record.createdAt = new Date().toISOString();
          if (record.operationType === "Walk-in registration") {
            record.walkInParticipantId = uid("u");
          }
        }
        data[collection].push(record);
      }
      await saveData(previousData);
      if (uploadedStoragePath && oldStoragePath) {
        const { error: cleanupError } = await supabaseClient.storage.from("training-materials").remove([oldStoragePath]);
        if (cleanupError) {
          replacedFileCleanupFailed = true;
          console.error("New material saved, but the replaced file could not be removed:", cleanupError);
          showToast(`Material saved, but the previous file needs cleanup: ${cleanupError.message}`, true);
        }
      }
      closeModal();
      render();
      if (!replacedFileCleanupFailed) {
        showToast(workspaceOffline || !navigator.onLine
          ? "Saved on this device. This change will sync when the internet returns."
          : wasEditing ? "Changes saved successfully." : "Record added successfully.");
      }
    } catch (error) {
      console.error("Unable to save record:", error);
      if (uploadedStoragePath) {
        const { error: cleanupError } = await supabaseClient.storage.from("training-materials").remove([uploadedStoragePath]);
        if (cleanupError) console.error("Unable to remove the uploaded file after the record save failed:", cleanupError);
      }
      data = previousData;
      render();
      showToast(`Save failed: ${error.message}`, true);
    }
  });
  content.addEventListener("click", event => {
    const button = event.target.closest("[data-create],[data-action],[data-navigate]");
    if (!button) return;
    if ((button.dataset.create && !canManageWorkspace()) ||
        (button.dataset.action === "staff-new" && !canManageAssignedPrograms()) ||
        (button.dataset.action === "training-feedback" && currentProfile?.role !== "user") ||
        (["start-qr-scanner", "stop-qr-scanner"].includes(button.dataset.action) && !canManageAssignedPrograms()) ||
        (button.dataset.action === "edit" && !canEditRecord(button.dataset.collection, byId(button.dataset.collection, button.dataset.id))) ||
        (["delete", "seed-demo", "show-invite", "hide-invite"].includes(button.dataset.action) && !canManageWorkspace())) {
      showToast(canManageAssignedPrograms()
        ? "Staff can update only training programs assigned to their instructor account."
        : "Users can manage their own enrollments and profile, but not shared workspace records.", true);
      return;
    }
    if (button.dataset.create) openModal(button.dataset.create);
    if (button.dataset.action === "staff-new") {
      openStaffActivity(
        button.dataset.operationType,
        button.dataset.programId || "",
        button.dataset.participantId || "",
        button.dataset.scenarioId || "",
        button.dataset.status || ""
      );
    }
    if (button.dataset.action === "training-feedback") {
      const feedback = button.dataset.id
        ? data.trainingFeedback.find(item => item.id === button.dataset.id)
        : data.trainingFeedback.find(item =>
          item.programId === button.dataset.programId && item.userId === currentProfile.id
        );
      openModal("trainingFeedback", feedback || { programId: button.dataset.programId });
    }
    if (button.dataset.action === "start-qr-scanner") void startStaffQRScanner();
    if (button.dataset.action === "stop-qr-scanner") stopStaffQRScanner();
    if (button.dataset.action === "start-resident-simulation") {
      if (!isResident()) return;
      const scenario = data.scenarios.find(item => item.id === button.dataset.scenarioId);
      if (scenario) startResidentScenario(scenario, button.closest(".drill-browser-card"));
    }
    if (button.dataset.action === "complete-resident-lesson") {
      if (isResident()) void completeResidentLesson(button.dataset.lessonId);
    }
    if (button.dataset.action === "apply-guest-program") {
      if (isGuest()) void applyForGuestProgram(button.dataset.programId);
    }
    if (button.dataset.action === "complete-guest-lesson") {
      if (isGuest()) void completeGuestLesson(button.dataset.lessonId);
    }
    if (button.dataset.action === "start-guest-simulation") {
      if (!isGuest()) return;
      const simulationForm = button.closest(".guest-simulation-form");
      if (!simulationForm) return;
      simulationForm.dataset.startedAt = String(Date.now());
      simulationForm.dataset.procedureSequence = "";
      simulationForm.querySelector("[name='selectedOption']").disabled = false;
      simulationForm.querySelectorAll("[data-action='record-guest-procedure']").forEach(step => { step.disabled = false; });
      simulationForm.querySelector("[data-action='submit-guest-simulation']").disabled = false;
      simulationForm.querySelector("[data-guest-simulation-status]").textContent = "Simulation started. Choose your decision and record the procedure steps.";
      button.disabled = true;
      button.textContent = "Simulation in progress";
    }
    if (button.dataset.action === "record-guest-procedure") {
      if (!isGuest()) return;
      const simulationForm = button.closest(".guest-simulation-form");
      const stepIndex = Number(button.dataset.stepIndex);
      if (!simulationForm || !simulationForm.dataset.startedAt || !Number.isInteger(stepIndex)) return;
      const sequence = String(simulationForm.dataset.procedureSequence || "").split(",").filter(Boolean);
      if (sequence.includes(String(stepIndex))) return;
      sequence.push(String(stepIndex));
      simulationForm.dataset.procedureSequence = sequence.join(",");
      button.disabled = true;
      button.classList.add("is-selected");
    }
    if (button.dataset.action === "submit-guest-simulation") {
      if (isGuest()) void submitGuestSimulation(button.closest(".guest-simulation-form"));
    }
    if (button.dataset.action === "review-guest-application") {
      void reviewGuestApplication(button.dataset.applicationId, button.dataset.status);
    }
    if (button.dataset.action === "issue-guest-certificate") {
      void issueGuestCertificate(button.dataset.applicationId);
    }
    if (button.dataset.action === "print-guest-certificate") {
      if (isGuest()) printGuestCertificate(button.dataset.verificationCode);
    }
    if (button.dataset.action === "email-guest-certificate") {
      if (isGuest()) void emailGuestCertificate(button.dataset.verificationCode);
    }
    if (button.dataset.action === "print-certificate") {
      if (isResident()) printResidentCertificate(button.dataset.reference);
    }
    if (button.dataset.action === "print-family-plan") {
      if (isResident()) printResidentFamilyPlan();
    }
    if (button.dataset.action === "share-certificate") {
      if (!isResident()) return;
      const certificate = residentCertificateRecords().find(item => item.reference === button.dataset.reference);
      if (!certificate) {
        showToast("This certificate is no longer eligible.", true);
        return;
      }
      const shareData = {
        title: data.evaluationSettings[0]?.certificateTitle || "Certificate of Completion",
        text: `${residentProfileDefaults().name || currentProfile.full_name} completed ${certificate.program.title} in Cainta, Rizal. Certificate reference: ${certificate.reference}.`
      };
      if (navigator.share) {
        void navigator.share(shareData).catch(error => {
          if (error.name !== "AbortError") {
            console.error("Unable to share resident certificate:", error);
            showToast(`Could not share the certificate: ${error.message}`, true);
          }
        });
      } else if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(shareData.text).then(
          () => showToast("Certificate summary copied to clipboard."),
          error => {
            console.error("Unable to copy certificate summary:", error);
            showToast(`Could not copy the certificate summary: ${error.message}`, true);
          }
        );
      } else {
        showToast(shareData.text);
      }
    }
    if (button.dataset.navigate) {
      currentPage = button.dataset.navigate;
      render();
    }
    if (button.dataset.action === "edit") {
      const item = byId(button.dataset.collection, button.dataset.id);
      if (item) openModal(button.dataset.collection, item);
    }
    if (button.dataset.action === "delete") deleteRecord(button.dataset.collection, button.dataset.id);
    if (button.dataset.action === "enroll") void enrollInProgram(button.dataset.programId);
    if (button.dataset.action === "record-procedure-step") {
      const decision = button.closest(".simulation-decision");
      const stepIndex = Number(button.dataset.stepIndex);
      if (!decision || !Number.isInteger(stepIndex) || stepIndex < 0 || button.disabled) return;
      const sequence = String(decision.dataset.procedureSequence || "").split(",").filter(Boolean);
      if (sequence.includes(String(stepIndex))) return;
      sequence.push(String(stepIndex));
      decision.dataset.procedureSequence = sequence.join(",");
      button.disabled = true;
      button.classList.add("is-selected");
    }
    if (button.dataset.action === "answer-scenario") {
      const scenario = data.scenarios.find(item => item.id === button.dataset.scenarioId);
      const options = String(scenario?.decisionOptions || "").split(/\r?\n/).map(option => option.trim()).filter(Boolean);
      const optionIndex = Number(button.dataset.optionIndex);
      const selectedOption = options[optionIndex];
      const consequences = String(scenario?.decisionConsequences || "").split(/\r?\n/).map(consequence => consequence.trim());
      const decision = button.closest(".simulation-decision");
      const feedback = decision?.querySelector("[data-scenario-feedback]");
      if (!scenario || !selectedOption || !scenario.correctDecision || !feedback) {
        showToast("This scenario needs a valid decision and feedback setup before it can be scored.", true);
        return;
      }
      const isCorrect = selectedOption.toLowerCase() === String(scenario.correctDecision).trim().toLowerCase();
      const consequence = consequences[optionIndex];
      const startedAt = Number(decision?.dataset.simulationStartedAt);
      const responseTime = startedAt ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : null;
      if (residentScenarioTimer) {
        window.clearInterval(residentScenarioTimer);
        residentScenarioTimer = null;
      }
      decision.querySelectorAll("[data-action='answer-scenario']").forEach(option => { option.disabled = true; });
      feedback.textContent = `${isCorrect ? "Correct decision." : `Not quite. The safest choice is: ${scenario.correctDecision}`} ${consequence ? `Simulation consequence: ${consequence}` : ""} ${scenario.decisionFeedback || ""}${responseTime === null ? "" : ` Practice response time: ${responseTime} seconds.`} Submitting this practice attempt for an automated rubric assessment.`;
      feedback.classList.toggle("is-correct", isCorrect);
      feedback.classList.toggle("is-incorrect", !isCorrect);
      if (responseTime !== null) void saveResidentAIAssessment(scenario, selectedOption, responseTime, decision, feedback);
    }
    if (button.dataset.action === "cancel-enrollment") void cancelUserEnrollment(button.dataset.participantId);
    if (button.dataset.action === "open-notifications") {
      currentPage = "notifications";
      render();
      void refreshWorkspaceNotifications(true);
    }
    if (button.dataset.action === "mark-all-notifications-read") void markWorkspaceNotificationRead();
    if (button.dataset.action === "view-notification") void openWorkspaceNotification(button.dataset.notificationId);
    if (button.dataset.action === "delete-notification") void deleteWorkspaceNotification(button.dataset.notificationId);
    if (button.dataset.action === "enable-phone-notifications") void enablePhoneNotifications();
    if (button.dataset.action === "disable-phone-notifications") void disablePhoneNotifications();
    if (button.dataset.action === "retry-training-emails") {
      if (!canManageWorkspace()) {
        showToast("Only an Admin can retry email alerts.", true);
        return;
      }
      void supabaseClient.functions.invoke("notify-new-training", { body: {} }).then(({ data: result, error }) => {
        if (error) {
          console.error("Unable to retry pending training email alerts:", error);
          showToast(`Email alerts could not be sent: ${error.message}`, true);
          return;
        }
        showToast(`${result?.sent ?? 0} pending training email alert${result?.sent === 1 ? "" : "s"} sent.`);
      }).catch(error => {
        console.error("Unable to retry pending training email alerts:", error);
        showToast(`Email alerts could not be sent: ${error.message}`, true);
      });
    }
    if (button.dataset.action === "export-reports") exportReports();
    if (button.dataset.action === "generate-ai-report-summary") void generateAIDrillSummary(button);
    if (button.dataset.action === "export-staff-field-reports") exportStaffFieldReports();
    if (button.dataset.action === "print-staff-field-reports") printStaffFieldReports();
    if (button.dataset.action === "print-report") printReport(button.dataset.id);
    if (button.dataset.action === "open-material") void openTrainingMaterial(button.dataset.path);
    if (button.dataset.action === "edit-announcement") editAnnouncement(button.dataset.id);
    if (button.dataset.action === "delete-announcement") void deleteAnnouncement(button.dataset.id);
    if (button.dataset.action === "edit-emergency-resource") editEmergencyResource(button.dataset.id);
    if (button.dataset.action === "delete-emergency-resource") void deleteEmergencyResource(button.dataset.id);
    if (button.dataset.action === "show-invite") content.querySelector("#invite-admin-form")?.classList.remove("hidden");
    if (button.dataset.action === "hide-invite") content.querySelector("#invite-admin-form")?.classList.add("hidden");
    if (button.dataset.action === "save-account-role") {
      if (!canManageWorkspace()) {
        showToast("Only an Admin can change workspace account roles.", true);
        return;
      }
      const selector = content.querySelector(`[data-role-user="${CSS.escape(button.dataset.accountId)}"]`);
      if (!selector || selector.value === selector.dataset.originalRole) return;
      openAccountSecurityDialog({
        type: "update-role",
        userId: button.dataset.accountId,
        email: button.dataset.accountEmail,
        role: selector.value
      });
    }
    if (button.dataset.action === "delete-account") {
      if (!canManageWorkspace()) {
        showToast("Only an Admin can delete workspace accounts.", true);
        return;
      }
      openAccountSecurityDialog({
        type: "delete",
        userId: button.dataset.accountId,
        email: button.dataset.accountEmail
      });
    }
    if (button.dataset.action === "resend-role-email") {
      if (!canManageWorkspace()) {
        showToast("Only an Admin can resend account verification emails.", true);
        return;
      }
      openAccountSecurityDialog({
        type: "resend-role-email",
        userId: button.dataset.accountId,
        email: button.dataset.accountEmail
      });
    }
    if (button.dataset.action === "seed-demo") {
      if (!window.confirm("Add the sample training, participant, scenario, evaluation, and report records to this empty workspace?")) return;
      const previousData = clone(data);
      data = clone(demoData);
      saveData(previousData).then(() => {
        render();
        showToast("Sample records added to the shared workspace.");
      }).catch(error => {
        console.error("Unable to seed demo records:", error);
        data = previousData;
        render();
        showToast(`Could not add sample records: ${error.message}`, true);
      });
    }
  });
  content.addEventListener("input", event => {
    if (event.target.matches("[data-search]")) filterCurrentTable();
    if (event.target.matches("[data-account-search]")) filterWorkspaceAccounts();
    if (event.target.matches("[data-drill-search]")) filterBrowseDrills();
  });
  content.addEventListener("change", async event => {
    if (event.target.matches("[data-filter]")) filterCurrentTable();
    if (event.target.matches("[data-staff-program-filter],[data-staff-zone-filter]")) filterStaffRoster();
    if (event.target.matches("[data-user-drill-filter]")) filterBrowseDrills();
    if (event.target.matches("[data-household-check]") && isResident()) {
      queuedResidentChecklist = [...content.querySelectorAll("[data-household-check]:checked")]
        .map(input => input.dataset.householdCheck);
      if (residentChecklistSaveTimer) window.clearTimeout(residentChecklistSaveTimer);
      residentChecklistSaveTimer = window.setTimeout(() => {
        residentChecklistSaveTimer = null;
        void saveResidentChecklist();
      }, 250);
    }
    if (event.target.matches("[data-account-filter]")) filterWorkspaceAccounts();
    if (event.target.matches("[data-role-user]")) {
      const selector = event.target;
      const row = selector.closest("[data-account-row]");
      const saveButton = row?.querySelector("[data-action='save-account-role']");
      if (saveButton) saveButton.disabled = selector.value === selector.dataset.originalRole;
    }
    if (event.target.matches("[data-account-status]")) {
      const selector = event.target;
      const { error } = await supabaseClient.from("user_profiles")
        .update({ account_status: selector.value }).eq("id", selector.dataset.accountStatus)
        .select("id,account_status").single();
      if (error) {
        console.error("Unable to update account status:", error);
        selector.value = selector.dataset.originalStatus;
        showToast(`Account status update failed: ${error.message}`, true);
        return;
      }
      selector.dataset.originalStatus = selector.value;
      selector.closest("[data-account-row]").dataset.accountState = selector.value;
      filterWorkspaceAccounts();
      showToast(`Account status set to ${selector.value}. This is a label only and does not change sign-in access.`);
    }
  });
  content.addEventListener("submit", async event => {
    if (event.target.matches("[data-guest-feedback-form]")) {
      event.preventDefault();
      if (!isGuest()) {
        showToast("Guest accounts can submit only Guest feedback.", true);
        return;
      }
      const formData = new FormData(event.target);
      const category = String(formData.get("category") || "");
      const comment = String(formData.get("comment") || "").trim();
      const rating = Number(formData.get("rating"));
      const programId = String(formData.get("programId") || "") || null;
      if (!["Training material", "Simulation realism", "Platform usability", "Suggestion"].includes(category) ||
          !Number.isInteger(rating) || rating < 1 || rating > 5 || !comment || comment.length > 1000) {
        showToast("Choose a feedback category and 1–5 star rating, and enter a comment under 1,000 characters.", true);
        return;
      }
      try {
        const { error } = await supabaseClient.rpc("submit_guest_feedback", {
          p_program_id: programId,
          p_category: category,
          p_rating: rating,
          p_comment: comment
        });
        if (error) throw error;
        await reloadWorkspaceData();
        showToast("Thank you. Your feedback was saved to your Guest account.");
      } catch (error) {
        console.error("Unable to submit Guest feedback:", error);
        showToast(`Feedback could not be submitted: ${error.message}`, true);
      }
      return;
    }
    if (event.target.matches("[data-announcement-form]")) {
      event.preventDefault();
      if (!canManageWorkspace()) {
        showToast("Only an Admin can publish workspace announcements.", true);
        return;
      }
      await saveAnnouncement(event.target);
      return;
    }
    if (event.target.matches("[data-emergency-resource-form]")) {
      event.preventDefault();
      if (!canManageWorkspace()) {
        showToast("Only an Admin can manage emergency resources.", true);
        return;
      }
      await saveEmergencyResource(event.target);
      return;
    }
    if (event.target.matches("[data-resident-household-form]")) {
      event.preventDefault();
      if (isResident()) await saveResidentHousehold(event.target);
      return;
    }
    if (event.target.matches("[data-resident-checkin-form]")) {
      event.preventDefault();
      if (isResident()) await saveResidentCheckin(event.target);
      return;
    }
    if (event.target.id !== "invite-admin-form") return;
    event.preventDefault();
    const formData = new FormData(event.target);
    const { error } = await supabaseClient.functions.invoke("invite-admin", {
      body: { email: formData.get("email"), fullName: formData.get("fullName"), role: formData.get("role") }
    });
    if (error) {
      console.error("Unable to invite workspace account:", error);
      showToast(`Invitation failed: ${error.message}`, true);
      return;
    }
    event.target.reset();
    event.target.classList.add("hidden");
    showToast("Invitation sent. The person must accept it using the invitation email.");
    renderUsers();
  });
  kabalikatWidget.addEventListener("click", event => {
    const launcher = event.target.closest("#kabalikat-launcher");
    if (launcher) {
      dismissKabalikatNudge();
      const isOpening = kabalikatChatPanel.hidden;
      kabalikatChatPanel.hidden = !isOpening;
      kabalikatLauncher.setAttribute("aria-expanded", String(isOpening));
      if (isOpening) kabalikatChatClose.focus();
      return;
    }
    if (event.target.closest("[data-kabalikat-chat-close]")) {
      kabalikatChatPanel.hidden = true;
      kabalikatLauncher.setAttribute("aria-expanded", "false");
      kabalikatLauncher.focus();
      return;
    }
    const suggestion = event.target.closest("[data-kabalikat-suggestion]");
    if (suggestion) {
      const question = kabalikatChatPanel.querySelector("#kabalikat-chat-question");
      question.value = suggestion.dataset.kabalikatSuggestion;
      kabalikatChatPanel.querySelector("[data-kabalikat-chat-form]").requestSubmit();
    }
  });
  kabalikatChatPanel.addEventListener("submit", async event => {
    if (!event.target.matches("[data-kabalikat-chat-form]")) return;
    event.preventDefault();
    await askKabalikatAssistant(event.target);
  });
  kabalikatChatQuestion.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!event.currentTarget.form?.querySelector("button[type='submit']").disabled) {
        event.currentTarget.form.requestSubmit();
      }
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || kabalikatChatPanel.hidden) return;
    kabalikatChatPanel.hidden = true;
    kabalikatLauncher.setAttribute("aria-expanded", "false");
    kabalikatLauncher.focus();
  });
  document.getElementById("auth-card").addEventListener("submit", async event => {
    event.preventDefault();
    const formData = new FormData(event.target);
    if (event.target.id === "connection-form") {
      const url = String(formData.get("url") || "").trim().replace(/\/+$/, "");
      const anonKey = String(formData.get("anonKey") || "").trim();
      let parsedUrl;
      try { parsedUrl = new URL(url); } catch { authMessage("Enter a valid Supabase project URL."); return; }
      if (parsedUrl.protocol !== "https:" || !anonKey) {
        authMessage("Use an HTTPS Supabase project URL and its public publishable/anon key.");
        return;
      }
      const config = { url, anonKey };
      try {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
      } catch (error) {
        console.error("Unable to save Supabase connection settings:", error);
        authMessage("Could not save the connection settings in this browser.");
        return;
      }
      try {
        await initializeSupabase(config);
      } catch (error) {
        console.error("Supabase connection failed:", error);
        renderAuth(error.message || "Could not connect to Supabase.");
      }
      return;
    }
    if (event.target.id === "login-form") {
      const email = String(formData.get("email")).trim().toLowerCase();
      const rememberEmail = event.target.querySelector("#remember-login-email")?.checked === true;
      try {
        if (rememberEmail) localStorage.setItem(REMEMBERED_LOGIN_EMAIL_KEY, email);
        else localStorage.removeItem(REMEMBERED_LOGIN_EMAIL_KEY);
      } catch (storageError) {
        console.error("Unable to save the remembered login email:", storageError);
        authMessage("This browser could not save the email preference. Sign-in will continue, but the email may not be remembered.");
      }
      const submitButton = event.target.querySelector('[type="submit"]');
      const attemptState = getLoginAttemptState(email);
      if (attemptState.lockedUntil > Date.now()) {
        updateLoginLockUI();
        return;
      }
      submitButton.disabled = true;
      showPageLoader("Signing in to One Cainta...");
      try {
        const { data: result, error } = await supabaseClient.auth.signInWithPassword({
          email,
          password: String(formData.get("password") || "")
        });
        if (error) {
          if (isInvalidCredentialsError(error)) {
            const state = recordFailedLogin(email);
            const passwordInput = event.target.querySelector("#login-password");
            if (passwordInput) passwordInput.value = "";
            submitButton.disabled = false;
            if (state.lockedUntil > Date.now()) updateLoginLockUI();
            else authMessage(`Sign-in failed. Attempt ${state.failures}/${LOGIN_MAX_ATTEMPTS}. Sign-in pauses for ${LOGIN_LOCK_DURATION_MS / 60_000} minutes after ${LOGIN_MAX_ATTEMPTS} failed attempts.`);
            return;
          }
          throw error;
        }
        clearFailedLogins(email);
        if (!result.session) throw new Error("Password sign-in succeeded but no session was returned. Try again.");
        await openWorkspace(result.session);
      } catch (error) {
        console.error("Password sign-in failed:", error);
        submitButton.disabled = false;
        if (error?.code === "email_not_confirmed" ||
            (typeof error?.message === "string" && /email not confirmed/i.test(error.message))) {
          showUnconfirmedEmailFeedback(email);
          return;
        }
        authMessage(error.message || "Sign-in could not be completed. Check your email and password.");
      } finally {
        hidePageLoader();
      }
      return;
    }
    if (event.target.id === "email-mfa-form") {
      const code = String(formData.get("code") || "").trim();
      const submitButton = event.target.querySelector('[type="submit"]');
      if (!/^\d{6}$/.test(code)) {
        authMessage("Enter the 6-digit code from your email.");
        return;
      }
      if (!pendingEmailMfaSession) {
        renderAuth("Your sign-in session expired. Please sign in again.");
        return;
      }
      submitButton.disabled = true;
      submitButton.textContent = "Verifying code...";
      try {
        const verification = await invokeEmailMfa("verify", code);
        if (verification.verified !== true) {
          authMessage("That code is incorrect or expired. Check your email and try again.");
          return;
        }
        const session = pendingEmailMfaSession;
        pendingEmailMfaSession = null;
        await openWorkspace(session);
      } catch (error) {
        console.error("Email security code verification failed:", error);
        authMessage(error.message || "Could not verify the email security code.");
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Verify and continue";
      }
      return;
    }
    if (event.target.id === "signup-form") {
      const fullName = String(formData.get("fullName") || "").trim();
      const email = String(formData.get("email") || "").trim().toLowerCase();
      if (!fullName || fullName.length > 100) {
        authMessage("Enter your name using no more than 100 characters.");
        return;
      }
      const password = String(formData.get("password") || "");
      if (password !== String(formData.get("confirmPassword") || "")) {
        authMessage("The password and confirmation do not match.");
        return;
      }
      if (!meetsPasswordRequirements(password)) {
        authMessage("Use at least 8 characters, including uppercase and lowercase letters, a number, and a special character.");
        return;
      }
      const submitButton = event.target.querySelector('[type="submit"]');
      submitButton.disabled = true;
      submitButton.setAttribute("aria-busy", "true");
      submitButton.innerHTML = '<span class="loading-spinner" aria-hidden="true"></span> Creating account...';
      try {
        const { data: result, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: SIGNUP_CONFIRMATION_REDIRECT_URL
          }
        });
        if (error) throw error;
        if (result.session) {
          await finishSignupConfirmation(result.session);
          return;
        }
        pendingConfirmationEmail = email;
        authMode = "confirmation";
        renderAuth();
      } catch (error) {
        console.error("Unable to create account:", error);
        const errorCode = String(error?.code || "").toLowerCase();
        const errorMessage = String(error?.message || "").toLowerCase();
        if (
          ["email_exists", "user_already_exists"].includes(errorCode) ||
          /user already registered|email already exists/.test(errorMessage)
        ) {
          pendingConfirmationEmail = email;
          authMode = "confirmation";
          renderAuth();
          return;
        }
        submitButton.disabled = false;
        submitButton.removeAttribute("aria-busy");
        submitButton.innerHTML = 'Create account <span aria-hidden="true">→</span>';
        authMessage(error.message || "Could not create your account. Check your connection and try again.");
      }
      return;
    }
    if (event.target.id === "forgot-password-form") {
      const email = String(formData.get("email") || "").trim().toLowerCase();
      const submitButton = event.target.querySelector('[type="submit"]');
      submitButton.disabled = true;
      submitButton.textContent = "Sending reset link...";
      try {
        const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
          redirectTo: AUTH_REDIRECT_URL
        });
        if (error) throw error;
        authMessage("If an account exists for that email, a password reset link has been sent.", true);
      } catch (error) {
        console.error("Unable to send password reset email:", error);
        authMessage(error.message || "Could not send the reset link. Check your connection and try again.");
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Send reset link";
      }
      return;
    }
    if (event.target.id === "password-setup-form") {
      const password = String(formData.get("password") || "");
      if (password !== String(formData.get("confirmPassword") || "")) {
        authMessage("The two passwords do not match.");
        return;
      }
      if (!meetsPasswordRequirements(password)) {
        authMessage("Use at least 8 characters, including uppercase and lowercase letters, a number, and a special character.");
        return;
      }
      const { error } = await supabaseClient.auth.updateUser({ password });
      if (error) {
        authMessage(error.message);
        return;
      }
      const { error: signOutError } = await supabaseClient.auth.signOut();
      if (signOutError) {
        console.error("Unable to end invitation or recovery session after setting password:", signOutError);
        authMessage(`Password saved, but the temporary session could not be closed: ${signOutError.message}`);
        return;
      }
      inviteSession = null;
      invitationRedirect = false;
      passwordRecovery = false;
      authMode = "login";
      renderAuth("Password saved. Sign in with your email and password.", true);
    }
  });
  ["copy", "cut", "paste", "drop"].forEach(eventName => {
    document.addEventListener(eventName, event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== "password" ||
          !["login-form", "signup-form"].includes(input.form?.id)) return;
      event.preventDefault();
    }, true);
  });
  document.getElementById("auth-card").addEventListener("input", event => {
    if (event.target.id === "signup-password") updateSignupPasswordStrength();
    if (["signup-password", "signup-confirm-password"].includes(event.target.id)) {
      updatePasswordMatch("signup-password", "signup-confirm-password", "signup-password-match");
    }
    if (event.target.id === "new-password") updateSignupPasswordStrength("new-password", "setup-password-strength");
    if (event.target.id === "login-email") updateLoginLockUI();
  });
  document.getElementById("profile-password-form").addEventListener("input", event => {
    if (event.target.id === "profile-new-password") {
      updateSignupPasswordStrength("profile-new-password", "profile-password-strength");
    }
    if (["profile-new-password", "profile-confirm-password"].includes(event.target.id)) {
      updatePasswordMatch("profile-new-password", "profile-confirm-password", "profile-password-match");
    }
  });
  document.getElementById("auth-card").addEventListener("click", async event => {
    const retryButton = event.target.closest("#retry-session-restore");
    if (retryButton) {
      await retrySessionRestore(retryButton);
      return;
    }
    const passwordToggle = event.target.closest("[data-password-toggle]");
    if (passwordToggle) {
      togglePasswordVisibility(passwordToggle);
      return;
    }
    const action = event.target.closest("[data-auth-action]")?.dataset.authAction;
    if (!action) return;
    if (action === "google-oauth") {
      const googleButton = event.target.closest("[data-auth-action]");
      googleButton.disabled = true;
      try {
        const { data: result, error } = await supabaseClient.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: AUTH_REDIRECT_URL }
        });
        if (error) throw error;
        if (!result.url) throw new Error("Google sign-in did not return a redirect URL. Check the Google provider configuration in Supabase.");
        window.location.assign(result.url);
      } catch (error) {
        console.error("Google sign-in could not be started:", error);
        googleButton.disabled = false;
        authMessage(error.message || "Could not start Google sign-in. Check the Google provider configuration and try again.");
      }
      return;
    }
    if (action === "resend-confirmation") {
      const email = String(pendingConfirmationEmail || document.getElementById("login-email")?.value || "").trim().toLowerCase();
      if (!email) {
        authMessage("Enter your email address above first.");
        document.getElementById("login-email")?.focus();
        return;
      }
      const resendButton = event.target.closest("[data-auth-action]");
      resendButton.disabled = true;
      try {
        const { error } = await supabaseClient.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: SIGNUP_CONFIRMATION_REDIRECT_URL }
        });
        if (error) throw error;
        authMessage("If this address has an unconfirmed account, a fresh confirmation link has been sent.", true);
      } catch (error) {
        console.error("Unable to resend signup confirmation:", error);
        authMessage(error.message || "Could not resend the confirmation email. Try again later.");
      } finally {
        resendButton.disabled = false;
      }
      return;
    }
    if (action === "email-mfa-resend") {
      if (!pendingEmailMfaSession) {
        renderAuth("Your sign-in session expired. Please sign in again.");
        return;
      }
      const resendButton = event.target.closest("[data-auth-action]");
      resendButton.disabled = true;
      try {
        const result = await invokeEmailMfa("send");
        if (result.verified) {
          const session = pendingEmailMfaSession;
          pendingEmailMfaSession = null;
          await openWorkspace(session);
          return;
        }
        authMessage(result.message || "A new security code was sent to your email.");
      } catch (error) {
        console.error("Unable to resend the email security code:", error);
        authMessage(error.message || "Could not send another security code.");
      } finally {
        resendButton.disabled = false;
      }
      return;
    }
    if (action === "email-mfa-cancel") {
      const { error } = await supabaseClient.auth.signOut();
      if (error) {
        console.error("Unable to cancel the email MFA sign-in:", error);
        authMessage(`Could not sign out: ${error.message}`);
        return;
      }
      pendingEmailMfaSession = null;
      authMode = "login";
      renderAuth("You have been signed out.");
      return;
    }
    if (action === "login") {
      authMode = "login";
      renderAuth();
    } else if (action === "signup") {
      authMode = "signup";
      renderAuth();
    } else if (action === "forgot") {
      authMode = "forgot";
      renderAuth();
    }
  });
  document.querySelectorAll("[data-theme-toggle]").forEach(button => {
    button.addEventListener("click", () => {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", button);
    });
  });
  updateThemeToggleButtons();
  document.querySelectorAll("[data-view]").forEach(control => {
    control.addEventListener("click", () => {
      if (control.dataset.view === "login") renderAuth();
      if (control.dataset.view === "landing") showLanding();
    });
  });
  initializeWorkspaceScrollMotion();
  initializeLandingMotion();
  initializeMastheadScrollAnimation();
  window.addEventListener("offline", () => {
    if (!currentProfile) return;
    workspaceOffline = true;
    stopWorkspaceActivityTracking();
    stopWorkspaceIdleTimeout();
    applyWorkspaceRole(currentProfile);
    if (currentPage === "users") currentPage = "dashboard";
    void updateWorkspaceSyncStatus();
    render();
  });
  window.addEventListener("online", () => {
    if (!currentSession || !currentProfile) return;
    if (offlineWorkspaceOnly) {
      void updateWorkspaceSyncStatus();
      showToast("Sign in again while online to sync the changes saved on this device.", true);
      return;
    }
    void syncWorkspaceChanges().then(() => {
      if (!workspaceOffline && currentSession) {
        startWorkspaceActivityTracking();
        startWorkspaceIdleTimeout();
        applyWorkspaceRole(currentProfile);
        render();
      }
    });
  });
  window.addEventListener("focus", () => { refreshCurrentProfile(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void recordWorkspaceActivity();
      refreshCurrentProfile();
      if (currentPage === "users") void refreshAccountActivity();
      if (navigator.onLine && currentProfile) void syncWorkspaceChanges();
    }
  });
  window.setInterval(() => { refreshCurrentProfile(); }, 60000);
  initializeAuth();
})();
