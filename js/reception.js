/**
 * Clinic Queue Tracking System - Feature 3: Receptionist Dashboard
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Enforces Receptionist-only authentication on reception.html.
 * Supports 11 Indian regional languages via window.I18n.
 * Displays current token, next token, waiting tokens list.
 * Advances queue when "Call Patient" or "Update Queue" is triggered.
 */

function recT(key, params) {
  if (typeof window !== "undefined" && window.I18n) {
    return window.I18n.t(key, params);
  }
  return key;
}

// 1. DOM Elements
const authModal = document.getElementById("authModal");
const receptionAccessDeniedModal = document.getElementById("receptionAccessDeniedModal");
const recDeniedDesc = document.getElementById("recDeniedDesc");
const recDeniedSignOutBtn = document.getElementById("recDeniedSignOutBtn");

const staffLoginForm = document.getElementById("staffLoginForm");
const staffEmailInput = document.getElementById("staffEmail");
const staffPasswordInput = document.getElementById("staffPassword");
const authErrorAlert = document.getElementById("authErrorAlert");
const autofillDemoBtn = document.getElementById("autofillDemoBtn");
const staffUserEmail = document.getElementById("staffUserEmail");
const signOutBtn = document.getElementById("signOutBtn");
const headerServingText = document.getElementById("headerServingText");

const rcCurrentToken = document.getElementById("rcCurrentToken");
const rcNextToken = document.getElementById("rcNextToken");
const rcTotalWaiting = document.getElementById("rcTotalWaiting");
const rcWaitingBadge = document.getElementById("rcWaitingBadge");
const queueTableBody = document.getElementById("queueTableBody");
const receptionAlert = document.getElementById("receptionAlert");

const updateQueueBtn = document.getElementById("updateQueueBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");

// 2. Authentication State Management
let currentStaffUser = null;

function updateRecHeaderServing() {
  if (!headerServingText || !window.QueueService) return;
  const state = window.QueueService.getQueueState();
  headerServingText.textContent = recT("header_serving_now", { token: state.current_token || "021" });
}

function handleAuthChange(user) {
  currentStaffUser = user;
  updateRecHeaderServing();

  if (!user) {
    authModal.classList.add("visible");
    if (receptionAccessDeniedModal) receptionAccessDeniedModal.classList.remove("visible");
    staffUserEmail.textContent = recT("not_logged_in");
    signOutBtn.style.display = "none";
    return;
  }

  if (user.role !== "receptionist") {
    authModal.classList.remove("visible");
    if (receptionAccessDeniedModal) {
      recDeniedDesc.textContent = recT("denied_desc_reception", { email: user.email });
      receptionAccessDeniedModal.classList.add("visible");
    }
    staffUserEmail.textContent = recT("denied_title_reception");
    signOutBtn.style.display = "none";
    return;
  }

  authModal.classList.remove("visible");
  if (receptionAccessDeniedModal) receptionAccessDeniedModal.classList.remove("visible");
  staffUserEmail.textContent = user.email;
  signOutBtn.style.display = "inline-block";
  renderDashboard();
}

function showDashboardAlert(message, type = "success") {
  receptionAlert.textContent = message;
  receptionAlert.className = `alert-box visible ${type === "success" ? "status-pill calling" : "alert-error"}`;
  setTimeout(() => {
    receptionAlert.classList.remove("visible");
  }, 4000);
}

