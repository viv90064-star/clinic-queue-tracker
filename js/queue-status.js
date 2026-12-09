/**
 * Clinic Queue Tracking System - Feature 2 & 4: Patient Queue Status
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Enforces Patient-only authentication, reads patient token from URL/session,
 * queries QueueService, renders live metrics in the user's selected Indian language,
 * displays Turn Approaching alerts, and syncs live updates.
 */

function qsT(key, params) {
  if (typeof window !== "undefined" && window.I18n) {
    return window.I18n.t(key, params);
  }
  return key;
}

// 1. DOM Elements
const patientTopbarSession = document.getElementById("patientTopbarSession");
const patientTopbarEmail = document.getElementById("patientTopbarEmail");
const patientSignOutBtn = document.getElementById("patientSignOutBtn");
const headerServingText = document.getElementById("headerServingText");

const patientAuthGateView = document.getElementById("patientAuthGateView");
const qsPatientLoginForm = document.getElementById("qsPatientLoginForm");
const qsPatientEmail = document.getElementById("qsPatientEmail");
const qsPatientPassword = document.getElementById("qsPatientPassword");
const qsPatientAuthError = document.getElementById("qsPatientAuthError");
const qsAutofillPatientBtn = document.getElementById("qsAutofillPatientBtn");

const patientAccessDeniedView = document.getElementById("patientAccessDeniedView");
const qsDeniedDesc = document.getElementById("qsDeniedDesc");
const qsDeniedSignOutBtn = document.getElementById("qsDeniedSignOutBtn");

const qsDoctorBanner = document.getElementById("qsDoctorBanner");
const qsLiveQueueTimeline = document.getElementById("qsLiveQueueTimeline");
const qsTimelineCount = document.getElementById("qsTimelineCount");
const qsRoomDirectionsBox = document.getElementById("qsRoomDirectionsBox");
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

function renderProgressBar(activeStep, isCalling, status) {
  const terminal = ["completed", "cancelled", "no_show"].includes(status);
  const progressWrapper = progressStatusText.closest(".queue-progress-wrapper");
  if (progressWrapper) {
    progressWrapper.querySelectorAll(".progress-segments-container, .progress-labels-row").forEach(el => {
      el.style.display = terminal ? "none" : "";
    });
  }
  progressSegments.forEach((seg, index) => {
    if (index < activeStep) {
      seg.classList.add("active");
    } else {
      seg.classList.remove("active");
    }
  });

  progressStatusText.removeAttribute("style");
  progressStatusText.removeAttribute("data-i18n");
  if (terminal) {
    progressStatusText.textContent = qsT(`status_${status}`);
    progressStatusText.className = "progress-status-text";
  } else if (isCalling) {
    progressStatusText.textContent = qsT("progress_now");
    progressStatusText.className = "progress-status-text state-now";
  } else if (activeStep >= 4) {
    progressStatusText.textContent = qsT("progress_almost");
    progressStatusText.className = "progress-status-text state-almost";
  } else if (activeStep >= 2) {
    progressStatusText.textContent = qsT("progress_moving");
    progressStatusText.className = "progress-status-text state-moving";
  } else {
    progressStatusText.textContent = qsT("progress_in_line");
    progressStatusText.className = "progress-status-text state-waiting";
  }
}

function showInvalidToken(message) {
  queueStatusView.style.display = "none";
  invalidTokenView.classList.add("visible");
  invalidTokenDesc.textContent = message;
}

function updateQsHeaderServing() {
  if (!headerServingText || !window.QueueService) return;
  const state = window.QueueService.getQueueState();
  headerServingText.textContent = qsT("header_serving_now", { token: state.current_token || "021" });
}

function renderQsDoctorBanner() {
  if (!qsDoctorBanner || !window.QueueService) return;
  const doc = window.QueueService.getDoctorInfo("dept_general");
  const esc = window.ClinicUI ? window.ClinicUI.escapeHtml : (s => String(s || ""));
  const availHtml = window.ClinicUI
    ? window.ClinicUI.renderDoctorAvailabilityHtml(doc.availability)
    : `<span>${esc(doc.availability)}</span>`;
  const roomDisplay = doc.room === "Room 1" ? qsT("room_name") : doc.room;

  qsDoctorBanner.innerHTML = `
    <div class="doctor-banner-left">
      <span class="doctor-avatar-badge" aria-hidden="true">🩺</span>
      <div>
        <div class="doctor-name-title">${esc(doc.name)}</div>
        <div class="doctor-meta-sub">${esc(doc.credentials)} • ${qsT("consultation_room_label", { room: esc(roomDisplay) })} • ${esc(doc.shiftHours)}</div>
      </div>
    </div>
    <div>${availHtml}</div>
  `;
}

