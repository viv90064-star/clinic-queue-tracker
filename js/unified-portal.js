/**
 * Clinic Queue Tracking System - Role-Based Unified Portal Controller
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Enforces strict role-based authentication and separation between:
 *  - Patient Login -> Patient Desk ONLY (Token Lookup, Queue Status, Turn Approaching)
 *  - Receptionist Login -> Receptionist Desk ONLY (Metrics, Patient Table, Call Controls)
 * 
 * Unauthenticated visitors see ONLY the Login Gateway.
 * Logged-in patients cannot view or access Receptionist pages.
 * Logged-in receptionists cannot view or access Patient Desk pages without logging out.
 */

// 1. Constants
const VALID_SAMPLE_TOKENS = ["021", "022", "023", "024", "025"];
const DEFAULT_DEMO_TOKEN = "025";

// 2. DOM Elements
const unifiedWrapper = document.getElementById("unifiedWrapper");
const headerLiveTicker = document.getElementById("headerLiveTicker");
const topbarGuestLabel = document.getElementById("topbarGuestLabel");
const topbarSessionBar = document.getElementById("topbarSessionBar");
const topbarRoleBadge = document.getElementById("topbarRoleBadge");
const headerSignOutBtn = document.getElementById("headerSignOutBtn");
const footerLinksContainer = document.getElementById("footerLinksContainer");

// Sections
const authGatewaySection = document.getElementById("authGatewaySection");
const patientViewSection = document.getElementById("patientViewSection");
const receptionViewSection = document.getElementById("receptionViewSection");
const accessDeniedSection = document.getElementById("accessDeniedSection");

// Login Gateway Tabs & Forms
const loginRoleTabPatient = document.getElementById("loginRoleTabPatient");
const loginRoleTabReception = document.getElementById("loginRoleTabReception");
const patientLoginPanel = document.getElementById("patientLoginPanel");
const receptionLoginPanel = document.getElementById("receptionLoginPanel");

// Patient Login Elements
const patientLoginForm = document.getElementById("patientLoginForm");
const patientLoginEmailInput = document.getElementById("patientLoginEmail");
const patientLoginPasswordInput = document.getElementById("patientLoginPassword");
const patientAuthErrorAlert = document.getElementById("patientAuthErrorAlert");
const patientLoginSubmitBtn = document.getElementById("patientLoginSubmitBtn");
const autofillPatientBtn = document.getElementById("autofillPatientBtn");

// Receptionist Login Elements
const staffLoginForm = document.getElementById("staffLoginForm");
const staffEmailInput = document.getElementById("staffEmail");
const staffPasswordInput = document.getElementById("staffPassword");
const authErrorAlert = document.getElementById("authErrorAlert");
const loginSubmitBtn = document.getElementById("loginSubmitBtn");
const autofillDemoBtn = document.getElementById("autofillDemoBtn");

// Patient Desk Views & Elements
const patientDeskAccountTag = document.getElementById("patientDeskAccountTag");
const patientLookupSubView = document.getElementById("patientLookupSubView");
const patientStatusSubView = document.getElementById("patientStatusSubView");
const tokenForm = document.getElementById("tokenForm");
const tokenInput = document.getElementById("tokenInput");
const errorAlert = document.getElementById("errorAlert");
const demoShortcutBtn = document.getElementById("demoShortcutBtn");

const inlineTurnAlert = document.getElementById("inlineTurnAlert");
const turnAlertIcon = document.getElementById("turnAlertIcon");
const turnAlertTitle = document.getElementById("turnAlertTitle");
const turnAlertMsg = document.getElementById("turnAlertMsg");

const tokenNumberDisplay = document.getElementById("tokenNumberDisplay");
const tokenStatusPill = document.getElementById("tokenStatusPill");
const tokenStatusText = document.getElementById("tokenStatusText");
const patientsAheadDisplay = document.getElementById("patientsAheadDisplay");
const waitTimeDisplay = document.getElementById("waitTimeDisplay");
const waitUnitDisplay = document.getElementById("waitUnitDisplay");
const progressStatusText = document.getElementById("progressStatusText");

