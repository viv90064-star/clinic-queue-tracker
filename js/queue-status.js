/**
 * Clinic Queue Tracking System - Feature 2 & 4: Patient Queue Status
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Enforces Patient-only authentication, reads patient token from URL/session,
 * queries QueueService, renders live metrics, displays inline and full Turn
 * Approaching messages, and synchronizes automatically on queue updates.
 */

// 1. DOM Elements
const patientTopbarSession = document.getElementById("patientTopbarSession");
const patientTopbarEmail = document.getElementById("patientTopbarEmail");
const patientSignOutBtn = document.getElementById("patientSignOutBtn");

const patientAuthGateView = document.getElementById("patientAuthGateView");
const qsPatientLoginForm = document.getElementById("qsPatientLoginForm");
const qsPatientEmail = document.getElementById("qsPatientEmail");
const qsPatientPassword = document.getElementById("qsPatientPassword");
const qsPatientAuthError = document.getElementById("qsPatientAuthError");
const qsAutofillPatientBtn = document.getElementById("qsAutofillPatientBtn");

const patientAccessDeniedView = document.getElementById("patientAccessDeniedView");
const qsDeniedDesc = document.getElementById("qsDeniedDesc");
const qsDeniedSignOutBtn = document.getElementById("qsDeniedSignOutBtn");

const queueStatusView = document.getElementById("queueStatusView");
const invalidTokenView = document.getElementById("invalidTokenView");
const invalidTokenDesc = document.getElementById("invalidTokenDesc");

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
const turnApproachingView = document.getElementById("turnApproachingView");
const closeTurnStatusBtn = document.getElementById("closeTurnStatusBtn");
const approachingViewTitle = document.getElementById("approachingViewTitle");
const approachingViewDesc = document.getElementById("approachingViewDesc");
const approachingTokenDisplay = document.getElementById("approachingTokenDisplay");
const approachingRoomDisplay = document.getElementById("approachingRoomDisplay");
const refreshBtn = document.getElementById("refreshBtn");

let currentPatientUser = null;
let currentTokenId = null;

/**
 * Extracts the active token number from URL params, sessionStorage, or account default.
 * @returns {string|null}
 */
function getActiveTokenId() {
  const params = new URLSearchParams(window.location.search);
  const tokenFromUrl = params.get("token");
  if (tokenFromUrl) {
    return tokenFromUrl.trim();
  }
  const tokenFromStorage = sessionStorage.getItem("clinic_current_token");
  if (tokenFromStorage) {
    return tokenFromStorage.trim();
  }
  if (currentPatientUser && currentPatientUser.defaultToken) {
    return currentPatientUser.defaultToken;
  }
  return null;
}

/**
 * Renders the 5-segment visual progress bar.
 * @param {number} activeStep - 1 through 5
 * @param {boolean} isCalling - Whether currently calling
 */