function renderQueueStatus() {
  updateQsHeaderServing();
  if (!currentPatientUser || currentPatientUser.role !== "patient") {
    return;
  }

  renderQsDoctorBanner();
  currentTokenId = getActiveTokenId();

  if (!currentTokenId) {
    showInvalidToken(qsT("invalid_token_no_param"));
    return;
  }

  const info = window.QueueService.getTokenQueueInfo(currentTokenId);

  if (!info) {
    showInvalidToken(qsT("invalid_token_missing", { token: currentTokenId }));
    return;
  }

  queueStatusView.style.display = "block";
  invalidTokenView.classList.remove("visible");

  tokenNumberDisplay.textContent = info.tokenId;
  if (window.ClinicUI) {
    window.ClinicUI.applyStatusBadgeElement(tokenStatusPill, info.status, info.statusLabel);
  } else {
    tokenStatusText.textContent = info.statusLabel;
  }

  patientsAheadDisplay.textContent = info.patientsAheadDisplay;
  waitTimeDisplay.textContent = info.waitMinutesOnly;
  waitUnitDisplay.textContent = info.waitUnit;

  renderProgressBar(info.progressStep, info.isYourTurn, info.status);

  const tokenHtml = `<strong id="approachingTokenDisplay" class="approaching-token-strong">${info.tokenId}</strong>`;
  const viewTurnSpan = viewTurnStatusBtn.querySelector("span:first-child");

  const terminal = ["completed", "cancelled", "no_show"].includes(info.status);
  const modalRoom = approachingRoomDisplay && approachingRoomDisplay.closest(".room-highlight-box");
  const modalIcon = turnApproachingView.querySelector(".approaching-icon");
  const modalBadge = turnApproachingView.querySelector(".section-badge");
  if (modalBadge) {
    modalBadge.removeAttribute("data-i18n");
    modalBadge.textContent = qsT("turn_modal_heading");
  }
  if (modalRoom) modalRoom.style.display = terminal ? "none" : "";
  if (qsRoomDirectionsBox) qsRoomDirectionsBox.style.display = terminal ? "none" : "";
  if (modalIcon) modalIcon.textContent = terminal ? (info.status === "completed" ? "✓" : "ℹ") : (info.isYourTurn ? "🎉" : "🔔");
  if (approachingViewTitle) approachingViewTitle.removeAttribute("data-i18n");
  if (viewTurnSpan) viewTurnSpan.removeAttribute("data-i18n");
  if (terminal) {
    inlineTurnAlert.className = "inline-turn-alert";
    turnAlertTitle.textContent = info.statusLabel;
    turnAlertMsg.textContent = info.note || info.statusLabel;
    if (approachingViewTitle) approachingViewTitle.textContent = info.statusLabel;
    if (approachingViewDesc) approachingViewDesc.textContent = `#${info.tokenId} — ${info.note || info.statusLabel}`;
    if (viewTurnSpan) viewTurnSpan.textContent = qsT("btn_view_turn");
  } else if (info.isYourTurn) {
    inlineTurnAlert.className = "inline-turn-alert visible calling";
    turnAlertIcon.textContent = "🎉";
    turnAlertTitle.textContent = qsT("alert_now_title");
    turnAlertMsg.textContent = qsT("alert_now_msg", { token: info.tokenId, room: info.room });

    approachingViewTitle.textContent = qsT("modal_now_title");
    approachingViewDesc.innerHTML = qsT("modal_now_desc_html", { tokenHtml });
    if (viewTurnSpan) viewTurnSpan.textContent = qsT("btn_proceed_room");
  } else if (info.isTurnApproaching) {
    inlineTurnAlert.className = "inline-turn-alert visible";
    turnAlertIcon.textContent = "🔔";
    turnAlertTitle.textContent = qsT("alert_approaching_title");
    turnAlertMsg.textContent = qsT("alert_approaching_msg", { room: info.room });

    approachingViewTitle.textContent = qsT("alert_approaching_title");
    approachingViewDesc.innerHTML = qsT("approaching_desc_html", { tokenHtml });
    if (viewTurnSpan) viewTurnSpan.textContent = qsT("btn_view_turn");
  } else {
    inlineTurnAlert.className = "inline-turn-alert";
    approachingViewTitle.textContent = qsT("modal_waiting_title");
    approachingViewDesc.innerHTML = qsT("modal_waiting_desc_html", { tokenHtml, ahead: info.patientsAheadDisplay });
    if (viewTurnSpan) viewTurnSpan.textContent = qsT("btn_view_turn");
  }

  if (approachingRoomDisplay) approachingRoomDisplay.textContent = terminal ? "" : qsT("consultation_room_label", { room: info.room });

  if (qsLiveQueueTimeline && window.QueueService) {
    const qState = window.QueueService.getQueueState();
    const esc = window.ClinicUI ? window.ClinicUI.escapeHtml : (s => String(s || ""));
    const activeRows = (qState.tokens || []).filter(t => t.status === "in_consultation" || t.status === "calling" || t.status === "waiting").slice(0, 8);
    if (qsTimelineCount) {
      qsTimelineCount.textContent = String(activeRows.length);
    }
    const timelineHtml = activeRows.map((tok) => {
      const isSelf = tok.token_id === info.tokenId;
      const badgeHtml = window.ClinicUI
        ? window.ClinicUI.renderStatusBadgeHtml(tok.status)
        : `<span class="status-pill ${tok.status}">${esc(tok.status)}</span>`;
      const deptLabel = tok.departmentKey ? qsT(tok.departmentKey) : qsT("dept_general");
      return `
        <div class="timeline-row ${isSelf ? "is-you" : ""}" data-motion-key="${esc(tok.token_id)}" data-motion-status="${esc(tok.status)}">
          <div class="timeline-row-left">
            <span class="timeline-token-id">#${esc(tok.token_id)}</span>
            <div>
              <div class="timeline-row-title">${isSelf ? `${esc(tok.visitorName || "Patient")} (${qsT("progress_step_turn")})` : esc(tok.visitorName || `Token #${tok.token_id}`)}</div>
              <div class="timeline-row-sub">${esc(deptLabel)}</div>
            </div>
          </div>
          ${badgeHtml}
        </div>
      `;
    }).join("");
  if(window.ClinicMotion)window.ClinicMotion.renderRows(qsLiveQueueTimeline,timelineHtml);else qsLiveQueueTimeline.innerHTML=timelineHtml;
  }

  if (qsRoomDirectionsBox && window.QueueService) {
    const doc = window.QueueService.getDoctorInfo("dept_general");
    const esc = window.ClinicUI ? window.ClinicUI.escapeHtml : (s => String(s || ""));
    const roomStr = info.room === "Room 1" ? qsT("room_name") : info.room;
    qsRoomDirectionsBox.innerHTML = `
      <div class="directions-box-title">🩺 ${esc(doc.name)}</div>
      <div class="directions-box-desc" style="margin-bottom: 6px;">${esc(doc.credentials)}</div>
      <div class="directions-box-desc"><strong>${esc(qsT("consultation_room_label", { room: roomStr }))}</strong> • ${esc(doc.shiftHours)}</div>
    `;
  }
}

function handlePatientPageAuth(user) {
  currentPatientUser = user;
  updateQsHeaderServing();
  patientAuthGateView.style.display = "none";
  patientAccessDeniedView.style.display = "none";
  queueStatusView.style.display = "none";
  invalidTokenView.classList.remove("visible");
  turnApproachingView.classList.remove("visible");

  if (!user) {
    patientTopbarSession.style.display = "none";
    patientAuthGateView.style.display = "block";
    return;
  }

  patientTopbarSession.style.display = "flex";

  if (user.role !== "patient") {
    patientTopbarEmail.className = "session-role-badge staff-role";
    patientTopbarEmail.textContent = qsT("staff_badge_prefix", { email: user.email });
    qsDeniedDesc.textContent = qsT("denied_desc_patient", { email: user.email });
    patientAccessDeniedView.style.display = "block";
    return;
  }

  patientTopbarEmail.className = "session-role-badge patient-role";
  patientTopbarEmail.textContent = qsT("patient_badge_prefix", { email: user.email });
  renderQueueStatus();
}

// Event Listeners
if (qsPatientLoginForm) {
  qsPatientLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    qsPatientAuthError.textContent = "";
    qsPatientAuthError.classList.remove("visible");

    const id = qsPatientEmail.value.trim();
    const pwd = qsPatientPassword.value.trim();

    if (!id || !pwd) {
      qsPatientAuthError.textContent = qsT("err_enter_patient_creds");
      qsPatientAuthError.classList.add("visible");
      return;
    }

    try {
      await window.FirebaseBridge.loginPatient(id, pwd);
    } catch (err) {
      qsPatientAuthError.textContent = err.i18nKey ? qsT(err.i18nKey) : (err.message || qsT("err_invalid_patient"));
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

viewTurnStatusBtn.addEventListener("click", () => {
  turnApproachingView.classList.add("visible");
});

closeTurnStatusBtn.addEventListener("click", () => {
  turnApproachingView.classList.remove("visible");
});

refreshBtn.addEventListener("click", () => {
  if(refreshBtn.getAttribute("aria-busy")==="true")return;
    refreshBtn.setAttribute("aria-busy","true");
    refreshBtn.innerHTML = `<span class="clinic-refresh-icon" aria-hidden="true">↻</span> <span>${qsT("btn_checking")}</span>`;
    setTimeout(() => {
      try {
        renderQueueStatus();
      } finally {
        refreshBtn.innerHTML = `<span class="clinic-refresh-icon" aria-hidden="true">↻</span> <span data-i18n="btn_refresh_queue">${qsT("btn_refresh_queue")}</span>`;
        refreshBtn.removeAttribute("aria-busy");
      }
    }, 250);
});

window.addEventListener("storage", (event) => {
  if (event.key === "clinic_queue_state") {
    renderQueueStatus();
  }
});

window.addEventListener("clinic_queue_updated", () => {
  renderQueueStatus();
});

document.addEventListener("DOMContentLoaded", async () => {
  if (window.I18n) {
    window.I18n.initLanguageControls();
    window.I18n.onLanguageChange(() => {
      handlePatientPageAuth(currentPatientUser);
    });
  }

  if (window.FirebaseBridge) {
    await window.FirebaseBridge.initializeFirebase();
    window.FirebaseBridge.observeAuthState(handlePatientPageAuth);
  }
});
