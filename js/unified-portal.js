/**
 * Clinic Queue Tracking System - Role-Based Unified Portal Controller
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Enforces strict role-based authentication and separation between:
 *  - Patient Login -> Patient Desk ONLY (Token Lookup, Queue Status, Turn Approaching)
 *  - Receptionist Login -> Receptionist Desk ONLY (Metrics, Patient Table, Call Controls)
 * Supports 11 Indian regional languages via window.I18n with instant full-site switching.
 */

// 1. Constants
const VALID_SAMPLE_TOKENS = ["021", "022", "023", "024", "025"];
const DEFAULT_DEMO_TOKEN = "025";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Translation shortcut with safe fallback
function t(key, params) {
  if (typeof window !== "undefined" && window.I18n) {
    return window.I18n.t(key, params);
  }
  return key;
}

// 2. DOM Elements
const unifiedWrapper = document.getElementById("unifiedWrapper");
const headerLiveTicker = document.getElementById("headerLiveTicker");
const headerServingText = document.getElementById("headerServingText");
const sidebarNavContainer = document.getElementById("sidebarNavContainer");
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
const patientDoctorBanner = document.getElementById("patientDoctorBanner");
const patientNavTrackBtn = document.getElementById("patientNavTrackBtn");
const patientNavBookBtn = document.getElementById("patientNavBookBtn");
const quickBookLinkBtn = document.getElementById("quickBookLinkBtn");
const pilotTokensBox = document.getElementById("pilotTokensBox");

const patientLookupSubView = document.getElementById("patientLookupSubView");
const patientStatusSubView = document.getElementById("patientStatusSubView");
const patientBookSubView = document.getElementById("patientBookSubView");

const bookAppointmentForm = document.getElementById("bookAppointmentForm");
const bookVisitorName = document.getElementById("bookVisitorName");
const bookDepartment = document.getElementById("bookDepartment");
const bookDate = document.getElementById("bookDate");
const bookTimeSlot = document.getElementById("bookTimeSlot");
const bookVisitNote = document.getElementById("bookVisitNote");
const bookErrorAlert = document.getElementById("bookErrorAlert");
const bookingSuccessCard = document.getElementById("bookingSuccessCard");
const bookingSuccessMeta = document.getElementById("bookingSuccessMeta");
const trackNewBookedTokenBtn = document.getElementById("trackNewBookedTokenBtn");
const trackNewBookedTokenLabel = document.getElementById("trackNewBookedTokenLabel");
const myAppointmentsCountBadge = document.getElementById("myAppointmentsCountBadge");
const myAppointmentsList = document.getElementById("myAppointmentsList");
const historyAppointmentsCountBadge = document.getElementById("historyAppointmentsCountBadge");
const historyAppointmentsList = document.getElementById("historyAppointmentsList");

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
const approachingViewTitle = document.getElementById("approachingViewTitle");
const approachingViewDesc = document.getElementById("approachingViewDesc");
const approachingTokenDisplay = document.getElementById("approachingTokenDisplay");
const approachingRoomDisplay = document.getElementById("approachingRoomDisplay");

// Receptionist Desk Elements
const staffUserEmail = document.getElementById("staffUserEmail");
const signOutBtn = document.getElementById("signOutBtn");
const recDoctorName = document.getElementById("recDoctorName");
const recDoctorRoomMeta = document.getElementById("recDoctorRoomMeta");
const doctorAvailabilitySelect = document.getElementById("doctorAvailabilitySelect");
const completeCurrentBtn = document.getElementById("completeCurrentBtn");
const rcCurrentToken = document.getElementById("rcCurrentToken");
const rcNextToken = document.getElementById("rcNextToken");
const rcTotalWaiting = document.getElementById("rcTotalWaiting");
const rcTodayRegistered = document.getElementById("rcTodayRegistered");
const rcCompletedCount = document.getElementById("rcCompletedCount");
const rcCancelledCount = document.getElementById("rcCancelledCount");
const rcAvgWait = document.getElementById("rcAvgWait");
const rcWaitingBadge = document.getElementById("rcWaitingBadge");
const queueSearchInput = document.getElementById("queueSearchInput");
const queueStatusFilters = document.getElementById("queueStatusFilters");
const queueTableBody = document.getElementById("queueTableBody");
const receptionAlert = document.getElementById("receptionAlert");
const updateQueueBtn = document.getElementById("updateQueueBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");

// Cancellation Confirmation Modal Elements
const cancelConfirmModal = document.getElementById("cancelConfirmModal");
const cancelModalDetails = document.getElementById("cancelModalDetails");
const cancelModalErrorAlert = document.getElementById("cancelModalErrorAlert");
const cancelReasonSelect = document.getElementById("cancelReasonSelect");
const cancelCustomReasonInput = document.getElementById("cancelCustomReasonInput");
const keepAppointmentBtn = document.getElementById("keepAppointmentBtn");
const confirmCancelSubmitBtn = document.getElementById("confirmCancelSubmitBtn");

// Access Denied Elements
const accessDeniedTitle = document.getElementById("accessDeniedTitle");
const accessDeniedDesc = document.getElementById("accessDeniedDesc");
const returnToAuthorizedDeskBtn = document.getElementById("returnToAuthorizedDeskBtn");
const deniedSignOutBtn = document.getElementById("deniedSignOutBtn");

// 3. Application State
let currentUser = null;
let currentActiveToken = null;
let activeLoginFormTab = "patient"; // "patient" | "reception"
let activePatientDeskTab = "track"; // "track" | "book"
let lastBookedAppointment = null;
let currentDeniedTargetRole = null;
let activeAdminStatusFilter = "all";
let activeAdminSearchQuery = "";
let pendingCancelContext = null;
let isSubmittingBooking = false;
let isSubmittingCancel = false;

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
  renderRoleFilteredSidebar(currentUser);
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
  const state = window.QueueService ? window.QueueService.getQueueState() : { current_token: "021", total_waiting: 4 };
  const current = state.current_token || "021";
  const waiting = state.total_waiting;

  if (headerServingText) {
    headerServingText.textContent = t("header_serving_now", { token: current });
  }

  if (!headerLiveTicker) return;

  if (!currentUser) {
    headerLiveTicker.innerHTML = `<span class="portal-pulse-dot" aria-hidden="true"></span> ${t("system_online")}`;
    return;
  }

  if (currentUser.role === "patient") {
    headerLiveTicker.innerHTML = `<span class="portal-pulse-dot" aria-hidden="true"></span> ${t("patient_view_ticker", { token: current })}`;
  } else {
    headerLiveTicker.innerHTML = `<span class="portal-pulse-dot" aria-hidden="true"></span> ${t("staff_view_ticker", { token: current, waiting })}`;
  }
}