const progressSegments = [
  document.getElementById("seg1"),
  document.getElementById("seg2"),
  document.getElementById("seg3"),
  document.getElementById("seg4"),
  document.getElementById("seg5")
];

const viewTurnStatusBtn = document.getElementById("viewTurnStatusBtn");
const backToLookupBtn = document.getElementById("backToLookupBtn");
const refreshBtn = document.getElementById("refreshBtn");

// Turn Approaching Modal
const turnApproachingModal = document.getElementById("turnApproachingModal");
const closeTurnStatusBtn = document.getElementById("closeTurnStatusBtn");
const approachingTokenDisplay = document.getElementById("approachingTokenDisplay");
const approachingRoomDisplay = document.getElementById("approachingRoomDisplay");

// Receptionist Desk Elements
const staffUserEmail = document.getElementById("staffUserEmail");
const signOutBtn = document.getElementById("signOutBtn");
const rcCurrentToken = document.getElementById("rcCurrentToken");
const rcNextToken = document.getElementById("rcNextToken");
const rcTotalWaiting = document.getElementById("rcTotalWaiting");
const rcWaitingBadge = document.getElementById("rcWaitingBadge");
const queueTableBody = document.getElementById("queueTableBody");
const receptionAlert = document.getElementById("receptionAlert");
const updateQueueBtn = document.getElementById("updateQueueBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");

// Access Denied Elements
const accessDeniedTitle = document.getElementById("accessDeniedTitle");
const accessDeniedDesc = document.getElementById("accessDeniedDesc");
const returnToAuthorizedDeskBtn = document.getElementById("returnToAuthorizedDeskBtn");
const deniedSignOutBtn = document.getElementById("deniedSignOutBtn");

// 3. Application State
let currentUser = null;
let currentActiveToken = null;
let activeLoginFormTab = "patient"; // "patient" | "reception"

// ==========================================================================
// 4. Login Gateway Tab Switching (Before Login ONLY)
// ==========================================================================
function switchLoginFormTab(roleTab) {
  activeLoginFormTab = roleTab;
  patientAuthErrorAlert.classList.remove("visible");
  authErrorAlert.classList.remove("visible");

  if (roleTab === "patient") {
    loginRoleTabPatient.classList.add("active-patient");
    loginRoleTabPatient.classList.remove("active-staff");
    loginRoleTabPatient.setAttribute("aria-selected", "true");

    loginRoleTabReception.classList.remove("active-staff", "active-patient");
    loginRoleTabReception.setAttribute("aria-selected", "false");

    patientLoginPanel.classList.add("active-login-panel");
    receptionLoginPanel.classList.remove("active-login-panel");
  } else {
    loginRoleTabReception.classList.add("active-staff");
    loginRoleTabReception.setAttribute("aria-selected", "true");

    loginRoleTabPatient.classList.remove("active-patient", "active-staff");
    loginRoleTabPatient.setAttribute("aria-selected", "false");

    receptionLoginPanel.classList.add("active-login-panel");
    patientLoginPanel.classList.remove("active-login-panel");
  }
}

// ==========================================================================
// 5. Role-Based View Visibility & Access Control
// ==========================================================================
function hideAllSections() {
  authGatewaySection.classList.remove("active-view");
  patientViewSection.classList.remove("active-view");
  receptionViewSection.classList.remove("active-view");
  accessDeniedSection.classList.remove("active-view");
}

function updateLiveHeaderTicker() {
  if (!headerLiveTicker) return;

  if (!currentUser) {
    headerLiveTicker.innerHTML = `<span class="portal-pulse-dot"></span> Queue System Online`;
    return;
  }

  const state = window.QueueService.getQueueState();
  const current = state.current_token || "021";
  const waiting = state.total_waiting;

  if (currentUser.role === "patient") {
    headerLiveTicker.innerHTML = `<span class="portal-pulse-dot"></span> Patient View • Now Serving #${current}`;
  } else {
    headerLiveTicker.innerHTML = `<span class="portal-pulse-dot"></span> Serving #${current} • ${waiting} waiting`;
  }
}

