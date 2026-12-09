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
const sidebarCtaContainer = document.getElementById("sidebarCtaContainer");
const authPreviewServingBadge = document.getElementById("authPreviewServingBadge");
const authPreviewWaitBadge = document.getElementById("authPreviewWaitBadge");
const togglePatientPwBtn = document.getElementById("togglePatientPwBtn");
const toggleStaffPwBtn = document.getElementById("toggleStaffPwBtn");
const topbarGuestLabel = document.getElementById("topbarGuestLabel");
const topbarSessionBar = document.getElementById("topbarSessionBar");
const topbarRoleBadge = document.getElementById("topbarRoleBadge");
const headerSignOutBtn = document.getElementById("headerSignOutBtn");
const footerLinksContainer = document.getElementById("footerLinksContainer");

// Sections
const authGatewaySection = document.getElementById("authGatewaySection");
const publicHomeSection = document.getElementById("publicHomeSection");
let pendingLandingIntent = null;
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
const patientNavHistoryBtn = document.getElementById("patientNavHistoryBtn");
const patientNavProfileBtn = document.getElementById("patientNavProfileBtn");
const quickBookLinkBtn = document.getElementById("quickBookLinkBtn");
const pilotTokensBox = document.getElementById("pilotTokensBox");

const patientLookupSubView = document.getElementById("patientLookupSubView");
const patientStatusSubView = document.getElementById("patientStatusSubView");
const patientBookSubView = document.getElementById("patientBookSubView");
const patientHistorySubView = document.getElementById("patientHistorySubView");
const patientProfileSubView = document.getElementById("patientProfileSubView");

// Dashboard Overview Bento Elements
const dashboardUpcomingBox = document.getElementById("dashboardUpcomingBox");
const dashboardDoctorsList = document.getElementById("dashboardDoctorsList");
const dashboardRecentHistoryList = document.getElementById("dashboardRecentHistoryList");
const viewAllHistoryDashBtn = document.getElementById("viewAllHistoryDashBtn");

// Live Queue Timeline & Directions
const liveQueueTimelineList = document.getElementById("liveQueueTimelineList");
const timelineActiveCount = document.getElementById("timelineActiveCount");
const statusRoomDirectionsCard = document.getElementById("statusRoomDirectionsCard");
const turnNotifyToggle = document.getElementById("turnNotifyToggle");

// Specialist Cards, Interactive Slot Pills & Sticky Booking Summary
const specialistFilterChips = document.getElementById("specialistFilterChips");
const specialistCardsGrid = document.getElementById("specialistCardsGrid");
const morningSlotPills = document.getElementById("morningSlotPills");
const afternoonSlotPills = document.getElementById("afternoonSlotPills");
const summaryDoctorName = document.getElementById("summaryDoctorName");
const summaryDepartmentLabel = document.getElementById("summaryDepartmentLabel");
const summaryDateText = document.getElementById("summaryDateText");
const summaryTimeText = document.getElementById("summaryTimeText");

// History & Profile Subviews
const histTotalCount = document.getElementById("histTotalCount");
const histCompletedCount = document.getElementById("histCompletedCount");
const histNextVisitLabel = document.getElementById("histNextVisitLabel");
const patientHistoryFilters = document.getElementById("patientHistoryFilters");
const patientHistorySearch = document.getElementById("patientHistorySearch");
const patientHistoryTableBody = document.getElementById("patientHistoryTableBody");
const profileAccountEmail = document.getElementById("profileAccountEmail");
const profileAccountBadge = document.getElementById("profileAccountBadge");
const largeTextToggle = document.getElementById("largeTextToggle");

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
const recSuitesDoctorList = document.getElementById("recSuitesDoctorList");
const receptionAlert = document.getElementById("receptionAlert");
const updateQueueBtn = document.getElementById("updateQueueBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");