function renderDashboard() {
  updateRecHeaderServing();
  if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;

  const state = window.QueueService.getQueueState();

  rcCurrentToken.textContent = state.current_token || "---";
  rcNextToken.textContent = (!state.next_token || state.next_token === "None") ? recT("value_none") : state.next_token;
  rcTotalWaiting.textContent = String(state.total_waiting).padStart(2, "0");
  rcWaitingBadge.textContent = recT("waiting_count_badge", { count: state.total_waiting });

  queueTableBody.innerHTML = "";

  const waitingTokens = state.tokens.filter(tItem => tItem.status === "waiting");

  if (waitingTokens.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `
      <td colspan="3" class="table-empty-cell">
        ${recT("empty_queue_msg")}
      </td>
    `;
    queueTableBody.appendChild(emptyRow);
    return;
  }

  waitingTokens.forEach((token) => {
    const isNext = token.token_id === state.next_token;
    const row = document.createElement("tr");
    const aptBadge = token.isAppointment
      ? `<div><span class="table-apt-tag">${recT("apt_badge_tag", { slot: recT(token.timeSlotKey || "slot_1000") })}</span></div>`
      : "";
    row.innerHTML = `
      <td>
        <span class="token-cell-number">${token.token_id}</span>
        ${aptBadge}
      </td>
      <td>
        <span class="status-pill ${isNext ? "next" : "waiting"}" style="margin-top: 0;">
          <span class="status-dot"></span>
          ${isNext ? recT("status_next_in_line") : recT("status_waiting")}
        </span>
      </td>
      <td style="text-align: right;">
        <button type="button" class="btn-call-patient" data-token="${token.token_id}">
          <span>${recT("btn_call_patient")}</span>
          <span aria-hidden="true">→</span>
        </button>
      </td>
    `;
    queueTableBody.appendChild(row);
  });
}

// 3. Event Listeners
staffLoginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authErrorAlert.textContent = "";
  authErrorAlert.classList.remove("visible");

  const email = staffEmailInput.value.trim();
  const password = staffPasswordInput.value.trim();

  if (!email || !password) {
    authErrorAlert.textContent = recT("err_enter_staff_creds");
    authErrorAlert.classList.add("visible");
    return;
  }

  try {
    const result = await window.FirebaseBridge.loginReceptionist(email, password);
    handleAuthChange(result.user);
  } catch (err) {
    authErrorAlert.textContent = err.i18nKey ? recT(err.i18nKey) : (err.message || recT("err_invalid_staff"));
    authErrorAlert.classList.add("visible");
  }
});

autofillDemoBtn.addEventListener("click", () => {
  staffEmailInput.value = "reception@clinic.com";
  staffPasswordInput.value = "clinic123";
  authErrorAlert.classList.remove("visible");
});

signOutBtn.addEventListener("click", async () => {
  await window.FirebaseBridge.logout();
});

if (recDeniedSignOutBtn) {
  recDeniedSignOutBtn.addEventListener("click", async () => {
    await window.FirebaseBridge.logout();
  });
}

queueTableBody.addEventListener("click", (e) => {
  if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;
  const callBtn = e.target.closest(".btn-call-patient");
  if (!callBtn) return;

  const tokenId = callBtn.getAttribute("data-token");
  if (!tokenId) return;

  const result = window.QueueService.callPatient(tokenId);
  if (result.success) {
    const msg = recT("alert_calling_token", { token: result.calledToken });
    showDashboardAlert(msg);
    if (window.ClinicToast) window.ClinicToast.show(msg, "success");
    renderDashboard();
  } else {
    showDashboardAlert(result.error, "error");
    if (window.ClinicToast) window.ClinicToast.show(result.error, "error");
  }
});

updateQueueBtn.addEventListener("click", () => {
  if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;
  const result = window.QueueService.callPatient();
  if (result.success) {
    const msg = recT("alert_calling_token", { token: result.calledToken });
    showDashboardAlert(msg);
    if (window.ClinicToast) window.ClinicToast.show(msg, "success");
    renderDashboard();
  } else {
    showDashboardAlert(result.error, "error");
    if (window.ClinicToast) window.ClinicToast.show(result.error, "error");
  }
});

resetDemoBtn.addEventListener("click", () => {
  if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;
  if (confirm(recT("confirm_reset_demo"))) {
    window.QueueService.resetQueueState();
    const resetMsg = recT("alert_reset_demo");
    showDashboardAlert(resetMsg);
    if (window.ClinicToast) window.ClinicToast.show(resetMsg, "info");
    renderDashboard();
  }
});

window.addEventListener("storage", (e) => {
  if (e.key === "clinic_queue_state" && currentStaffUser && currentStaffUser.role === "receptionist") {
    renderDashboard();
  }
});

document.addEventListener("DOMContentLoaded", async () => {
  if (window.I18n) {
    window.I18n.initLanguageControls();
    window.I18n.onLanguageChange(() => {
      handleAuthChange(currentStaffUser);
    });
  }

  if (window.FirebaseBridge) {
    await window.FirebaseBridge.initializeFirebase();
    window.FirebaseBridge.observeAuthState(handleAuthChange);
  }
});