function renderRoleFilteredFooter(user) {
  if (!footerLinksContainer) return;

  const baseLinks = `
    <a href="Clinic_Queue_Final_MVP_Report.html" target="_blank" title="View final project submission report">📄 Final Submission Report (HTML)</a>
    <a href="https://github.com/viv90064-star/clinic-queue-tracker" target="_blank" rel="noopener noreferrer" title="View GitHub repository">🐙 GitHub Repository</a>
  `;

  if (!user) {
    footerLinksContainer.innerHTML = `
      <span style="font-weight: 600; color: #475569;">🔒 Sign in above as a Patient or Receptionist</span>
      ${baseLinks}
    `;
  } else if (user.role === "patient") {
    footerLinksContainer.innerHTML = `
      <a href="queue-status.html?token=${encodeURIComponent(currentActiveToken || DEFAULT_DEMO_TOKEN)}" title="Direct Patient Queue Status screen">📱 Standalone Patient Status View</a>
      ${baseLinks}
    `;
  } else if (user.role === "receptionist") {
    footerLinksContainer.innerHTML = `
      <a href="reception.html" title="Direct Receptionist Control screen">🖥️ Standalone Reception Dashboard</a>
      ${baseLinks}
    `;
  }
}

function showAccessDenied(user, attemptedRole) {
  hideAllSections();
  unifiedWrapper.classList.remove("reception-expanded");
  accessDeniedSection.classList.add("active-view");

  if (attemptedRole === "reception") {
    accessDeniedTitle.textContent = "Access Denied — Receptionist Desk Only";
    accessDeniedDesc.textContent = `You are currently signed in as a Patient (${user.email}). Patient accounts can only access the Patient Desk and are restricted from viewing or modifying the Receptionist Dashboard.`;
    returnToAuthorizedDeskBtn.textContent = "← Return to My Patient Desk";
  } else {
    accessDeniedTitle.textContent = "Access Denied — Patient Desk Only";
    accessDeniedDesc.textContent = `You are currently signed in as Clinic Reception Staff (${user.email}). The Patient Desk is reserved exclusively for Patient accounts. Log out first if you want to sign in as a patient.`;
    returnToAuthorizedDeskBtn.textContent = "← Return to Receptionist Desk";
  }
}

function clearRouteQueryParams() {
  if (window.history && window.history.replaceState) {
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  }
}