// Cancellation Confirmation Modal Elements
const cancelConfirmModal = document.getElementById("cancelConfirmModal");
const cancelModalDetails = document.getElementById("cancelModalDetails");
const cancelModalErrorAlert = document.getElementById("cancelModalErrorAlert");
const cancelReasonPillsRow = document.getElementById("cancelReasonPillsRow");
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
let activePatientDeskTab = "track"; // "track" | "book" | "history" | "profile"
let activeSpecialistFilter = "all";
let activePatientHistoryFilter = "all";
let activePatientHistorySearch = "";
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
  if (publicHomeSection) publicHomeSection.classList.remove("active-view");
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

  if (authPreviewServingBadge) {
    authPreviewServingBadge.innerHTML = `<span class="portal-pulse-dot" style="background-color: #19343B;" aria-hidden="true"></span><span>${escapeHtml(t("header_serving_now", { token: current }))}</span>`;
  }
  if (authPreviewWaitBadge) {
    authPreviewWaitBadge.textContent = t("waiting_count_badge", { count: waiting });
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
      <div class="sidebar-nav-list">
        <button type="button" class="sidebar-nav-item ${activeLoginFormTab === "patient" ? "active" : ""}" data-sidebar-action="auth-patient">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">person</span>
          <span class="sidebar-label-hide">${t("nav_guest_patient")}</span>
        </button>
        <button type="button" class="sidebar-nav-item ${activeLoginFormTab === "reception" ? "active" : ""}" data-sidebar-action="auth-reception">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">admin_panel_settings</span>
          <span class="sidebar-label-hide">${t("nav_guest_staff")}</span>
        </button>
      </div>
    `;
  } else if (user.role === "patient") {
    const tokenParam = encodeURIComponent(currentActiveToken || DEFAULT_DEMO_TOKEN);
    workspaceHtml = `
      <div class="sidebar-nav-list">
        <button type="button" class="sidebar-nav-item ${activePatientDeskTab === "track" ? "active" : ""}" data-sidebar-action="patient-track">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">queue</span>
          <span class="sidebar-label-hide">${t("nav_patient_lookup")}</span>
        </button>
        <button type="button" class="sidebar-nav-item ${activePatientDeskTab === "book" ? "active" : ""}" data-sidebar-action="patient-book">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">calendar_add_on</span>
          <span class="sidebar-label-hide">${t("nav_patient_book")}</span>
        </button>
        <button type="button" class="sidebar-nav-item ${activePatientDeskTab === "history" ? "active" : ""}" data-sidebar-action="patient-history">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">history</span>
          <span class="sidebar-label-hide">${t("nav_patient_history")}</span>
        </button>
        <button type="button" class="sidebar-nav-item ${activePatientDeskTab === "profile" ? "active" : ""}" data-sidebar-action="patient-profile">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">person</span>
          <span class="sidebar-label-hide">${t("nav_patient_profile")}</span>
        </button>
        <a href="queue-status.html?token=${tokenParam}" class="sidebar-nav-item">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">open_in_new</span>
          <span class="sidebar-label-hide">${t("nav_patient_status_page")}</span>
        </a>
      </div>
    `;
  } else if (user.role === "receptionist") {
    workspaceHtml = `
      <div class="sidebar-nav-list">
        <button type="button" class="sidebar-nav-item active" data-sidebar-action="rec-overview">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">admin_panel_settings</span>
          <span class="sidebar-label-hide">${t("nav_reception_dashboard")}</span>
        </button>
        <a href="#receptionQueueTableSection" class="sidebar-nav-item">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">view_list</span>
          <span class="sidebar-label-hide">${t("nav_reception_table")}</span>
        </a>
        <a href="reception.html" class="sidebar-nav-item">
          <span class="material-symbols-outlined" style="font-size: 20px;" aria-hidden="true">open_in_new</span>
          <span class="sidebar-label-hide">${t("footer_standalone_reception")}</span>
        </a>
      </div>
    `;
  }

  sidebarNavContainer.innerHTML = `
    <div style="margin-bottom: 18px;">
      ${workspaceHtml}
    </div>
  `;

  if (sidebarCtaContainer) {
    if (user && user.role === "patient") {
      sidebarCtaContainer.innerHTML = `
        <button type="button" class="sidebar-cta-btn" data-sidebar-cta="book">
          <span class="material-symbols-outlined" style="font-size: 18px;" aria-hidden="true">calendar_add_on</span>
          <span class="sidebar-label-hide">${t("patient_tab_book")}</span>
        </button>
      `;
    } else if (user && user.role === "receptionist") {
      sidebarCtaContainer.innerHTML = `
        <button type="button" class="sidebar-cta-btn" data-sidebar-cta="call-next">
          <span class="material-symbols-outlined" style="font-size: 18px;" aria-hidden="true">campaign</span>
          <span class="sidebar-label-hide">${t("btn_next_patient")}</span>
        </button>
      `;
    } else {
      sidebarCtaContainer.innerHTML = "";
    }
  }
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

  if (!user) {
    footerLinksContainer.innerHTML = `
      <span class="footer-signin-note">${t("footer_signin_prompt")}</span>
    `;
  } else if (user.role === "patient") {
    footerLinksContainer.innerHTML = `
      <a href="queue-status.html?token=${encodeURIComponent(currentActiveToken || DEFAULT_DEMO_TOKEN)}">${t("footer_standalone_patient")}</a>
    `;
  } else if (user.role === "receptionist") {
    footerLinksContainer.innerHTML = `
      <a href="reception.html">${t("footer_standalone_reception")}</a>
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

function readLandingIntent() {
  const params = new URLSearchParams(window.location.search);
  const intent = params.get("intent");
  if (intent !== "book" && intent !== "track") return null;
  const dept = params.get("dept");
  const departments = ["dept_general", "dept_dental", "dept_pediatrics", "dept_followup"];
  return { intent, dept: departments.includes(dept) ? dept : null };
}

function showGuestEntry() {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  const hash = window.location.hash;
  const showLogin = Boolean(tab || params.get("token") || params.get("intent") || hash === "#patient" || hash === "#reception");
  document.body.classList.add("public-entry");
  document.body.classList.toggle("public-home", !showLogin);
  document.body.classList.remove("sidebar-open");
  hideAllSections();
  if (!showLogin && publicHomeSection) publicHomeSection.classList.add("active-view");
  else {
    authGatewaySection.classList.add("active-view");
    switchLoginFormTab(tab === "reception" || hash === "#reception" ? "reception" : "patient");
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
    unifiedWrapper.classList.remove("reception-expanded");
    topbarGuestLabel.style.display = "block";
    topbarSessionBar.style.display = "none";
    showGuestEntry();

    currentActiveToken = null;
    updateLiveHeaderTicker();
    renderRoleFilteredSidebar(null);
    renderRoleFilteredFooter(null);
    return;
  }

  document.body.classList.remove("public-entry", "public-home");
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
    renderPatientDashboardBento();
    renderSpecialistGrid();
    syncSlotPillsUI();
    updateBookingSummaryCard();
    renderPatientHistoryView();
    renderPatientProfileView();

    const landingIntent = pendingLandingIntent || readLandingIntent();
    pendingLandingIntent = null;
    if (landingIntent && landingIntent.intent === "book") {
      if (bookDepartment && landingIntent.dept) bookDepartment.value = landingIntent.dept;
      activeSpecialistFilter = "all";
      switchPatientDeskMode("book");
      clearRouteQueryParams();
    } else if (landingIntent && landingIntent.intent === "track") {
      if (targetToken && window.QueueService.isValidTokenInQueue(targetToken)) showPatientStatusView(targetToken);
      else showPatientLookupView();
      clearRouteQueryParams();
    } else if (targetToken && window.QueueService.isValidTokenInQueue(targetToken)) {
      showPatientStatusView(targetToken);
    } else if (activePatientDeskTab === "book" || activePatientDeskTab === "history" || activePatientDeskTab === "profile") {
      switchPatientDeskMode(activePatientDeskTab);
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

function setActivePatientNavAndSubview(tabKey, subviewEl) {
  activePatientDeskTab = tabKey;
  [
    [patientNavTrackBtn, "track"],
    [patientNavBookBtn, "book"],
    [patientNavHistoryBtn, "history"],
    [patientNavProfileBtn, "profile"]
  ].forEach(([btn, key]) => {
    if (!btn) return;
    const isAct = key === tabKey;
    btn.classList.toggle("active", isAct);
    btn.setAttribute("aria-selected", String(isAct));
  });

  [patientLookupSubView, patientStatusSubView, patientBookSubView, patientHistorySubView, patientProfileSubView].forEach((sv) => {
    if (sv) sv.classList.toggle("active-subview", sv === subviewEl);
  });
}

function getUniqueClinicDoctors() {
  if (!window.QueueService || !window.QueueService.CLINIC_DOCTORS) return [];
  const seen = new Set();
  const list = [];
  Object.keys(window.QueueService.CLINIC_DOCTORS).forEach((dk) => {
    const d = window.QueueService.CLINIC_DOCTORS[dk];
    if (d && !seen.has(d.id)) {
      seen.add(d.id);
      list.push(d);
    }
  });
  return list;
}

function getPatientOwnAppointments() {
  if (!window.QueueService || !currentUser || currentUser.role !== "patient") return [];
  return window.QueueService.getAppointments().filter(
    a => (a.bookedByEmail || "").toLowerCase() === currentUser.email.toLowerCase()
  );
}

function switchPatientDeskMode(mode) {
  if (mode === "book") {
    setActivePatientNavAndSubview("book", patientBookSubView);
    if (bookDate && !bookDate.value) {
      const todayISO = window.QueueService.getTodayDateISO();
      bookDate.min = todayISO;
      bookDate.value = todayISO;
    }
    renderDoctorBanner();
    renderSpecialistGrid();
    syncSlotPillsUI();
    updateBookingSummaryCard();
    renderMyAppointments();
  } else if (mode === "history") {
    setActivePatientNavAndSubview("history", patientHistorySubView);
    renderPatientHistoryView();
  } else if (mode === "profile") {
    setActivePatientNavAndSubview("profile", patientProfileSubView);
    renderPatientProfileView();
  } else if (currentActiveToken && window.QueueService.isValidTokenInQueue(currentActiveToken)) {
    setActivePatientNavAndSubview("track", patientStatusSubView);
    renderPatientStatus();
  } else {
    setActivePatientNavAndSubview("track", patientLookupSubView);
    renderPatientDashboardBento();
  }
  renderRoleFilteredSidebar(currentUser);
}

function renderPatientDashboardBento() {
  if (!window.QueueService || !currentUser || currentUser.role !== "patient") return;
  const mine = getPatientOwnAppointments();
  const upcoming = mine.find((a) => {
    const live = (a.inTodayQueue && a.status !== "cancelled") ? window.QueueService.getTokenQueueInfo(a.tokenId) : null;
    const st = live ? live.status : (a.status || "confirmed");
    return st === "waiting" || st === "confirmed" || st === "in_consultation";
  });

  if (dashboardUpcomingBox) {
    if (upcoming) {
      const deptStr = t(upcoming.departmentKey);
      const slotStr = t(upcoming.timeSlotKey);
      const liveInfo = upcoming.inTodayQueue ? window.QueueService.getTokenQueueInfo(upcoming.tokenId) : null;
      const st = liveInfo ? liveInfo.status : (upcoming.status || "confirmed");
      const canCancel = st === "confirmed" || st === "waiting";
      const badgeHtml = window.ClinicUI ? window.ClinicUI.renderStatusBadgeHtml(st) : `<span>${escapeHtml(st)}</span>`;
      dashboardUpcomingBox.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
            ${badgeHtml}
            <span class="apt-token-chip">#${escapeHtml(upcoming.tokenId)}</span>
          </div>
          <div>
            <h3 class="bento-upcoming-card-title">${escapeHtml(upcoming.doctorName || "Dr. Arvind Sharma")}</h3>
            <p style="font-size: 0.86rem; opacity: 0.88;">${escapeHtml(deptStr)}</p>
          </div>
          <div style="font-size: 0.86rem; line-height: 1.5;">
            <div><strong>${escapeHtml(upcoming.date)} • ${escapeHtml(slotStr)}</strong></div>
            <div>${escapeHtml(upcoming.room || "Room 1")} • ${escapeHtml(upcoming.visitorName)}</div>
          </div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 8px;">
          ${liveInfo
            ? `<button type="button" class="btn-primary btn-wireframe-shaded" data-track-token="${escapeHtml(upcoming.tokenId)}">${t("btn_view_live_queue")}</button>`
            : `<button type="button" class="btn-primary btn-wireframe-shaded" data-open-book="1">${t("patient_tab_book")}</button>`}
          ${canCancel
            ? `<button type="button" class="btn-apt-cancel" style="width: 100%; background: rgba(255,255,255,0.65);" data-cancel-id="${escapeHtml(upcoming.id)}">${t("btn_cancel_appointment")}</button>`
            : ""}
        </div>
      `;
    } else {
      dashboardUpcomingBox.innerHTML = `
        <div>
          <span class="doctor-avail-pill available" style="margin-bottom: 12px;">${t("badge_in_person")}</span>
          <h3 class="bento-upcoming-card-title" style="margin-bottom: 6px;">${t("book_heading")}</h3>
          <p style="font-size: 0.86rem; opacity: 0.88; line-height: 1.45;">${t("no_active_upcoming")}</p>
        </div>
        <button type="button" class="btn-primary btn-wireframe-shaded" data-open-book="1">
          <span class="material-symbols-outlined" style="font-size: 18px;" aria-hidden="true">calendar_add_on</span>
          <span>${t("patient_tab_book")}</span>
        </button>
      `;
    }
  }

  if (dashboardDoctorsList) {
    const qState = window.QueueService.getQueueState();
    const doctors = getUniqueClinicDoctors();
    dashboardDoctorsList.innerHTML = doctors.map((d, idx) => {
      const availKey = idx === 0 ? (qState.doctor_availability || "available") : "available";
      const pill = window.ClinicUI ? window.ClinicUI.renderDoctorAvailabilityHtml(availKey) : `<span>${escapeHtml(availKey)}</span>`;
      const deptStr = t(d.departmentKey);
      const roomStr = d.room === "Room 1" ? t("room_name") : d.room;
      return `
        <button type="button" class="bento-doctor-row" style="width: 100%; text-align: left;" data-select-dept="${escapeHtml(d.departmentKey)}">
          <div>
            <div class="suite-doctor-name">${escapeHtml(d.name)}</div>
            <div class="suite-doctor-meta">${escapeHtml(deptStr)} • ${escapeHtml(roomStr)}</div>
          </div>
          ${pill}
        </button>
      `;
    }).join("");
  }

  if (dashboardRecentHistoryList) {
    const recent = mine.slice(0, 3);
    if (recent.length === 0) {
      dashboardRecentHistoryList.innerHTML = `<div class="appointments-empty-box">${t("history_empty")}</div>`;
    } else {
      dashboardRecentHistoryList.innerHTML = recent.map((apt) => {
        const liveInfo = (apt.inTodayQueue && apt.status !== "cancelled") ? window.QueueService.getTokenQueueInfo(apt.tokenId) : null;
        const st = liveInfo ? liveInfo.status : (apt.status || "confirmed");
        const pill = window.ClinicUI ? window.ClinicUI.renderStatusBadgeHtml(st) : `<span>${escapeHtml(st)}</span>`;
        return `
          <div class="timeline-row">
            <div class="timeline-row-left">
              <span class="timeline-token-id">#${escapeHtml(apt.tokenId)}</span>
              <div>
                <div class="timeline-row-title">${escapeHtml(t(apt.departmentKey))} — ${escapeHtml(apt.visitorName)}</div>
                <div class="timeline-row-sub">${escapeHtml(apt.date)} • ${escapeHtml(t(apt.timeSlotKey))} • ${escapeHtml(apt.doctorName || "Dr. Arvind Sharma")}</div>
              </div>
            </div>
            ${pill}
          </div>
        `;
      }).join("");
    }
  }
}

function renderLiveQueueTimeline(targetTokenId) {
  if (!liveQueueTimelineList || !window.QueueService) return;
  const qState = window.QueueService.getQueueState();
  const activeRows = (qState.tokens || []).filter(tok =>
    tok.status === "in_consultation" || tok.status === "calling" || tok.status === "waiting"
  ).slice(0, 8);

  if (timelineActiveCount) {
    timelineActiveCount.textContent = String(activeRows.length);
  }

  const timelineHtml = activeRows.map((tok) => {
    const isSelf = tok.token_id === targetTokenId;
    const badgeHtml = window.ClinicUI ? window.ClinicUI.renderStatusBadgeHtml(tok.status) : `<span>${escapeHtml(tok.status)}</span>`;
    const deptLabel = tok.departmentKey ? t(tok.departmentKey) : t("dept_general");
    return `
      <div class="timeline-row ${isSelf ? "is-you" : ""}" data-motion-key="${escapeHtml(tok.token_id)}" data-motion-status="${escapeHtml(tok.status)}">
        <div class="timeline-row-left">
          <span class="timeline-token-id">#${escapeHtml(tok.token_id)}</span>
          <div>
            <div class="timeline-row-title">${isSelf ? `${escapeHtml(tok.visitorName || "Patient")} (${t("progress_step_turn")})` : escapeHtml(tok.visitorName || `Token #${tok.token_id}`)}</div>
            <div class="timeline-row-sub">${escapeHtml(deptLabel)}</div>
          </div>
        </div>
        ${badgeHtml}
      </div>
    `;
  }).join("");
  if(window.ClinicMotion)window.ClinicMotion.renderRows(liveQueueTimelineList,timelineHtml);else liveQueueTimelineList.innerHTML=timelineHtml;

  if (statusRoomDirectionsCard) {
    const doc = window.QueueService.getDoctorInfo("dept_general");
    const roomStr = doc.room === "Room 1" ? t("room_name") : doc.room;
    statusRoomDirectionsCard.innerHTML = `
      <div class="directions-box-title">🩺 ${escapeHtml(doc.name)}</div>
      <div class="directions-box-desc" style="margin-bottom: 6px;">${escapeHtml(doc.credentials)}</div>
      <div class="directions-box-desc"><strong>${escapeHtml(t("consultation_room_label", { room: roomStr }))}</strong> • ${escapeHtml(doc.shiftHours)}</div>
    `;
  }
}

function renderSpecialistGrid() {
  if (!specialistCardsGrid || !window.QueueService || !window.QueueService.CLINIC_DOCTORS) return;
  const currentDept = bookDepartment ? bookDepartment.value : "dept_general";
  const qState = window.QueueService.getQueueState();
  const entries = [
    { dept: "dept_general", doc: window.QueueService.CLINIC_DOCTORS.dept_general },
    { dept: "dept_dental", doc: window.QueueService.CLINIC_DOCTORS.dept_dental },
    { dept: "dept_pediatrics", doc: window.QueueService.CLINIC_DOCTORS.dept_pediatrics },
    { dept: "dept_followup", doc: window.QueueService.CLINIC_DOCTORS.dept_followup }
  ];

  if (specialistFilterChips) {
    specialistFilterChips.querySelectorAll("[data-spec-filter]").forEach((chip) => {
      chip.classList.toggle("active", chip.getAttribute("data-spec-filter") === activeSpecialistFilter);
    });
  }

  const visible = entries.filter(e => activeSpecialistFilter === "all" || e.dept === activeSpecialistFilter);
  const specialistHtml = visible.map(({ dept, doc }) => {
    const isSelected = dept === currentDept;
    const availKey = doc.id === "doc-01" ? (qState.doctor_availability || "available") : "available";
    const availHtml = window.ClinicUI ? window.ClinicUI.renderDoctorAvailabilityHtml(availKey) : `<span>${escapeHtml(availKey)}</span>`;
    const roomStr = doc.room === "Room 1" ? t("room_name") : doc.room;
    return `
      <button type="button" class="specialist-card ${isSelected ? "selected" : ""}" data-motion-key="${escapeHtml(dept)}" data-select-dept="${escapeHtml(dept)}" aria-pressed="${isSelected}">
        <div>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 8px; flex-wrap: wrap;">
            ${availHtml}<span class="clinic-selection-tick" aria-hidden="true">✓</span>
          </div>
          <div class="suite-doctor-name" style="font-size: 1rem;">${escapeHtml(doc.name)}</div>
          <div class="suite-doctor-meta">${escapeHtml(t(dept))} • ${escapeHtml(roomStr)}</div>
        </div>
        <div style="font-size: 0.8rem; font-weight: 700; color: var(--brand-primary-container);">
          ${escapeHtml(t("select_book_btn"))} →
        </div>
      </button>
    `;
  }).join("");
  if(window.ClinicMotion)window.ClinicMotion.renderRows(specialistCardsGrid,specialistHtml);else specialistCardsGrid.innerHTML=specialistHtml;
}

function syncSlotPillsUI() {
  if (!bookTimeSlot || !window.QueueService) return;
  const selectedSlot = bookTimeSlot.value;
  const selectedDate = (bookDate && bookDate.value) || window.QueueService.getTodayDateISO();
  const occupied = (currentUser && currentUser.email)
    ? new Set(window.QueueService.getSlotAvailability(selectedDate, currentUser.email).bookedSlotsForUser)
    : new Set();

  [morningSlotPills, afternoonSlotPills].forEach((group) => {
    if (!group) return;
    group.querySelectorAll("[data-slot-value]").forEach((btn) => {
      const val = btn.getAttribute("data-slot-value");
      btn.disabled = occupied.has(val);
      btn.classList.toggle("active", val === selectedSlot && !btn.disabled);
      btn.textContent = t(val);
    });
  });
}

function updateBookingSummaryCard() {
  if (!window.QueueService) return;
  const deptKey = bookDepartment ? bookDepartment.value : "dept_general";
  const doc = window.QueueService.getDoctorInfo(deptKey);
  const roomStr = doc.room === "Room 1" ? t("room_name") : doc.room;
  if (summaryDoctorName) summaryDoctorName.textContent = doc.name;
  if (summaryDepartmentLabel) summaryDepartmentLabel.textContent = `${t(deptKey)} • ${roomStr}`;
  if (summaryDateText && bookDate) summaryDateText.textContent = bookDate.value || window.QueueService.getTodayDateISO();
  if (summaryTimeText && bookTimeSlot) summaryTimeText.textContent = t(bookTimeSlot.value || "slot_0930");
  window.ClinicMotion?.updateBooking();
}

function renderPatientHistoryView() {
  if (!patientHistoryTableBody || !currentUser || currentUser.role !== "patient") return;
  const mine = getPatientOwnAppointments();

  let completed = 0;
  let activeNext = null;
  const enriched = mine.map((apt) => {
    const liveInfo = (apt.inTodayQueue && apt.status !== "cancelled") ? window.QueueService.getTokenQueueInfo(apt.tokenId) : null;
    const effStatus = liveInfo ? liveInfo.status : (apt.status || "confirmed");
    if (effStatus === "completed") completed++;
    if (!activeNext && (effStatus === "waiting" || effStatus === "confirmed" || effStatus === "in_consultation")) {
      activeNext = apt;
    }
    return { apt, liveInfo, effStatus };
  });

  if (histTotalCount) histTotalCount.textContent = String(mine.length);
  if (histCompletedCount) histCompletedCount.textContent = String(completed);
  if (histNextVisitLabel) histNextVisitLabel.textContent = activeNext ? `#${activeNext.tokenId} (${t(activeNext.timeSlotKey)})` : "—";

  if (patientHistoryFilters) {
    patientHistoryFilters.querySelectorAll("[data-hist-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-hist-filter") === activePatientHistoryFilter);
    });
  }

  const q = activePatientHistorySearch.trim().toLowerCase();
  const filtered = enriched.filter(({ apt, effStatus }) => {
    if (activePatientHistoryFilter === "waiting") {
      if (effStatus !== "waiting" && effStatus !== "confirmed" && effStatus !== "in_consultation") return false;
    } else if (activePatientHistoryFilter !== "all" && effStatus !== activePatientHistoryFilter) {
      return false;
    }
    if (q) {
      const hay = `${apt.tokenId} ${apt.id} ${apt.visitorName} ${apt.doctorName || ""} ${t(apt.departmentKey)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  patientHistoryTableBody.innerHTML = "";
  if (filtered.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `<td colspan="4" class="table-empty-cell">${t("history_empty")}</td>`;
    patientHistoryTableBody.appendChild(emptyRow);
    return;
  }

  filtered.forEach(({ apt, liveInfo, effStatus }) => {
    const tr = document.createElement("tr");
    const badgeHtml = window.ClinicUI ? window.ClinicUI.renderStatusBadgeHtml(effStatus) : `<span>${escapeHtml(effStatus)}</span>`;
    const canCancel = effStatus === "waiting" || effStatus === "confirmed";
    tr.innerHTML = `
      <td>
        <div class="tabular-nums" style="font-weight: 700;">${escapeHtml(apt.date)}</div>
        <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(t(apt.timeSlotKey))} • #${escapeHtml(apt.tokenId)}</div>
      </td>
      <td>
        <div style="font-weight: 600;">${escapeHtml(apt.doctorName || "Dr. Arvind Sharma")}</div>
        <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHtml(t(apt.departmentKey))} (${escapeHtml(apt.visitorName)})</div>
      </td>
      <td>${badgeHtml}</td>
      <td class="col-action">
        <div class="table-actions-group">
          ${liveInfo ? `<button type="button" class="btn-table-action" data-track-token="${escapeHtml(apt.tokenId)}">${t("btn_view_live_queue")}</button>` : ""}
          <button type="button" class="btn-table-action" data-book-again-dept="${escapeHtml(apt.departmentKey)}">${t("btn_book_again")}</button>
          ${canCancel ? `<button type="button" class="btn-table-danger" data-cancel-id="${escapeHtml(apt.id)}">${t("btn_cancel_apt")}</button>` : ""}
        </div>
      </td>
    `;
    patientHistoryTableBody.appendChild(tr);
  });
}

function renderPatientProfileView() {
  if (!currentUser || currentUser.role !== "patient") return;
  if (profileAccountEmail) profileAccountEmail.textContent = currentUser.email;
  if (profileAccountBadge) profileAccountBadge.textContent = t("patient_access_banner");
  if (largeTextToggle && window.ThemeManager && window.ThemeManager.getLargeTextEnabled) {
    largeTextToggle.checked = window.ThemeManager.getLargeTextEnabled();
  }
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
  setActivePatientNavAndSubview("track", patientLookupSubView);
  clearPatientError();
  tokenInput.value = "";
  currentActiveToken = null;
  sessionStorage.removeItem("clinic_current_token");
  renderPilotTokensBanner();
  renderPatientDashboardBento();
  renderRoleFilteredSidebar(currentUser);
  renderRoleFilteredFooter(currentUser);
}

function showPatientStatusView(tokenId) {
  setActivePatientNavAndSubview("track", patientStatusSubView);
  currentActiveToken = tokenId;
  sessionStorage.setItem("clinic_current_token", tokenId);

  renderPatientStatus();
  renderRoleFilteredSidebar(currentUser);
  renderRoleFilteredFooter(currentUser);
}

function renderPatientProgressBar(activeStep, isCalling, status) {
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
    progressStatusText.textContent = t(`status_${status}`);
    progressStatusText.className = "progress-status-text";
  } else if (isCalling) {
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

  renderPatientProgressBar(info.progressStep, info.isYourTurn, info.status);

  const tokenHtml = `<strong id="approachingTokenDisplay" class="approaching-token-strong">${info.tokenId}</strong>`;
  const viewTurnSpan = viewTurnStatusBtn.querySelector("span:first-child");

  const terminal = ["completed", "cancelled", "no_show"].includes(info.status);
  const modalRoom = approachingRoomDisplay && approachingRoomDisplay.closest(".room-highlight-box");
  const modalIcon = turnApproachingModal.querySelector(".approaching-icon");
  const modalBadge = turnApproachingModal.querySelector(".section-badge");
  if (modalBadge) {
    modalBadge.removeAttribute("data-i18n");
    modalBadge.textContent = t("turn_modal_heading");
  }
  if (modalRoom) modalRoom.style.display = terminal ? "none" : "";
  if (statusRoomDirectionsCard) statusRoomDirectionsCard.style.display = terminal ? "none" : "";
  if (modalIcon) modalIcon.textContent = terminal ? (info.status === "completed" ? "✓" : "ℹ") : (info.isYourTurn ? "🎉" : "🔔");
  if (approachingViewTitle) approachingViewTitle.removeAttribute("data-i18n");
  if (viewTurnSpan) viewTurnSpan.removeAttribute("data-i18n");
  if (terminal) {
    inlineTurnAlert.className = "inline-turn-alert";
    turnAlertTitle.textContent = info.statusLabel;
    turnAlertMsg.textContent = info.note || info.statusLabel;
    if (approachingViewTitle) approachingViewTitle.textContent = info.statusLabel;
    if (approachingViewDesc) approachingViewDesc.textContent = `#${info.tokenId} — ${info.note || info.statusLabel}`;
    if (viewTurnSpan) viewTurnSpan.textContent = t("btn_view_turn");
  } else if (info.isYourTurn) {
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

  if (approachingRoomDisplay) approachingRoomDisplay.textContent = terminal ? "" : t("consultation_room_label", { room: info.room });
  renderLiveQueueTimeline(info.tokenId);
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
  if (cancelReasonPillsRow) {
    cancelReasonPillsRow.querySelectorAll(".reason-pill-chip").forEach((chip) => chip.classList.remove("selected"));
  }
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
    renderPatientDashboardBento();
    renderSpecialistGrid();
    syncSlotPillsUI();
    updateBookingSummaryCard();
    renderPatientHistoryView();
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
    window.ClinicMotion?.bookingSuccess();
    renderMyAppointments();
    renderPatientDashboardBento();
    syncSlotPillsUI();
    updateBookingSummaryCard();
    renderPatientHistoryView();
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

  if (recSuitesDoctorList) {
    const doctors = getUniqueClinicDoctors();
    recSuitesDoctorList.innerHTML = doctors.map((d, idx) => {
      const status = idx === 0 ? m.doctorAvailability : "available";
      const availHtml = window.ClinicUI
        ? window.ClinicUI.renderDoctorAvailabilityHtml(status)
        : `<span>${escapeHtml(status)}</span>`;
      const deptStr = t(d.departmentKey);
      const roomStr = d.room === "Room 1" ? t("room_name") : d.room;
      return `
        <div class="suite-doctor-row">
          <div>
            <div class="suite-doctor-name">${escapeHtml(d.name)}</div>
            <div class="suite-doctor-meta">${escapeHtml(roomStr)} • ${escapeHtml(deptStr)}</div>
          </div>
          ${availHtml}
        </div>
      `;
    }).join("");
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

  const queueRows = document.createDocumentFragment();
  if (filteredRows.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `
      <td colspan="4" class="table-empty-cell">
        ${t("empty_queue_msg")}
      </td>
    `;
    queueRows.appendChild(emptyRow);
    if(window.ClinicMotion)window.ClinicMotion.renderRows(queueTableBody,queueRows);else queueTableBody.replaceChildren(queueRows);
    return;
  }

  filteredRows.forEach((item) => {
    const row = document.createElement("tr");
    row.dataset.motionKey=String(item.appointmentId || item.tokenId);
    row.dataset.motionStatus=String(item.status);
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
    queueRows.appendChild(row);
  });
  if(window.ClinicMotion)window.ClinicMotion.renderRows(queueTableBody,queueRows);else queueTableBody.replaceChildren(queueRows);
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
    patientLoginSubmitBtn.setAttribute("aria-busy","true");

    pendingLandingIntent = readLandingIntent() || pendingLandingIntent;
    clearRouteQueryParams();
    await window.FirebaseBridge.loginPatient(identifier, password);
  } catch (err) {
    patientAuthErrorAlert.textContent = err.i18nKey ? t(err.i18nKey) : (err.message || t("err_invalid_patient"));
    patientAuthErrorAlert.classList.add("visible");
  } finally {
    patientLoginSubmitBtn.innerHTML = `<span data-i18n="btn_patient_signin">${t("btn_patient_signin")}</span><span class="btn-arrow" aria-hidden="true">→</span>`;
    patientLoginSubmitBtn.disabled = false;
    patientLoginSubmitBtn.removeAttribute("aria-busy");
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
    loginSubmitBtn.setAttribute("aria-busy","true");

    pendingLandingIntent = null;
    clearRouteQueryParams();
    const result = await window.FirebaseBridge.loginReceptionist(email, password);
    showReceptionAlert(t("alert_welcome_staff", { email: result.user.email }));
  } catch (err) {
    authErrorAlert.textContent = err.i18nKey ? t(err.i18nKey) : (err.message || t("err_invalid_staff"));
    authErrorAlert.classList.add("visible");
  } finally {
    loginSubmitBtn.innerHTML = `<span data-i18n="btn_staff_signin">${t("btn_staff_signin")}</span><span class="btn-arrow" aria-hidden="true">→</span>`;
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.removeAttribute("aria-busy");
  }
}

async function handleGlobalLogout() {
  try {
    pendingLandingIntent = null;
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
      renderPatientDashboardBento();
      renderSpecialistGrid();
      syncSlotPillsUI();
      updateBookingSummaryCard();
      renderPatientHistoryView();
      renderPatientProfileView();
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

  showGuestEntry();
  updateLiveHeaderTicker();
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
      } else if (action === "patient-history") {
        switchPatientDeskMode("history");
      } else if (action === "patient-profile") {
        switchPatientDeskMode("profile");
      } else if (action === "rec-overview") {
        if (window.scrollTo) window.scrollTo({ top: 0, behavior: "smooth" });
      }
      if (window.ClinicLayout && window.ClinicLayout.closeSidebarDrawer) {
        window.ClinicLayout.closeSidebarDrawer();
      }
    });
  }

  if (sidebarCtaContainer) {
    sidebarCtaContainer.addEventListener("click", (e) => {
      const cta = e.target.closest("[data-sidebar-cta]");
      if (!cta) return;
      const mode = cta.getAttribute("data-sidebar-cta");
      if (mode === "book") {
        switchPatientDeskMode("book");
      } else if (mode === "call-next") {
        callTokenAndSync(null);
      }
      if (window.ClinicLayout && window.ClinicLayout.closeSidebarDrawer) {
        window.ClinicLayout.closeSidebarDrawer();
      }
    });
  }

  [
    [togglePatientPwBtn, patientLoginPasswordInput],
    [toggleStaffPwBtn, staffPasswordInput]
  ].forEach(([btn, input]) => {
    if (!btn || !input) return;
    btn.addEventListener("click", () => {
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      const iconSpan = btn.querySelector(".material-symbols-outlined");
      if (iconSpan) iconSpan.textContent = reveal ? "visibility_off" : "visibility";
    });
  });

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
  if (patientNavHistoryBtn) {
    patientNavHistoryBtn.addEventListener("click", () => switchPatientDeskMode("history"));
  }
  if (patientNavProfileBtn) {
    patientNavProfileBtn.addEventListener("click", () => switchPatientDeskMode("profile"));
  }
  if (viewAllHistoryDashBtn) {
    viewAllHistoryDashBtn.addEventListener("click", () => switchPatientDeskMode("history"));
  }
  if (quickBookLinkBtn) {
    quickBookLinkBtn.addEventListener("click", () => switchPatientDeskMode("book"));
  }
  if (bookDepartment) {
    bookDepartment.addEventListener("change", () => {
      renderDoctorBanner();
      renderSpecialistGrid();
      updateBookingSummaryCard();
    });
  }
  if (bookDate) {
    bookDate.addEventListener("change", () => {
      syncSlotPillsUI();
      updateBookingSummaryCard();
    });
  }
  if (bookTimeSlot) {
    bookTimeSlot.addEventListener("change", () => {
      syncSlotPillsUI();
      updateBookingSummaryCard();
    });
  }

  [morningSlotPills, afternoonSlotPills].forEach((group) => {
    if (!group || !bookTimeSlot) return;
    group.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-slot-value]");
      if (!btn || btn.disabled) return;
      bookTimeSlot.value = btn.getAttribute("data-slot-value");
      syncSlotPillsUI();
      updateBookingSummaryCard();
    });
  });

  if (specialistFilterChips) {
    specialistFilterChips.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-spec-filter]");
      if (!chip) return;
      activeSpecialistFilter = chip.getAttribute("data-spec-filter") || "all";
      renderSpecialistGrid();
    });
  }

  if (specialistCardsGrid && bookDepartment) {
    specialistCardsGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-select-dept]");
      if (!card) return;
      bookDepartment.value = card.getAttribute("data-select-dept");
      renderDoctorBanner();
      renderSpecialistGrid();
      updateBookingSummaryCard();
    });
  }

  if (dashboardUpcomingBox) {
    dashboardUpcomingBox.addEventListener("click", (e) => {
      const trackBtn = e.target.closest("[data-track-token]");
      if (trackBtn) {
        showPatientStatusView(trackBtn.getAttribute("data-track-token"));
        return;
      }
      if (e.target.closest("[data-open-book]")) {
        switchPatientDeskMode("book");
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

  if (dashboardDoctorsList && bookDepartment) {
    dashboardDoctorsList.addEventListener("click", (e) => {
      const docRow = e.target.closest("[data-select-dept]");
      if (!docRow) return;
      bookDepartment.value = docRow.getAttribute("data-select-dept");
      switchPatientDeskMode("book");
    });
  }

  if (patientHistoryFilters) {
    patientHistoryFilters.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-hist-filter]");
      if (!chip) return;
      activePatientHistoryFilter = chip.getAttribute("data-hist-filter") || "all";
      renderPatientHistoryView();
    });
  }

  if (patientHistorySearch) {
    patientHistorySearch.addEventListener("input", () => {
      activePatientHistorySearch = patientHistorySearch.value || "";
      renderPatientHistoryView();
    });
  }

  if (patientHistoryTableBody) {
    patientHistoryTableBody.addEventListener("click", (e) => {
      const trackBtn = e.target.closest("[data-track-token]");
      if (trackBtn) {
        showPatientStatusView(trackBtn.getAttribute("data-track-token"));
        return;
      }
      const againBtn = e.target.closest("[data-book-again-dept]");
      if (againBtn && bookDepartment) {
        bookDepartment.value = againBtn.getAttribute("data-book-again-dept");
        switchPatientDeskMode("book");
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

  if (largeTextToggle && window.ThemeManager && window.ThemeManager.setLargeTextEnabled) {
    largeTextToggle.addEventListener("change", () => {
      window.ThemeManager.setLargeTextEnabled(largeTextToggle.checked);
    });
  }

  if (cancelReasonPillsRow) {
    cancelReasonPillsRow.addEventListener("click", (e) => {
      const chip = e.target.closest(".reason-pill-chip");
      if (!chip) return;
      const val = chip.getAttribute("data-reason-val") || "";
      const wasSelected = chip.classList.contains("selected");
      cancelReasonPillsRow.querySelectorAll(".reason-pill-chip").forEach((c) => c.classList.remove("selected"));
      if (wasSelected) {
        if (cancelReasonSelect) cancelReasonSelect.value = "";
      } else {
        chip.classList.add("selected");
        if (cancelReasonSelect) cancelReasonSelect.value = val;
      }
    });
  }
  if (cancelReasonSelect && cancelReasonPillsRow) {
    cancelReasonSelect.addEventListener("change", () => {
      const v = cancelReasonSelect.value;
      cancelReasonPillsRow.querySelectorAll(".reason-pill-chip").forEach((c) => {
        c.classList.toggle("selected", c.getAttribute("data-reason-val") === v);
      });
    });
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
    if(refreshBtn.getAttribute("aria-busy")==="true")return;
    refreshBtn.setAttribute("aria-busy","true");
    refreshBtn.innerHTML = `<span class="clinic-refresh-icon" aria-hidden="true">↻</span> <span>${t("btn_checking")}</span>`;
    setTimeout(() => {
      try {
        renderPatientStatus();
        updateLiveHeaderTicker();
      } finally {
        refreshBtn.innerHTML = `<span class="clinic-refresh-icon" aria-hidden="true">↻</span> <span data-i18n="btn_refresh_queue">${t("btn_refresh_queue")}</span>`;
        refreshBtn.removeAttribute("aria-busy");
      }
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
  function refreshAllPatientViews() {
    renderDoctorBanner();
    renderPilotTokensBanner();
    renderMyAppointments();
    renderPatientDashboardBento();
    renderSpecialistGrid();
    syncSlotPillsUI();
    renderPatientHistoryView();
    if (currentActiveToken) renderPatientStatus();
  }

  window.addEventListener("clinic_queue_updated", () => {
    updateLiveHeaderTicker();
    if (currentUser && currentUser.role === "receptionist") {
      renderReceptionDashboard();
    }
    if (currentUser && currentUser.role === "patient") {
      refreshAllPatientViews();
    }
  });

  window.addEventListener("clinic_appointments_updated", () => {
    if (currentUser && currentUser.role === "patient") {
      refreshAllPatientViews();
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
        refreshAllPatientViews();
      }
    }
  });

  // Detect direct URL hash tampering
  window.addEventListener("hashchange", () => {
    if (!currentUser && window.location.hash.startsWith("#care-") && document.body.classList.contains("public-home")) return;
    handleAuthChange(currentUser);
  });

  // 9. Initialize Firebase & Attach Auth Observer
  if (window.FirebaseBridge) {
    window.FirebaseBridge.initializeFirebase().then(() => {
      window.FirebaseBridge.observeAuthState(handleAuthChange);
    });
  }
});