function renderRoleFilteredSidebar(user) {
  if (!sidebarNavContainer) return;

  let workspaceHtml = "";
  if (!user) {
    workspaceHtml = `
      <div class="sidebar-section-label">${t("nav_section_workspace")}</div>
      <div class="sidebar-nav-list">
        <button type="button" class="sidebar-nav-item ${activeLoginFormTab === "patient" ? "active" : ""}" data-sidebar-action="auth-patient">
          <span aria-hidden="true">👤</span> <span>${t("nav_guest_patient")}</span>
        </button>
        <button type="button" class="sidebar-nav-item ${activeLoginFormTab === "reception" ? "active" : ""}" data-sidebar-action="auth-reception">
          <span aria-hidden="true">👩‍💼</span> <span>${t("nav_guest_staff")}</span>
        </button>
      </div>
    `;
  } else if (user.role === "patient") {
    const tokenParam = encodeURIComponent(currentActiveToken || DEFAULT_DEMO_TOKEN);
    workspaceHtml = `
      <div class="sidebar-section-label">${t("nav_section_workspace")}</div>
      <div class="sidebar-nav-list">
        <button type="button" class="sidebar-nav-item ${activePatientDeskTab === "track" ? "active" : ""}" data-sidebar-action="patient-track">
          <span aria-hidden="true">🎫</span> <span>${t("nav_patient_lookup")}</span>
        </button>
        <button type="button" class="sidebar-nav-item ${activePatientDeskTab === "book" ? "active" : ""}" data-sidebar-action="patient-book">
          <span aria-hidden="true">📅</span> <span>${t("nav_patient_book")}</span>
        </button>
        <a href="queue-status.html?token=${tokenParam}" class="sidebar-nav-item">
          <span aria-hidden="true">📱</span> <span>${t("nav_patient_status_page")}</span>
        </a>
      </div>
    `;
  } else if (user.role === "receptionist") {
    workspaceHtml = `
      <div class="sidebar-section-label">${t("nav_section_workspace")}</div>
      <div class="sidebar-nav-list">
        <button type="button" class="sidebar-nav-item active" data-sidebar-action="rec-overview">
          <span aria-hidden="true">🖥️</span> <span>${t("nav_reception_dashboard")}</span>
        </button>
        <a href="#receptionQueueTableSection" class="sidebar-nav-item">
          <span aria-hidden="true">📋</span> <span>${t("nav_reception_table")}</span>
        </a>
        <a href="reception.html" class="sidebar-nav-item">
          <span>${t("footer_standalone_reception")}</span>
        </a>
      </div>
    `;
  }

  sidebarNavContainer.innerHTML = `
    <div style="margin-bottom: 18px;">
      ${workspaceHtml}
    </div>
    <div>
      <div class="sidebar-section-label">${t("nav_section_links")}</div>
      <div class="sidebar-nav-list">
        <a href="Clinic_Queue_Final_MVP_Report.html" target="_blank" class="sidebar-nav-item">
          <span>${t("footer_report")}</span>
        </a>
        <a href="https://github.com/viv90064-star/clinic-queue-tracker" target="_blank" rel="noopener noreferrer" class="sidebar-nav-item">
          <span>${t("footer_github")}</span>
        </a>
      </div>
    </div>
  `;
}

function updateTopbarRoleLabels(user) {
  if (!user) return;
  if (user.role === "patient") {
    topbarRoleBadge.className = "session-role-badge patient-role";
    topbarRoleBadge.textContent = t("patient_badge_prefix", { email: user.email });
    if (patientDeskAccountTag) {
      patientDeskAccountTag.textContent = t("patient_signed_in_tag", { email: user.email });
    }
  } else if (user.role === "receptionist") {
    topbarRoleBadge.className = "session-role-badge staff-role";
    topbarRoleBadge.textContent = t("staff_badge_prefix", { email: user.email });
  }
}

function renderRoleFilteredFooter(user) {
  if (!footerLinksContainer) return;

  const baseLinks = `
    <a href="Clinic_Queue_Final_MVP_Report.html" target="_blank">${t("footer_report")}</a>
    <a href="https://github.com/viv90064-star/clinic-queue-tracker" target="_blank" rel="noopener noreferrer">${t("footer_github")}</a>
  `;

  if (!user) {
    footerLinksContainer.innerHTML = `
      <span class="footer-signin-note">${t("footer_signin_prompt")}</span>
      ${baseLinks}
    `;
  } else if (user.role === "patient") {
    footerLinksContainer.innerHTML = `
      <a href="queue-status.html?token=${encodeURIComponent(currentActiveToken || DEFAULT_DEMO_TOKEN)}">${t("footer_standalone_patient")}</a>
      ${baseLinks}
    `;
  } else if (user.role === "receptionist") {
    footerLinksContainer.innerHTML = `
      <a href="reception.html">${t("footer_standalone_reception")}</a>
      ${baseLinks}
    `;
  }
}