function handleAuthChange(user) {
  currentUser = user;
  hideAllSections();

  const urlParams = new URLSearchParams(window.location.search);
  const requestedTab = urlParams.get("tab");
  const requestedToken = urlParams.get("token");
  const hash = window.location.hash;

  if (!user) {
    // NOT LOGGED IN: Show Login Gateway ONLY
    unifiedWrapper.classList.remove("reception-expanded");
    authGatewaySection.classList.add("active-view");
    topbarGuestLabel.style.display = "block";
    topbarSessionBar.style.display = "none";

    // Pre-select login tab if URL explicitly requested one
    if (requestedTab === "reception" || hash === "#reception") {
      switchLoginFormTab("reception");
    } else {
      switchLoginFormTab("patient");
    }

    currentActiveToken = null;
    updateLiveHeaderTicker();
    renderRoleFilteredFooter(null);
    return;
  }

  // LOGGED IN: Show topbar session badge & Log Out button
  topbarGuestLabel.style.display = "none";
  topbarSessionBar.style.display = "flex";

  if (user.role === "patient") {
    topbarRoleBadge.className = "session-role-badge patient-role";
    topbarRoleBadge.textContent = `👤 Patient: ${user.email}`;

    // Check if patient tried to access Reception route directly via URL
    if (requestedTab === "reception" || hash === "#reception") {
      showAccessDenied(user, "reception");
      updateLiveHeaderTicker();
      renderRoleFilteredFooter(user);
      return;
    }

    // Unlock Patient Desk ONLY
    unifiedWrapper.classList.remove("reception-expanded");
    patientViewSection.classList.add("active-view");
    if (patientDeskAccountTag) {
      patientDeskAccountTag.textContent = `• Signed in: ${user.email}`;
    }

    // Check if token should auto-load
    const savedToken = sessionStorage.getItem("clinic_current_token");
    const targetToken = requestedToken
      ? normalizeToken(requestedToken)
      : (user.defaultToken || (savedToken && VALID_SAMPLE_TOKENS.includes(savedToken) ? savedToken : null));

    if (targetToken && VALID_SAMPLE_TOKENS.includes(targetToken)) {
      showPatientStatusView(targetToken);
    } else {
      showPatientLookupView();
    }
  } else if (user.role === "receptionist") {
    topbarRoleBadge.className = "session-role-badge staff-role";
    topbarRoleBadge.textContent = `👩‍💼 Staff: ${user.email}`;

    // Check if receptionist tried to access Patient route directly via URL
    if (requestedTab === "patient" || hash === "#patient" || requestedToken) {
      showAccessDenied(user, "patient");
      updateLiveHeaderTicker();
      renderRoleFilteredFooter(user);
      return;
    }

    // Unlock Receptionist Desk ONLY
    unifiedWrapper.classList.add("reception-expanded");
    receptionViewSection.classList.add("active-view");
    staffUserEmail.textContent = user.email;
    renderReceptionDashboard();
  }

  updateLiveHeaderTicker();
  renderRoleFilteredFooter(user);
}

// ==========================================================================
// 6. Patient Desk Controller
// ==========================================================================
function normalizeToken(rawInput) {
  const cleaned = (rawInput || "").trim();
  if (/^\d{1,2}$/.test(cleaned)) {
    return cleaned.padStart(3, "0");
  }
  return cleaned;
}

function showPatientError(msg) {
  errorAlert.textContent = msg;
  errorAlert.classList.add("visible");
  tokenInput.focus();
}

function clearPatientError() {
  errorAlert.textContent = "";
  errorAlert.classList.remove("visible");
}

function showPatientLookupView() {
  patientLookupSubView.classList.add("active-subview");
  patientStatusSubView.classList.remove("active-subview");
  clearPatientError();
  tokenInput.value = "";
  currentActiveToken = null;
  sessionStorage.removeItem("clinic_current_token");
  renderRoleFilteredFooter(currentUser);
}

function showPatientStatusView(tokenId) {
  currentActiveToken = tokenId;
  sessionStorage.setItem("clinic_current_token", tokenId);

  patientLookupSubView.classList.remove("active-subview");
  patientStatusSubView.classList.add("active-subview");

  renderPatientStatus();
  renderRoleFilteredFooter(currentUser);
}

function renderPatientProgressBar(activeStep, isCalling) {
  progressSegments.forEach((seg, index) => {
    if (index < activeStep) {
      seg.classList.add("active");
    } else {
      seg.classList.remove("active");
    }
  });

  if (isCalling) {
    progressStatusText.textContent = "Your turn now!";
    progressStatusText.style.color = "#166534";
  } else if (activeStep >= 4) {
    progressStatusText.textContent = "Almost there!";
    progressStatusText.style.color = "#d97706";
  } else if (activeStep >= 2) {
    progressStatusText.textContent = "Moving forward";
    progressStatusText.style.color = "#2563eb";
  } else {
    progressStatusText.textContent = "You're in line";
    progressStatusText.style.color = "#64748b";
  }
}