function renderProgressBar(activeStep, isCalling) {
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

/**
 * Displays the invalid token error view.
 * @param {string} message 
 */
function showInvalidToken(message) {
  queueStatusView.style.display = "none";
  invalidTokenView.classList.add("visible");
  invalidTokenDesc.textContent = message;
}

/**
 * Main render function: Computes and displays queue status (Patient role verified).
 */
function renderQueueStatus() {
  if (!currentPatientUser || currentPatientUser.role !== "patient") {
    return;
  }

  currentTokenId = getActiveTokenId();

  if (!currentTokenId) {
    showInvalidToken("No token number provided. Please enter your token from your clinic registration slip.");
    return;
  }

  const info = window.QueueService.getTokenQueueInfo(currentTokenId);

  if (!info) {
    showInvalidToken(`Token #${currentTokenId} could not be found in today's active clinic queue. Please check your paper slip or ask at the reception desk.`);
    return;
  }

  // Token is valid: Show status view
  queueStatusView.style.display = "block";
  invalidTokenView.classList.remove("visible");

  // 1. Hero Token Card
  tokenNumberDisplay.textContent = info.tokenId;
  tokenStatusText.textContent = info.statusLabel;

  if (info.status === "calling") {
    tokenStatusPill.className = "status-pill calling";
  } else if (info.status === "completed") {
    tokenStatusPill.className = "status-pill completed";
  } else {
    tokenStatusPill.className = "status-pill waiting";
  }

  // 2. Metrics (Patients Ahead & Estimated Waiting Time)
  patientsAheadDisplay.textContent = info.patientsAheadDisplay;
  waitTimeDisplay.textContent = info.waitMinutesOnly;
  waitUnitDisplay.textContent = info.waitUnit;

  // 3. 5-Segment Progress Bar
  renderProgressBar(info.progressStep, info.status === "calling");

  // 4. Simple Turn Approaching Message (Inline Alert)
  if (info.isYourTurn) {
    inlineTurnAlert.className = "inline-turn-alert visible calling";
    turnAlertIcon.textContent = "🎉";
    turnAlertTitle.textContent = "It's Your Turn Now!";
    turnAlertMsg.textContent = `Token #${info.tokenId}: Please proceed into Consultation ${info.room} immediately.`;

    approachingViewTitle.textContent = "It's Your Turn!";
    approachingViewDesc.innerHTML = `Token <strong>${info.tokenId}</strong> is being called right now.`;
    viewTurnStatusBtn.querySelector("span:first-child").textContent = "Proceed to Room Now";
  } else if (info.isTurnApproaching) {
    inlineTurnAlert.className = "inline-turn-alert visible";
    turnAlertIcon.textContent = "🔔";
    turnAlertTitle.textContent = "Your turn is approaching!";
    turnAlertMsg.textContent = `You are next in line. Please stay near Consultation ${info.room}.`;

    approachingViewTitle.textContent = "Your Turn is Approaching!";
    approachingViewDesc.innerHTML = `Token <strong>${info.tokenId}</strong> is next in line. Please stay near the consultation room.`;
    viewTurnStatusBtn.querySelector("span:first-child").textContent = "View Turn Status";
  } else {
    inlineTurnAlert.className = "inline-turn-alert";
    approachingViewTitle.textContent = "Your Turn Status";
    approachingViewDesc.innerHTML = `Token <strong>${info.tokenId}</strong> is currently waiting. ${info.patientsAheadDisplay} patients are ahead of you.`;
    viewTurnStatusBtn.querySelector("span:first-child").textContent = "View Turn Status";
  }

  // Full Screen 4 details
  approachingTokenDisplay.textContent = info.tokenId;
  approachingRoomDisplay.textContent = `Consultation ${info.room}`;
}

/**
 * Enforces Patient-Only access control on queue-status.html.
 * @param {object|null} user
 */
function handlePatientPageAuth(user) {
  currentPatientUser = user;
  patientAuthGateView.style.display = "none";
  patientAccessDeniedView.style.display = "none";
  queueStatusView.style.display = "none";
  invalidTokenView.classList.remove("visible");
  turnApproachingView.classList.remove("visible");

  if (!user) {
    // Unauthenticated: Require Patient Sign In
    patientTopbarSession.style.display = "none";
    patientAuthGateView.style.display = "block";
    return;
  }

  patientTopbarSession.style.display = "flex";

  if (user.role !== "patient") {
    // Receptionist tried to open Patient Desk URL -> Block!
    patientTopbarEmail.className = "session-role-badge staff-role";
    patientTopbarEmail.textContent = `👩‍💼 Staff: ${user.email}`;
    qsDeniedDesc.textContent = `You are currently signed in as Clinic Reception Staff (${user.email}). The Patient Queue Desk is strictly reserved for Patient accounts. Log out first to sign in as a patient.`;
    patientAccessDeniedView.style.display = "block";
    return;
  }

  // Authorized Patient -> Show Queue Status
  patientTopbarEmail.className = "session-role-badge patient-role";
  patientTopbarEmail.textContent = `👤 Patient: ${user.email}`;
  renderQueueStatus();
}

// 2. Event Listeners
if (qsPatientLoginForm) {
  qsPatientLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    qsPatientAuthError.textContent = "";
    qsPatientAuthError.classList.remove("visible");

    const id = qsPatientEmail.value.trim();
    const pwd = qsPatientPassword.value.trim();

    if (!id || !pwd) {
      qsPatientAuthError.textContent = "Please enter both patient email/token ID and passcode.";
      qsPatientAuthError.classList.add("visible");
      return;
    }

    try {
      await window.FirebaseBridge.loginPatient(id, pwd);
    } catch (err) {
      qsPatientAuthError.textContent = err.message || "Patient sign in failed.";
      qsPatientAuthError.classList.add("visible");
    }
  });
}

if (qsAutofillPatientBtn) {
  qsAutofillPatientBtn.addEventListener("click", () => {
    qsPatientEmail.value = "patient@clinic.com";
    qsPatientPassword.value = "patient123";
    qsPatientAuthError.classList.remove("visible");
  });
}

if (patientSignOutBtn) {
  patientSignOutBtn.addEventListener("click", async () => {
    await window.FirebaseBridge.logout();
  });
}

if (qsDeniedSignOutBtn) {
  qsDeniedSignOutBtn.addEventListener("click", async () => {
    await window.FirebaseBridge.logout();
  });
}

// Open Turn Approaching screen (Screen 4)
viewTurnStatusBtn.addEventListener("click", () => {
  turnApproachingView.classList.add("visible");
});

// Close Turn Approaching screen
closeTurnStatusBtn.addEventListener("click", () => {
  turnApproachingView.classList.remove("visible");
});

// Manual refresh button
refreshBtn.addEventListener("click", () => {
  refreshBtn.innerHTML = "<span>↻ Checking...</span>";
  setTimeout(() => {
    renderQueueStatus();
    refreshBtn.innerHTML = '<span aria-hidden="true">↻</span> Refresh queue status';
  }, 250);
});

// Real-time synchronization
window.addEventListener("storage", (event) => {
  if (event.key === "clinic_queue_state") {
    renderQueueStatus();
  }
});

window.addEventListener("clinic_queue_updated", () => {
  renderQueueStatus();
});

// Initial load
document.addEventListener("DOMContentLoaded", async () => {
  if (window.FirebaseBridge) {
    await window.FirebaseBridge.initializeFirebase();
    window.FirebaseBridge.observeAuthState(handlePatientPageAuth);
  }
});