function showAccessDenied(user, attemptedRole) {
  currentDeniedTargetRole = attemptedRole;
  hideAllSections();
  unifiedWrapper.classList.remove("reception-expanded");
  accessDeniedSection.classList.add("active-view");

  if (attemptedRole === "reception") {
    accessDeniedTitle.textContent = t("denied_title_reception");
    accessDeniedDesc.textContent = t("denied_desc_reception", { email: user.email });
    returnToAuthorizedDeskBtn.textContent = t("denied_btn_return_patient");
  } else {
    accessDeniedTitle.textContent = t("denied_title_patient");
    accessDeniedDesc.textContent = t("denied_desc_patient", { email: user.email });
    returnToAuthorizedDeskBtn.textContent = t("denied_btn_return_reception");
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
  currentDeniedTargetRole = null;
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

    if (requestedTab === "reception" || hash === "#reception") {
      switchLoginFormTab("reception");
    } else {
      switchLoginFormTab("patient");
    }

    currentActiveToken = null;
    updateLiveHeaderTicker();
    renderRoleFilteredSidebar(null);
    renderRoleFilteredFooter(null);
    return;
  }

  // LOGGED IN: Show topbar session badge & Log Out button
  topbarGuestLabel.style.display = "none";
  topbarSessionBar.style.display = "flex";
  updateTopbarRoleLabels(user);

  if (user.role === "patient") {
    if (requestedTab === "reception" || hash === "#reception") {
      showAccessDenied(user, "reception");
      updateLiveHeaderTicker();
      renderRoleFilteredFooter(user);
      return;
    }

    unifiedWrapper.classList.remove("reception-expanded");
    patientViewSection.classList.add("active-view");

    const savedToken = sessionStorage.getItem("clinic_current_token");
    const targetToken = requestedToken
      ? normalizeToken(requestedToken)
      : (user.defaultToken || (savedToken && window.QueueService.isValidTokenInQueue(savedToken) ? savedToken : null));

    if (bookDate) {
      const todayISO = window.QueueService.getTodayDateISO();
      bookDate.min = todayISO;
      if (!bookDate.value) bookDate.value = todayISO;
    }

    renderDoctorBanner();
    renderPilotTokensBanner();
    renderMyAppointments();

    if (targetToken && window.QueueService.isValidTokenInQueue(targetToken)) {
      showPatientStatusView(targetToken);
    } else if (activePatientDeskTab === "book") {
      switchPatientDeskMode("book");
    } else {
      showPatientLookupView();
    }
  } else if (user.role === "receptionist") {
    if (requestedTab === "patient" || hash === "#patient" || requestedToken) {
      showAccessDenied(user, "patient");
      updateLiveHeaderTicker();
      renderRoleFilteredFooter(user);
      return;
    }

    unifiedWrapper.classList.add("reception-expanded");
    receptionViewSection.classList.add("active-view");
    staffUserEmail.textContent = user.email;
    renderReceptionDashboard();
  }

  updateLiveHeaderTicker();
  renderRoleFilteredSidebar(user);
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

function switchPatientDeskMode(mode) {
  activePatientDeskTab = mode;
  patientLookupSubView.classList.remove("active-subview");
  patientStatusSubView.classList.remove("active-subview");
  patientBookSubView.classList.remove("active-subview");

  if (mode === "book") {
    patientNavBookBtn.classList.add("active");
    patientNavBookBtn.setAttribute("aria-selected", "true");
    patientNavTrackBtn.classList.remove("active");
    patientNavTrackBtn.setAttribute("aria-selected", "false");
    patientBookSubView.classList.add("active-subview");
    if (bookDate && !bookDate.value) {
      const todayISO = window.QueueService.getTodayDateISO();
      bookDate.min = todayISO;
      bookDate.value = todayISO;
    }
    renderMyAppointments();
  } else {
    patientNavTrackBtn.classList.add("active");
    patientNavTrackBtn.setAttribute("aria-selected", "true");
    patientNavBookBtn.classList.remove("active");
    patientNavBookBtn.setAttribute("aria-selected", "false");
    if (currentActiveToken && window.QueueService.isValidTokenInQueue(currentActiveToken)) {
      patientStatusSubView.classList.add("active-subview");
      renderPatientStatus();
    } else {
      patientLookupSubView.classList.add("active-subview");
    }
  }
  renderRoleFilteredSidebar(currentUser);
}

function renderDoctorBanner() {
  if (!patientDoctorBanner || !window.QueueService) return;
  const deptKey = (bookDepartment && activePatientDeskTab === "book") ? bookDepartment.value : "dept_general";
  const doc = window.QueueService.getDoctorInfo(deptKey);
  const availHtml = window.ClinicUI
    ? window.ClinicUI.renderDoctorAvailabilityHtml(doc.availability)
    : `<span>${escapeHtml(doc.availability)}</span>`;
  const roomDisplay = doc.room === "Room 1" ? t("room_name") : doc.room;

  patientDoctorBanner.innerHTML = `
    <div class="doctor-banner-left">
      <span class="doctor-avatar-badge" aria-hidden="true">🩺</span>
      <div>
        <div class="doctor-name-title">${escapeHtml(doc.name)}</div>
        <div class="doctor-meta-sub">${escapeHtml(doc.credentials)} • ${t("consultation_room_label", { room: escapeHtml(roomDisplay) })} • ${escapeHtml(doc.shiftHours)}</div>
      </div>
    </div>
    <div>
      ${availHtml}
    </div>
  `;
}

function renderPilotTokensBanner() {
  if (!pilotTokensBox) return;
  const state = window.QueueService.getQueueState();
  const activeTokens = state.tokens.filter(item =>
    item.status === "in_consultation" || item.status === "calling" || item.status === "waiting"
  );
  const chipsHtml = activeTokens.map((item) => {
    const isCalling = item.status === "in_consultation" || item.status === "calling";
    const suffix = isCalling ? ` <span data-i18n="pill_calling_suffix">${t("pill_calling_suffix")}</span>` : "";
    return `<span class="active-token-pill ${isCalling ? "in_consultation" : ""}">#${item.token_id}${suffix}</span>`;
  }).join(" ");
  pilotTokensBox.innerHTML = `<strong data-i18n="pilot_queue_label">${t("pilot_queue_label")}</strong> ${chipsHtml}`;
}

function showPatientLookupView() {
  activePatientDeskTab = "track";
  patientNavTrackBtn.classList.add("active");
  patientNavTrackBtn.setAttribute("aria-selected", "true");
  patientNavBookBtn.classList.remove("active");
  patientNavBookBtn.setAttribute("aria-selected", "false");

  patientLookupSubView.classList.add("active-subview");
  patientStatusSubView.classList.remove("active-subview");
  patientBookSubView.classList.remove("active-subview");
  clearPatientError();
  tokenInput.value = "";
  currentActiveToken = null;
  sessionStorage.removeItem("clinic_current_token");
  renderPilotTokensBanner();
  renderRoleFilteredSidebar(currentUser);
  renderRoleFilteredFooter(currentUser);
}

function showPatientStatusView(tokenId) {
  activePatientDeskTab = "track";
  patientNavTrackBtn.classList.add("active");
  patientNavTrackBtn.setAttribute("aria-selected", "true");
  patientNavBookBtn.classList.remove("active");
  patientNavBookBtn.setAttribute("aria-selected", "false");

  currentActiveToken = tokenId;
  sessionStorage.setItem("clinic_current_token", tokenId);

  patientLookupSubView.classList.remove("active-subview");
  patientBookSubView.classList.remove("active-subview");
  patientStatusSubView.classList.add("active-subview");

  renderPatientStatus();
  renderRoleFilteredSidebar(currentUser);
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

  progressStatusText.removeAttribute("style");
  if (isCalling) {
    progressStatusText.textContent = t("progress_now");
    progressStatusText.className = "progress-status-text state-now";
  } else if (activeStep >= 4) {
    progressStatusText.textContent = t("progress_almost");
    progressStatusText.className = "progress-status-text state-almost";
  } else if (activeStep >= 2) {
    progressStatusText.textContent = t("progress_moving");
    progressStatusText.className = "progress-status-text state-moving";
  } else {
    progressStatusText.textContent = t("progress_in_line");
    progressStatusText.className = "progress-status-text state-waiting";
  }
}

function renderPatientStatus() {
  if (!currentActiveToken || !currentUser || currentUser.role !== "patient") return;

  const info = window.QueueService.getTokenQueueInfo(currentActiveToken);

  if (!info) {
    showPatientError(t("invalid_token_missing", { token: currentActiveToken }));
    showPatientLookupView();
    return;
  }

  tokenNumberDisplay.textContent = info.tokenId;
  if (window.ClinicUI) {
    window.ClinicUI.applyStatusBadgeElement(tokenStatusPill, info.status, info.statusLabel);
  } else if (tokenStatusText) {
    tokenStatusText.textContent = info.statusLabel;
  }

  patientsAheadDisplay.textContent = info.patientsAheadDisplay;
  waitTimeDisplay.textContent = info.waitMinutesOnly;
  waitUnitDisplay.textContent = info.waitUnit;

  renderPatientProgressBar(info.progressStep, info.isYourTurn);

  const tokenHtml = `<strong id="approachingTokenDisplay" class="approaching-token-strong">${info.tokenId}</strong>`;
  const viewTurnSpan = viewTurnStatusBtn.querySelector("span:first-child");

  if (info.isYourTurn) {
    inlineTurnAlert.className = "inline-turn-alert visible calling";
    turnAlertIcon.textContent = "🎉";
    turnAlertTitle.textContent = t("alert_now_title");
    turnAlertMsg.textContent = t("alert_now_msg", { token: info.tokenId, room: info.room });

    if (approachingViewTitle) approachingViewTitle.textContent = t("modal_now_title");
    if (approachingViewDesc) approachingViewDesc.innerHTML = t("modal_now_desc_html", { tokenHtml });
    if (viewTurnSpan) viewTurnSpan.textContent = t("btn_proceed_room");
  } else if (info.isTurnApproaching) {
    inlineTurnAlert.className = "inline-turn-alert visible";
    turnAlertIcon.textContent = "🔔";
    turnAlertTitle.textContent = t("alert_approaching_title");
    turnAlertMsg.textContent = t("alert_approaching_msg", { room: info.room });

    if (approachingViewTitle) approachingViewTitle.textContent = t("alert_approaching_title");
    if (approachingViewDesc) approachingViewDesc.innerHTML = t("approaching_desc_html", { tokenHtml });
    if (viewTurnSpan) viewTurnSpan.textContent = t("btn_view_turn");
  } else {
    inlineTurnAlert.className = "inline-turn-alert";
    if (approachingViewTitle) approachingViewTitle.textContent = t("modal_waiting_title");
    if (approachingViewDesc) approachingViewDesc.innerHTML = t("modal_waiting_desc_html", { tokenHtml, ahead: info.patientsAheadDisplay });
    if (viewTurnSpan) viewTurnSpan.textContent = t("btn_view_turn");
  }

  if (approachingRoomDisplay) approachingRoomDisplay.textContent = t("consultation_room_label", { room: info.room });
}

function handleTokenSubmit(event) {
  event.preventDefault();
  clearPatientError();

  if (!currentUser || currentUser.role !== "patient") {
    showPatientError(t("err_patient_required"));
    return;
  }

  const normalized = normalizeToken(tokenInput.value);

  if (!normalized) {
    showPatientError(t("err_token_empty"));
    return;
  }

  if (!/^\d+$/.test(normalized)) {
    showPatientError(t("err_token_digits"));
    return;
  }

  if (!window.QueueService.isValidTokenInQueue(normalized)) {
    showPatientError(t("err_token_not_found_pilot", { token: normalized }));
    return;
  }

  showPatientStatusView(normalized);
}

function renderBookingConfirmation(apt) {
  if (!apt || !bookingSuccessCard) return;
  lastBookedAppointment = apt;
  bookingSuccessCard.classList.add("visible");
  const slotLabel = t(apt.timeSlotKey);

  if (apt.inTodayQueue) {
    bookingSuccessMeta.textContent = t("booking_success_today", { ref: apt.id, token: apt.tokenId });
    trackNewBookedTokenBtn.style.display = "inline-flex";
    trackNewBookedTokenLabel.textContent = t("btn_track_new_token", { token: apt.tokenId });
  } else {
    bookingSuccessMeta.textContent = t("booking_success_future", { ref: apt.id, date: apt.date, slot: slotLabel, token: apt.tokenId });
    trackNewBookedTokenBtn.style.display = "none";
  }
}

function formatReadableTime(isoStr) {
  return window.ClinicUI ? window.ClinicUI.formatTimestamp(isoStr) : (isoStr || "");
}

function renderAppointmentCardNode(apt, isHistory) {
  const deptText = t(apt.departmentKey);
  const slotText = t(apt.timeSlotKey);
  const liveInfo = (apt.inTodayQueue && apt.status !== "cancelled")
    ? window.QueueService.getTokenQueueInfo(apt.tokenId)
    : null;

  const normalizedStatus = liveInfo ? liveInfo.status : (apt.status || "confirmed");
  const canCancel = normalizedStatus === "confirmed" || normalizedStatus === "waiting";
  const inProgressLocked = normalizedStatus === "in_consultation";

  const statusHtml = window.ClinicUI
    ? window.ClinicUI.renderStatusBadgeHtml(normalizedStatus)
    : `<span class="status-pill ${normalizedStatus}">${normalizedStatus}</span>`;

  let extraMetaHtml = "";
  if (normalizedStatus === "cancelled") {
    const timeLabel = apt.cancelledAt ? t("cancelled_on_meta", { time: formatReadableTime(apt.cancelledAt) }) : t("status_cancelled");
    const reasonHtml = apt.cancellationReason
      ? ` • <strong>${t("cancel_reason_prefix")}</strong> ${escapeHtml(apt.cancellationReason)}`
      : "";
    extraMetaHtml = `<div class="apt-audit-meta">${escapeHtml(timeLabel)}${reasonHtml}</div>`;
  } else if (inProgressLocked) {
    extraMetaHtml = `<div class="apt-locked-note">${t("err_cancel_in_progress")}</div>`;
  }

  const card = document.createElement("div");
  card.className = `appointment-item-card ${normalizedStatus}`;
  card.innerHTML = `
    <div class="apt-card-top">
      <div>
        <span class="apt-token-chip">${t("apt_token_label")} #${apt.tokenId}</span>
        <span class="apt-ref-code">${t("apt_ref_label")} ${apt.id}</span>
      </div>
      ${statusHtml}
    </div>
    <div class="apt-card-meta">
      <strong>${escapeHtml(deptText)}</strong> • ${escapeHtml(apt.doctorName || "Dr. Arvind Sharma")} (${escapeHtml(apt.room || "Room 1")})<br>
      <span>${escapeHtml(apt.date)} • ${escapeHtml(slotText)}</span><br>
      <span class="apt-visitor-note">${escapeHtml(apt.visitorName)}${apt.notes ? " — " + escapeHtml(apt.notes) : ""}</span>
    </div>
    ${extraMetaHtml}
    <div class="apt-card-actions">
      ${liveInfo && !isHistory
        ? `<button type="button" class="btn-apt-track" data-track-token="${apt.tokenId}">${t("btn_view_live_queue")}</button>`
        : `<span></span>`}
      ${canCancel
        ? `<button type="button" class="btn-apt-cancel" data-cancel-id="${apt.id}">${t("btn_cancel_appointment")}</button>`
        : ""}
    </div>
  `;
  return card;
}

function renderMyAppointments() {
  if (!myAppointmentsList || !currentUser || currentUser.role !== "patient") return;

  const all = window.QueueService.getAppointments();
  const mine = all.filter(a => (a.bookedByEmail || "").toLowerCase() === currentUser.email.toLowerCase());

  const activeItems = [];
  const historyItems = [];
  mine.forEach((apt) => {
    const liveInfo = (apt.inTodayQueue && apt.status !== "cancelled")
      ? window.QueueService.getTokenQueueInfo(apt.tokenId)
      : null;
    const effStatus = liveInfo ? liveInfo.status : (apt.status || "confirmed");
    if (effStatus === "completed" || effStatus === "cancelled" || effStatus === "no_show") {
      historyItems.push(apt);
    } else {
      activeItems.push(apt);
    }
  });

  myAppointmentsCountBadge.textContent = String(activeItems.length);
  if (historyAppointmentsCountBadge) {
    historyAppointmentsCountBadge.textContent = String(historyItems.length);
  }

  myAppointmentsList.innerHTML = "";
  if (activeItems.length === 0) {
    myAppointmentsList.innerHTML = `<div class="appointments-empty-box">${t("appointments_empty")}</div>`;
  } else {
    activeItems.forEach((apt) => {
      myAppointmentsList.appendChild(renderAppointmentCardNode(apt, false));
    });
  }

  if (historyAppointmentsList) {
    historyAppointmentsList.innerHTML = "";
    if (historyItems.length === 0) {
      historyAppointmentsList.innerHTML = `<div class="appointments-empty-box">${t("history_empty")}</div>`;
    } else {
      historyItems.forEach((apt) => {
        historyAppointmentsList.appendChild(renderAppointmentCardNode(apt, true));
      });
    }
  }
}

function openCancelConfirmationModal(context, triggerEl) {
  if (!cancelConfirmModal) return;
  pendingCancelContext = { ...context, triggerEl };
  if (cancelModalErrorAlert) {
    cancelModalErrorAlert.textContent = "";
    cancelModalErrorAlert.classList.remove("visible");
  }
  if (cancelReasonSelect) cancelReasonSelect.value = "";
  if (cancelCustomReasonInput) cancelCustomReasonInput.value = "";
  if (confirmCancelSubmitBtn) {
    confirmCancelSubmitBtn.disabled = false;
    confirmCancelSubmitBtn.textContent = t("btn_confirm_cancel");
  }

  if (cancelModalDetails) {
    cancelModalDetails.innerHTML = `
      <div><strong>${t("apt_token_label")} #${escapeHtml(context.tokenId)}</strong>${context.appointmentId ? ` • ${t("apt_ref_label")} <code>${escapeHtml(context.appointmentId)}</code>` : ""}</div>
      <div>${escapeHtml(context.visitorName || "")} • ${escapeHtml(context.departmentLabel || "")}</div>
      <div>${escapeHtml(context.date || "")}${context.slotLabel ? ` • ${escapeHtml(context.slotLabel)}` : ""}</div>
    `;
  }

  cancelConfirmModal.classList.add("visible");
  if (cancelReasonSelect) {
    requestAnimationFrame(() => cancelReasonSelect.focus());
  }
}

function closeCancelConfirmationModal() {
  if (!cancelConfirmModal) return;
  cancelConfirmModal.classList.remove("visible");
  if (pendingCancelContext && pendingCancelContext.triggerEl && typeof pendingCancelContext.triggerEl.focus === "function") {
    pendingCancelContext.triggerEl.focus();
  }
  pendingCancelContext = null;
}

async function handleConfirmCancelSubmit() {
  if (!pendingCancelContext || isSubmittingCancel || !currentUser) return;

  isSubmittingCancel = true;
  if (cancelModalErrorAlert) {
    cancelModalErrorAlert.textContent = "";
    cancelModalErrorAlert.classList.remove("visible");
  }
  if (confirmCancelSubmitBtn) {
    confirmCancelSubmitBtn.disabled = true;
    confirmCancelSubmitBtn.textContent = t("btn_cancelling");
  }

  try {
    const reasonKey = cancelReasonSelect ? cancelReasonSelect.value : "";
    const reasonLabel = reasonKey ? t(reasonKey) : "";
    const customNote = cancelCustomReasonInput ? cancelCustomReasonInput.value.trim() : "";
    const combinedReason = [reasonLabel, customNote].filter(Boolean).join(" — ");

    let res;
    if (pendingCancelContext.type === "appointment") {
      res = await window.QueueService.cancelAppointmentAsync(pendingCancelContext.appointmentId, {
        reason: combinedReason,
        actorEmail: currentUser.email,
        actorUid: currentUser.uid,
        actorRole: currentUser.role
      });
    } else {
      res = window.QueueService.cancelQueueToken(pendingCancelContext.tokenId, {
        reason: combinedReason,
        actorEmail: currentUser.email,
        actorRole: currentUser.role
      });
    }

    if (!res.success) {
      if (cancelModalErrorAlert) {
        cancelModalErrorAlert.textContent = res.i18nKey ? t(res.i18nKey) : (res.error || t("err_network_cancel"));
        cancelModalErrorAlert.classList.add("visible");
      }
      return;
    }

    const cancelledId = pendingCancelContext.appointmentId || `#${pendingCancelContext.tokenId}`;
    if (lastBookedAppointment && lastBookedAppointment.id === cancelledId) {
      bookingSuccessCard.classList.remove("visible");
      lastBookedAppointment = null;
    }

    closeCancelConfirmationModal();
    renderMyAppointments();
    renderPilotTokensBanner();
    renderDoctorBanner();
    updateLiveHeaderTicker();
    if (currentActiveToken) renderPatientStatus();
    if (currentUser.role === "receptionist") {
      renderReceptionDashboard();
      showReceptionAlert(t("toast_apt_cancelled", { id: cancelledId }));
    }
    if (window.ClinicToast) {
      window.ClinicToast.show(t("toast_apt_cancelled", { id: cancelledId }), "info");
    }
  } finally {
    isSubmittingCancel = false;
    if (confirmCancelSubmitBtn) {
      confirmCancelSubmitBtn.disabled = false;
      confirmCancelSubmitBtn.textContent = t("btn_confirm_cancel");
    }
  }
}

function handleAppointmentSubmit(event) {
  event.preventDefault();
  if (isSubmittingBooking) return;
  bookErrorAlert.textContent = "";
  bookErrorAlert.classList.remove("visible");

  if (!currentUser || currentUser.role !== "patient") return;

  isSubmittingBooking = true;
  const confirmBtn = document.getElementById("confirmBookingBtn");
  if (confirmBtn) confirmBtn.disabled = true;

  try {
    const result = window.QueueService.bookAppointment({
      visitorName: bookVisitorName.value,
      departmentKey: bookDepartment.value,
      date: bookDate.value,
      timeSlotKey: bookTimeSlot.value,
      notes: bookVisitNote.value,
      bookedByEmail: currentUser.email,
      bookedByUid: currentUser.uid
    });

    if (!result.success) {
      bookErrorAlert.textContent = result.i18nKey ? t(result.i18nKey, result.i18nParams) : result.error;
      bookErrorAlert.classList.add("visible");
      return;
    }

    bookVisitNote.value = "";
    renderBookingConfirmation(result.appointment);
    renderMyAppointments();
    renderPilotTokensBanner();
    renderDoctorBanner();
    updateLiveHeaderTicker();
    if (window.ClinicToast) {
      window.ClinicToast.show(`${t("booking_success_title")} (#${result.appointment.tokenId})`, "success");
    }
  } finally {
    isSubmittingBooking = false;
    if (confirmBtn) confirmBtn.disabled = false;
  }
}

// ==========================================================================
// 7. Receptionist Desk Controller
// ==========================================================================
function showReceptionAlert(message, type = "success") {
  receptionAlert.textContent = message;
  receptionAlert.className = `alert-box visible ${type === "success" ? "alert-success" : "alert-error"}`;
  setTimeout(() => {
    receptionAlert.classList.remove("visible");
  }, 4000);
}

function renderReceptionDashboard() {
  if (!currentUser || currentUser.role !== "receptionist") return;

  const snap = window.QueueService.getAdministrativeSnapshot();
  const m = snap.metrics;

  rcCurrentToken.textContent = (!m.currentToken || m.currentToken === "None") ? t("value_none") : m.currentToken;
  rcNextToken.textContent = (!m.nextToken || m.nextToken === "None") ? t("value_none") : m.nextToken;
  rcTotalWaiting.textContent = String(m.waitingCount).padStart(2, "0");
  rcWaitingBadge.textContent = t("waiting_count_badge", { count: m.waitingCount });

  if (rcTodayRegistered) rcTodayRegistered.textContent = String(m.totalRegisteredToday).padStart(2, "0");
  if (rcCompletedCount) rcCompletedCount.textContent = String(m.completedCount).padStart(2, "0");
  if (rcCancelledCount) rcCancelledCount.textContent = String(m.cancelledCount).padStart(2, "0");
  if (rcAvgWait) rcAvgWait.textContent = `${m.avgWaitMins}m`;

  if (recDoctorName) recDoctorName.textContent = snap.doctor.name;
  if (recDoctorRoomMeta) {
    const roomStr = snap.doctor.room === "Room 1" ? t("room_name") : snap.doctor.room;
    recDoctorRoomMeta.textContent = `${snap.doctor.credentials} • ${roomStr}`;
  }
  if (doctorAvailabilitySelect && doctorAvailabilitySelect.value !== m.doctorAvailability) {
    doctorAvailabilitySelect.value = m.doctorAvailability;
  }
  if (completeCurrentBtn) {
    completeCurrentBtn.disabled = !m.currentToken || m.currentToken === "None";
  }

  if (queueStatusFilters) {
    queueStatusFilters.querySelectorAll("[data-filter-status]").forEach((chip) => {
      chip.classList.toggle("active", chip.getAttribute("data-filter-status") === activeAdminStatusFilter);
    });
  }

  const query = activeAdminSearchQuery.trim().toLowerCase();
  const filteredRows = snap.rows.filter((r) => {
    if (activeAdminStatusFilter !== "all" && r.status !== activeAdminStatusFilter) {
      return false;
    }
    if (query) {
      const hay = `${r.tokenId} ${r.visitorName} ${r.appointmentId || ""} ${t(r.departmentKey)}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  queueTableBody.innerHTML = "";
  if (filteredRows.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `
      <td colspan="4" class="table-empty-cell">
        ${t("empty_queue_msg")}
      </td>
    `;
    queueTableBody.appendChild(emptyRow);
    return;
  }

  filteredRows.forEach((item) => {
    const row = document.createElement("tr");
    const deptText = t(item.departmentKey || "dept_general");
    const slotText = item.timeSlotKey ? t(item.timeSlotKey) : "";
    const aptTag = item.isAppointment
      ? `<div><span class="table-apt-tag">${escapeHtml(item.appointmentId || "")} • ${escapeHtml(slotText)}</span></div>`
      : "";

    const badgeHtml = window.ClinicUI
      ? window.ClinicUI.renderStatusBadgeHtml(item.status)
      : `<span class="status-pill ${item.status}">${item.status}</span>`;

    const nextBadge = item.isNext
      ? ` <span class="table-apt-tag">${t("status_next_in_line")}</span>`
      : "";

    let actionsHtml = "";
    if (item.status === "waiting") {
      actionsHtml = `
        <div class="table-actions-group">
          <button type="button" class="btn-call-patient" data-token="${item.tokenId}">${t("btn_call_patient")} →</button>
          <button type="button" class="btn-table-action" data-noshow-token="${item.tokenId}">${t("btn_mark_noshow")}</button>
          <button type="button" class="btn-table-danger" ${item.appointmentId ? `data-admin-cancel-apt="${item.appointmentId}"` : `data-admin-cancel-token="${item.tokenId}"`}>${t("btn_cancel_apt")}</button>
        </div>
      `;
    } else if (item.status === "in_consultation") {
      actionsHtml = `
        <div class="table-actions-group">
          <button type="button" class="btn-table-action complete" data-complete-current="1">✔ ${t("btn_complete_consult")}</button>
          <button type="button" class="btn-table-action" data-noshow-token="${item.tokenId}">${t("btn_mark_noshow")}</button>
        </div>
      `;
    } else if (item.status === "confirmed" && item.appointmentId) {
      actionsHtml = `
        <div class="table-actions-group">
          <button type="button" class="btn-table-danger" data-admin-cancel-apt="${item.appointmentId}">${t("btn_cancel_apt")}</button>
        </div>
      `;
    } else if (item.status === "cancelled") {
      actionsHtml = `<span class="table-audit-note">${escapeHtml(item.cancellationReason || formatReadableTime(item.cancelledAt) || t("status_cancelled"))}</span>`;
    } else {
      actionsHtml = `<span class="table-audit-note">${escapeHtml(t(`status_${item.status}`))}</span>`;
    }

    row.innerHTML = `
      <td>
        <span class="token-cell-number">#${item.tokenId}</span>
        ${nextBadge}
      </td>
      <td>
        <strong>${escapeHtml(item.visitorName)}</strong>
        <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(deptText)} • ${escapeHtml(item.date)}</div>
        ${aptTag}
      </td>
      <td>${badgeHtml}</td>
      <td class="col-action">${actionsHtml}</td>
    `;
    queueTableBody.appendChild(row);
  });
}

function callTokenAndSync(tokenId) {
  if (!currentUser || currentUser.role !== "receptionist") return;

  const result = window.QueueService.callPatient(tokenId);
  if (result.success) {
    const msg = t("alert_calling_token", { token: result.calledToken });
    showReceptionAlert(msg);
    if (window.ClinicToast) window.ClinicToast.show(msg, "success");
    renderReceptionDashboard();
    updateLiveHeaderTicker();
  } else {
    showReceptionAlert(result.error, "error");
    if (window.ClinicToast) window.ClinicToast.show(result.error, "error");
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
    patientAuthErrorAlert.textContent = t("err_enter_patient_creds");
    patientAuthErrorAlert.classList.add("visible");
    return;
  }

  try {
    patientLoginSubmitBtn.innerHTML = `<span>${t("btn_signing_in")}</span>`;
    patientLoginSubmitBtn.disabled = true;

    clearRouteQueryParams();
    await window.FirebaseBridge.loginPatient(identifier, password);
  } catch (err) {
    patientAuthErrorAlert.textContent = err.i18nKey ? t(err.i18nKey) : (err.message || t("err_invalid_patient"));
    patientAuthErrorAlert.classList.add("visible");
  } finally {
    patientLoginSubmitBtn.innerHTML = `<span data-i18n="btn_patient_signin">${t("btn_patient_signin")}</span><span class="btn-arrow" aria-hidden="true">→</span>`;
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
    authErrorAlert.textContent = t("err_enter_staff_creds");
    authErrorAlert.classList.add("visible");
    return;
  }

  try {
    loginSubmitBtn.innerHTML = `<span>${t("btn_signing_in")}</span>`;
    loginSubmitBtn.disabled = true;

    clearRouteQueryParams();
    const result = await window.FirebaseBridge.loginReceptionist(email, password);
    showReceptionAlert(t("alert_welcome_staff", { email: result.user.email }));
  } catch (err) {
    authErrorAlert.textContent = err.i18nKey ? t(err.i18nKey) : (err.message || t("err_invalid_staff"));
    authErrorAlert.classList.add("visible");
  } finally {
    loginSubmitBtn.innerHTML = `<span data-i18n="btn_staff_signin">${t("btn_staff_signin")}</span><span class="btn-arrow" aria-hidden="true">→</span>`;
    loginSubmitBtn.disabled = false;
  }
}

async function handleGlobalLogout() {
  try {
    clearRouteQueryParams();
    patientLoginPasswordInput.value = "";
    staffPasswordInput.value = "";
    turnApproachingModal.classList.remove("visible");
    lastBookedAppointment = null;
    activePatientDeskTab = "track";
    if (bookingSuccessCard) bookingSuccessCard.classList.remove("visible");
    if (bookErrorAlert) bookErrorAlert.classList.remove("visible");
    await window.FirebaseBridge.logout();
  } catch (err) {
    console.error("Sign out error:", err);
  }
}

// ==========================================================================
// 9. Language Re-Render Hook & Initialization
// ==========================================================================
function refreshDynamicViewsForLanguage() {
  updateLiveHeaderTicker();
  renderRoleFilteredSidebar(currentUser);
  renderRoleFilteredFooter(currentUser);
  if (currentUser) {
    updateTopbarRoleLabels(currentUser);
    if (currentDeniedTargetRole) {
      showAccessDenied(currentUser, currentDeniedTargetRole);
      return;
    }
    if (currentUser.role === "patient") {
      renderDoctorBanner();
      renderPilotTokensBanner();
      renderMyAppointments();
      if (lastBookedAppointment) renderBookingConfirmation(lastBookedAppointment);
      if (currentActiveToken) renderPatientStatus();
    } else if (currentUser.role === "receptionist") {
      renderReceptionDashboard();
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // 0. Initialize Indian Regional Languages Switcher
  if (window.I18n) {
    window.I18n.initLanguageControls();
    window.I18n.onLanguageChange(refreshDynamicViewsForLanguage);
  }

  // 1. Login Form Selector Tabs & Sidebar Navigation
  loginRoleTabPatient.addEventListener("click", () => switchLoginFormTab("patient"));
  loginRoleTabReception.addEventListener("click", () => switchLoginFormTab("reception"));

  if (sidebarNavContainer) {
    sidebarNavContainer.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sidebar-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-sidebar-action");
      if (action === "auth-patient") {
        switchLoginFormTab("patient");
        if (patientLoginEmailInput) patientLoginEmailInput.focus();
      } else if (action === "auth-reception") {
        switchLoginFormTab("reception");
        if (staffEmailInput) staffEmailInput.focus();
      } else if (action === "patient-track") {
        switchPatientDeskMode("track");
      } else if (action === "patient-book") {
        switchPatientDeskMode("book");
      } else if (action === "rec-overview") {
        if (window.scrollTo) window.scrollTo({ top: 0, behavior: "smooth" });
      }
      if (window.ClinicLayout && window.ClinicLayout.closeSidebarDrawer) {
        window.ClinicLayout.closeSidebarDrawer();
      }
    });
  }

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

  // 4. Logout Listeners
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
  patientNavTrackBtn.addEventListener("click", () => switchPatientDeskMode("track"));
  patientNavBookBtn.addEventListener("click", () => switchPatientDeskMode("book"));
  if (quickBookLinkBtn) {
    quickBookLinkBtn.addEventListener("click", () => switchPatientDeskMode("book"));
  }
  if (bookDepartment) {
    bookDepartment.addEventListener("change", renderDoctorBanner);
  }
  bookAppointmentForm.addEventListener("submit", handleAppointmentSubmit);

  if (myAppointmentsList) {
    myAppointmentsList.addEventListener("click", (e) => {
      const trackBtn = e.target.closest("[data-track-token]");
      if (trackBtn) {
        const tok = trackBtn.getAttribute("data-track-token");
        showPatientStatusView(tok);
        return;
      }

      const cancelBtn = e.target.closest("[data-cancel-id]");
      if (cancelBtn) {
        const aptId = cancelBtn.getAttribute("data-cancel-id");
        const apt = window.QueueService.getAppointments().find(a => a.id === aptId);
        if (!apt) return;
        openCancelConfirmationModal({
          type: "appointment",
          appointmentId: apt.id,
          tokenId: apt.tokenId,
          visitorName: apt.visitorName,
          departmentLabel: t(apt.departmentKey),
          date: apt.date,
          slotLabel: t(apt.timeSlotKey)
        }, cancelBtn);
      }
    });
  }

  if (keepAppointmentBtn) {
    keepAppointmentBtn.addEventListener("click", closeCancelConfirmationModal);
  }
  if (confirmCancelSubmitBtn) {
    confirmCancelSubmitBtn.addEventListener("click", handleConfirmCancelSubmit);
  }
  if (cancelConfirmModal) {
    cancelConfirmModal.addEventListener("click", (e) => {
      if (e.target === cancelConfirmModal) closeCancelConfirmationModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cancelConfirmModal && cancelConfirmModal.classList.contains("visible")) {
      e.preventDefault();
      closeCancelConfirmationModal();
    }
  });
  trackNewBookedTokenBtn.addEventListener("click", () => {
    if (lastBookedAppointment && lastBookedAppointment.tokenId) {
      showPatientStatusView(lastBookedAppointment.tokenId);
    }
  });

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
    refreshBtn.innerHTML = `<span>↻ ${t("btn_checking")}</span>`;
    setTimeout(() => {
      renderPatientStatus();
      updateLiveHeaderTicker();
      refreshBtn.innerHTML = `<span aria-hidden="true">↻</span> <span data-i18n="btn_refresh_queue">${t("btn_refresh_queue")}</span>`;
    }, 250);
  });

  viewTurnStatusBtn.addEventListener("click", () => {
    turnApproachingModal.classList.add("visible");
  });

  closeTurnStatusBtn.addEventListener("click", () => {
    turnApproachingModal.classList.remove("visible");
  });

  // 7. Receptionist Desk Controls (Delegated Table Actions, Search, Filters, Doctor Status)
  if (doctorAvailabilitySelect) {
    doctorAvailabilitySelect.addEventListener("change", () => {
      if (!currentUser || currentUser.role !== "receptionist") return;
      const res = window.QueueService.setDoctorAvailability(doctorAvailabilitySelect.value, currentUser);
      if (res.success) {
        renderReceptionDashboard();
        if (window.ClinicToast) {
          window.ClinicToast.show(`${t("label_doctor_status")} ${t(`doc_avail_${res.availability}`)}`, "info");
        }
      }
    });
  }

  if (completeCurrentBtn) {
    completeCurrentBtn.addEventListener("click", () => {
      if (!currentUser || currentUser.role !== "receptionist") return;
      const res = window.QueueService.completeCurrentConsultation(currentUser);
      if (res.success) {
        renderReceptionDashboard();
        updateLiveHeaderTicker();
        if (window.ClinicToast) {
          window.ClinicToast.show(`${t("status_completed")} (#${res.completedToken})`, "success");
        }
      } else {
        showReceptionAlert(res.error, "error");
      }
    });
  }

  if (queueSearchInput) {
    queueSearchInput.addEventListener("input", () => {
      activeAdminSearchQuery = queueSearchInput.value || "";
      renderReceptionDashboard();
    });
  }

  if (queueStatusFilters) {
    queueStatusFilters.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-filter-status]");
      if (!chip) return;
      activeAdminStatusFilter = chip.getAttribute("data-filter-status") || "all";
      renderReceptionDashboard();
    });
  }

  if (queueTableBody) {
    queueTableBody.addEventListener("click", (e) => {
      const callBtn = e.target.closest(".btn-call-patient");
      if (callBtn) {
        const tokenId = callBtn.getAttribute("data-token");
        if (tokenId) callTokenAndSync(tokenId);
        return;
      }

      const completeBtn = e.target.closest("[data-complete-current]");
      if (completeBtn && completeCurrentBtn) {
        completeCurrentBtn.click();
        return;
      }

      const noShowBtn = e.target.closest("[data-noshow-token]");
      if (noShowBtn && currentUser) {
        const tokId = noShowBtn.getAttribute("data-noshow-token");
        const res = window.QueueService.markNoShow(tokId, currentUser);
        if (res.success) {
          renderReceptionDashboard();
          updateLiveHeaderTicker();
          if (window.ClinicToast) {
            window.ClinicToast.show(`#${tokId} — ${t("status_no_show")}`, "info");
          }
        }
        return;
      }

      const cancelAptBtn = e.target.closest("[data-admin-cancel-apt]");
      if (cancelAptBtn) {
        const aptId = cancelAptBtn.getAttribute("data-admin-cancel-apt");
        const apt = window.QueueService.getAppointments().find(a => a.id === aptId);
        if (!apt) return;
        openCancelConfirmationModal({
          type: "appointment",
          appointmentId: apt.id,
          tokenId: apt.tokenId,
          visitorName: apt.visitorName,
          departmentLabel: t(apt.departmentKey),
          date: apt.date,
          slotLabel: t(apt.timeSlotKey)
        }, cancelAptBtn);
        return;
      }

      const cancelTokBtn = e.target.closest("[data-admin-cancel-token]");
      if (cancelTokBtn) {
        const tokId = cancelTokBtn.getAttribute("data-admin-cancel-token");
        const snap = window.QueueService.getAdministrativeSnapshot();
        const rowItem = snap.rows.find(r => r.tokenId === tokId);
        openCancelConfirmationModal({
          type: "token",
          appointmentId: null,
          tokenId: tokId,
          visitorName: rowItem ? rowItem.visitorName : `Walk-in #${tokId}`,
          departmentLabel: rowItem ? t(rowItem.departmentKey) : t("dept_general"),
          date: window.QueueService.getTodayDateISO(),
          slotLabel: ""
        }, cancelTokBtn);
      }
    });
  }

  updateQueueBtn.addEventListener("click", () => {
    callTokenAndSync(null);
  });

  resetDemoBtn.addEventListener("click", () => {
    window.QueueService.resetQueueState();
    const resetMsg = t("alert_reset_demo");
    showReceptionAlert(resetMsg);
    if (window.ClinicToast) window.ClinicToast.show(resetMsg, "info");
    renderReceptionDashboard();
    updateLiveHeaderTicker();
  });

  // 8. Real-Time Synchronization across tabs
  window.addEventListener("clinic_queue_updated", () => {
    updateLiveHeaderTicker();
    if (currentUser && currentUser.role === "receptionist") {
      renderReceptionDashboard();
    }
    if (currentUser && currentUser.role === "patient") {
      renderDoctorBanner();
      renderPilotTokensBanner();
      renderMyAppointments();
      if (currentActiveToken) renderPatientStatus();
    }
  });

  window.addEventListener("clinic_appointments_updated", () => {
    if (currentUser && currentUser.role === "patient") {
      renderMyAppointments();
      renderPilotTokensBanner();
    }
    if (currentUser && currentUser.role === "receptionist") {
      renderReceptionDashboard();
    }
  });

  window.addEventListener("storage", (e) => {
    if (e.key === "clinic_queue_state" || e.key === "clinic_appointments") {
      updateLiveHeaderTicker();
      if (currentUser && currentUser.role === "receptionist") {
        renderReceptionDashboard();
      }
      if (currentUser && currentUser.role === "patient") {
        renderDoctorBanner();
        renderPilotTokensBanner();
        renderMyAppointments();
        if (currentActiveToken) renderPatientStatus();
      }
    }
  });

  // Detect direct URL hash tampering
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