function renderPatientStatus() {
  if (!currentActiveToken || !currentUser || currentUser.role !== "patient") return;

  const info = window.QueueService.getTokenQueueInfo(currentActiveToken);

  if (!info) {
    showPatientError(`Token #${currentActiveToken} could not be found in today's active clinic queue.`);
    showPatientLookupView();
    return;
  }

  tokenNumberDisplay.textContent = info.tokenId;
  tokenStatusText.textContent = info.statusLabel;

  if (info.status === "calling") {
    tokenStatusPill.className = "status-pill calling";
    tokenStatusPill.removeAttribute("style");
  } else if (info.status === "completed") {
    tokenStatusPill.className = "status-pill completed";
    tokenStatusPill.removeAttribute("style");
  } else {
    tokenStatusPill.className = "status-pill waiting";
    tokenStatusPill.removeAttribute("style");
  }

  patientsAheadDisplay.textContent = info.patientsAheadDisplay;
  waitTimeDisplay.textContent = info.waitMinutesOnly;
  waitUnitDisplay.textContent = info.waitUnit;

  renderPatientProgressBar(info.progressStep, info.status === "calling");

  if (info.isYourTurn) {
    inlineTurnAlert.className = "inline-turn-alert visible calling";
    turnAlertIcon.textContent = "🎉";
    turnAlertTitle.textContent = "Now Being Called!";
    turnAlertMsg.textContent = `Token #${info.tokenId}: Please proceed immediately to Consultation ${info.room}.`;
  } else if (info.isTurnApproaching) {
    inlineTurnAlert.className = "inline-turn-alert visible";
    turnAlertIcon.textContent = "🔔";
    turnAlertTitle.textContent = "Your turn is approaching!";
    turnAlertMsg.textContent = `You are next in line. Please stay near Consultation ${info.room}.`;
  } else {
    inlineTurnAlert.className = "inline-turn-alert";
  }

  if (approachingTokenDisplay) approachingTokenDisplay.textContent = info.tokenId;
  if (approachingRoomDisplay) approachingRoomDisplay.textContent = `Consultation ${info.room}`;
}

function handleTokenSubmit(event) {
  event.preventDefault();
  clearPatientError();

  if (!currentUser || currentUser.role !== "patient") {
    showPatientError("Please sign in as a patient first.");
    return;
  }

  const normalized = normalizeToken(tokenInput.value);

  if (!normalized) {
    showPatientError("Please enter your token number from your registration slip.");
    return;
  }

  if (!/^\d+$/.test(normalized)) {
    showPatientError("Token numbers must only contain digits (e.g. 025).");
    return;
  }

  if (!VALID_SAMPLE_TOKENS.includes(normalized)) {
    showPatientError(`Token #${normalized} was not found. Today's pilot queue: 021, 022, 023, 024, 025.`);
    return;
  }

  showPatientStatusView(normalized);
}

// ==========================================================================
// 7. Receptionist Desk Controller
// ==========================================================================
function showReceptionAlert(message, type = "success") {
  receptionAlert.textContent = message;
  receptionAlert.className = `alert-box visible ${type === "success" ? "status-pill calling" : "alert-error"}`;
  setTimeout(() => {
    receptionAlert.classList.remove("visible");
  }, 4000);
}

function renderReceptionDashboard() {
  if (!currentUser || currentUser.role !== "receptionist") return;

  const state = window.QueueService.getQueueState();

  rcCurrentToken.textContent = state.current_token || "---";
  rcNextToken.textContent = state.next_token || "None";
  rcTotalWaiting.textContent = String(state.total_waiting).padStart(2, "0");
  rcWaitingBadge.textContent = `${state.total_waiting} waiting`;

  queueTableBody.innerHTML = "";
  const waitingTokens = state.tokens.filter(t => t.status === "waiting");

  if (waitingTokens.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `
      <td colspan="3" style="text-align: center; color: #64748b; padding: 24px;">
        🎉 All registered patients for today have been served.
      </td>
    `;
    queueTableBody.appendChild(emptyRow);
    return;
  }

  waitingTokens.forEach((token) => {
    const isNext = token.token_id === state.next_token;
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>
        <span class="token-cell-number">${token.token_id}</span>
      </td>
      <td>
        <span class="status-pill ${isNext ? "next" : "waiting"}" style="margin-top: 0;">
          <span class="status-dot"></span>
          ${isNext ? "Next in line" : "Waiting"}
        </span>
      </td>
      <td class="col-action">
        <button 
          type="button" 
          class="btn-call-patient" 
          data-token="${token.token_id}"
          title="Call token ${token.token_id} into ${state.doctor_room || "Room 1"}"
        >
          Call Patient →
        </button>
      </td>
    `;
    queueTableBody.appendChild(row);
  });

  const callButtons = queueTableBody.querySelectorAll(".btn-call-patient");
  callButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tokenId = btn.getAttribute("data-token");
      callTokenAndSync(tokenId);
    });
  });
}

function callTokenAndSync(tokenId) {
  if (!currentUser || currentUser.role !== "receptionist") return;

  const result = window.QueueService.callPatient(tokenId);
  if (result.success) {
    showReceptionAlert(`Calling Token ${result.calledToken} in Consultation Room 1.`);
    renderReceptionDashboard();
    updateLiveHeaderTicker();
  } else {
    showReceptionAlert(result.error || "Failed to call patient.", "error");
  }
}

// ==========================================================================
// 8. Authentication Handlers (Separate Patient vs Receptionist Logins)
// ==========================================================================
async function handlePatientLogin(event) {
  event.preventDefault();
  patientAuthErrorAlert.textContent = "";
  patientAuthErrorAlert.classList.remove("visible");

  const identifier = patientLoginEmailInput.value.trim();
  const password = patientLoginPasswordInput.value.trim();

  if (!identifier || !password) {
    patientAuthErrorAlert.textContent = "Please enter both your patient email/token ID and passcode.";
    patientAuthErrorAlert.classList.add("visible");
    return;
  }

  try {
    patientLoginSubmitBtn.innerHTML = "<span>Signing In...</span>";
    patientLoginSubmitBtn.disabled = true;

    clearRouteQueryParams();
    await window.FirebaseBridge.loginPatient(identifier, password);
  } catch (err) {
    patientAuthErrorAlert.textContent = err.message || "Failed to sign in as patient.";
    patientAuthErrorAlert.classList.add("visible");
  } finally {
    patientLoginSubmitBtn.innerHTML = '<span>Sign In to Patient Desk</span><span class="btn-arrow" aria-hidden="true">→</span>';
    patientLoginSubmitBtn.disabled = false;
  }
}

async function handleStaffLogin(event) {
  event.preventDefault();
  authErrorAlert.textContent = "";
  authErrorAlert.classList.remove("visible");

  const email = staffEmailInput.value.trim();
  const password = staffPasswordInput.value.trim();

  if (!email || !password) {
    authErrorAlert.textContent = "Please enter both staff email and password.";
    authErrorAlert.classList.add("visible");
    return;
  }

  try {
    loginSubmitBtn.innerHTML = "<span>Signing In...</span>";
    loginSubmitBtn.disabled = true;

    clearRouteQueryParams();
    const result = await window.FirebaseBridge.loginReceptionist(email, password);
    showReceptionAlert(`Welcome, ${result.user.email}! Queue dashboard ready.`);
  } catch (err) {
    authErrorAlert.textContent = err.message || "Failed to sign in. Please verify credentials.";
    authErrorAlert.classList.add("visible");
  } finally {
    loginSubmitBtn.innerHTML = '<span>Sign In to Receptionist Desk</span><span class="btn-arrow" aria-hidden="true">→</span>';
    loginSubmitBtn.disabled = false;
  }
}

async function handleGlobalLogout() {
  try {
    clearRouteQueryParams();
    patientLoginPasswordInput.value = "";
    staffPasswordInput.value = "";
    turnApproachingModal.classList.remove("visible");
    await window.FirebaseBridge.logout();
  } catch (err) {
    console.error("Sign out error:", err);
  }
}

// ==========================================================================
// 9. Event Wiring & Initialization
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  // 1. Login Form Selector Tabs
  loginRoleTabPatient.addEventListener("click", () => switchLoginFormTab("patient"));
  loginRoleTabReception.addEventListener("click", () => switchLoginFormTab("reception"));

  // 2. Patient Auth Listeners
  patientLoginForm.addEventListener("submit", handlePatientLogin);
  autofillPatientBtn.addEventListener("click", () => {
    patientLoginEmailInput.value = "patient@clinic.com";
    patientLoginPasswordInput.value = "patient123";
    patientAuthErrorAlert.classList.remove("visible");
    patientLoginSubmitBtn.focus();
  });

  // 3. Receptionist Auth Listeners
  staffLoginForm.addEventListener("submit", handleStaffLogin);
  autofillDemoBtn.addEventListener("click", () => {
    staffEmailInput.value = "reception@clinic.com";
    staffPasswordInput.value = "clinic123";
    authErrorAlert.classList.remove("visible");
    loginSubmitBtn.focus();
  });

  // 4. Logout Listeners (Header, Reception Header, Access Denied Screen)
  headerSignOutBtn.addEventListener("click", handleGlobalLogout);
  signOutBtn.addEventListener("click", handleGlobalLogout);
  deniedSignOutBtn.addEventListener("click", handleGlobalLogout);

  // 5. Return to Authorized Desk from Access Denied screen
  returnToAuthorizedDeskBtn.addEventListener("click", () => {
    clearRouteQueryParams();
    window.location.hash = "";
    handleAuthChange(currentUser);
  });

  // 6. Patient Desk Listeners
  tokenForm.addEventListener("submit", handleTokenSubmit);
  demoShortcutBtn.addEventListener("click", () => {
    tokenInput.value = DEFAULT_DEMO_TOKEN;
    clearPatientError();
    showPatientStatusView(DEFAULT_DEMO_TOKEN);
  });

  tokenInput.addEventListener("input", () => {
    if (errorAlert.classList.contains("visible")) {
      clearPatientError();
    }
  });

  backToLookupBtn.addEventListener("click", showPatientLookupView);

  refreshBtn.addEventListener("click", () => {
    refreshBtn.innerHTML = "<span>↻ Checking...</span>";
    setTimeout(() => {
      renderPatientStatus();
      updateLiveHeaderTicker();
      refreshBtn.innerHTML = '<span aria-hidden="true">↻</span> Refresh queue status';
    }, 250);
  });

  viewTurnStatusBtn.addEventListener("click", () => {
    turnApproachingModal.classList.add("visible");
  });

  closeTurnStatusBtn.addEventListener("click", () => {
    turnApproachingModal.classList.remove("visible");
  });

  // 7. Receptionist Desk Controls
  updateQueueBtn.addEventListener("click", () => {
    callTokenAndSync(null);
  });

  resetDemoBtn.addEventListener("click", () => {
    window.QueueService.resetQueueState();
    showReceptionAlert("Queue reset to initial demo state (021 calling, 022–025 waiting).");
    renderReceptionDashboard();
    updateLiveHeaderTicker();
  });

  // 8. Real-Time Synchronization across tabs
  window.addEventListener("clinic_queue_updated", () => {
    updateLiveHeaderTicker();
    if (currentUser && currentUser.role === "receptionist") {
      renderReceptionDashboard();
    }
    if (currentUser && currentUser.role === "patient" && currentActiveToken) {
      renderPatientStatus();
    }
  });

  window.addEventListener("storage", (e) => {
    if (e.key === "clinic_queue_state") {
      updateLiveHeaderTicker();
      if (currentUser && currentUser.role === "receptionist") {
        renderReceptionDashboard();
      }
      if (currentUser && currentUser.role === "patient" && currentActiveToken) {
        renderPatientStatus();
      }
    }
  });

  // Detect direct URL hash tampering (e.g. typing #reception while signed in as patient)
  window.addEventListener("hashchange", () => {
    handleAuthChange(currentUser);
  });

  // 9. Initialize Firebase & Attach Auth Observer
  if (window.FirebaseBridge) {
    window.FirebaseBridge.initializeFirebase().then(() => {
      window.FirebaseBridge.observeAuthState(handleAuthChange);
    });
  }
});
