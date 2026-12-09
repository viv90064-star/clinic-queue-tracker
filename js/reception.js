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

const cancelConfirmModal = document.getElementById("cancelConfirmModal");
const cancelModalDetails = document.getElementById("cancelModalDetails");
const cancelModalErrorAlert = document.getElementById("cancelModalErrorAlert");
const cancelReasonPillsRow = document.getElementById("cancelReasonPillsRow");
const cancelReasonSelect = document.getElementById("cancelReasonSelect");
const cancelCustomReasonInput = document.getElementById("cancelCustomReasonInput");
const keepAppointmentBtn = document.getElementById("keepAppointmentBtn");
const confirmCancelSubmitBtn = document.getElementById("confirmCancelSubmitBtn");

let activeFilterStatus = "all";
let activeSearchQuery = "";
let pendingCancelCtx = null;
let isCancelling = false;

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
  receptionAlert.className = `alert-box visible ${type === "success" ? "alert-success" : "alert-error"}`;
  setTimeout(() => {
    receptionAlert.classList.remove("visible");
  }, 4000);
}

function escRec(str) {
  return window.ClinicUI ? window.ClinicUI.escapeHtml(str) : String(str || "");
}

function renderDashboard() {
  updateRecHeaderServing();
  if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;

  const snap = window.QueueService.getAdministrativeSnapshot();
  const m = snap.metrics;

  rcCurrentToken.textContent = (!m.currentToken || m.currentToken === "None") ? recT("value_none") : m.currentToken;
  rcNextToken.textContent = (!m.nextToken || m.nextToken === "None") ? recT("value_none") : m.nextToken;
  rcTotalWaiting.textContent = String(m.waitingCount).padStart(2, "0");
  rcWaitingBadge.textContent = recT("waiting_count_badge", { count: m.waitingCount });

  if (rcTodayRegistered) rcTodayRegistered.textContent = String(m.totalRegisteredToday).padStart(2, "0");
  if (rcCompletedCount) rcCompletedCount.textContent = String(m.completedCount).padStart(2, "0");
  if (rcCancelledCount) rcCancelledCount.textContent = String(m.cancelledCount).padStart(2, "0");
  if (rcAvgWait) rcAvgWait.textContent = `${m.avgWaitMins}m`;

  if (recDoctorName) recDoctorName.textContent = snap.doctor.name;
  if (recDoctorRoomMeta) {
    const roomStr = snap.doctor.room === "Room 1" ? recT("room_name") : snap.doctor.room;
    recDoctorRoomMeta.textContent = `${snap.doctor.credentials} • ${roomStr}`;
  }
  if (doctorAvailabilitySelect && doctorAvailabilitySelect.value !== m.doctorAvailability) {
    doctorAvailabilitySelect.value = m.doctorAvailability;
  }
  if (completeCurrentBtn) {
    completeCurrentBtn.disabled = !m.currentToken || m.currentToken === "None";
  }

  if (recSuitesDoctorList && window.QueueService && window.QueueService.CLINIC_DOCTORS) {
    const seen = new Set();
    const doctors = [];
    Object.keys(window.QueueService.CLINIC_DOCTORS).forEach((dk) => {
      const d = window.QueueService.CLINIC_DOCTORS[dk];
      if (d && !seen.has(d.id)) {
        seen.add(d.id);
        doctors.push(d);
      }
    });
    recSuitesDoctorList.innerHTML = doctors.map((d, idx) => {
      const status = idx === 0 ? m.doctorAvailability : "available";
      const availHtml = window.ClinicUI
        ? window.ClinicUI.renderDoctorAvailabilityHtml(status)
        : `<span>${escRec(status)}</span>`;
      const deptStr = recT(d.departmentKey);
      const roomStr = d.room === "Room 1" ? recT("room_name") : d.room;
      return `
        <div class="suite-doctor-row">
          <div>
            <div class="suite-doctor-name">${escRec(d.name)}</div>
            <div class="suite-doctor-meta">${escRec(roomStr)} • ${escRec(deptStr)}</div>
          </div>
          ${availHtml}
        </div>
      `;
    }).join("");
  }

  if (queueStatusFilters) {
    queueStatusFilters.querySelectorAll("[data-filter-status]").forEach((chip) => {
      chip.classList.toggle("active", chip.getAttribute("data-filter-status") === activeFilterStatus);
    });
  }

  const q = activeSearchQuery.trim().toLowerCase();
  const filteredRows = snap.rows.filter((r) => {
    if (activeFilterStatus !== "all" && r.status !== activeFilterStatus) return false;
    if (q) {
      const hay = `${r.tokenId} ${r.visitorName} ${r.appointmentId || ""} ${recT(r.departmentKey)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const queueRows = document.createDocumentFragment();
  if (filteredRows.length === 0) {
    const emptyRow = document.createElement("tr");
    emptyRow.innerHTML = `<td colspan="4" class="table-empty-cell">${recT("empty_queue_msg")}</td>`;
    queueRows.appendChild(emptyRow);
    if(window.ClinicMotion)window.ClinicMotion.renderRows(queueTableBody,queueRows);else queueTableBody.replaceChildren(queueRows);
    return;
  }

  filteredRows.forEach((item) => {
    const row = document.createElement("tr");
    row.dataset.motionKey=String(item.appointmentId || item.tokenId);
    row.dataset.motionStatus=String(item.status);
    const deptText = recT(item.departmentKey || "dept_general");
    const slotText = item.timeSlotKey ? recT(item.timeSlotKey) : "";
    const aptTag = item.isAppointment
      ? `<div><span class="table-apt-tag">${escRec(item.appointmentId || "")} • ${escRec(slotText)}</span></div>`
      : "";
    const nextBadge = item.isNext ? ` <span class="table-apt-tag">${recT("status_next_in_line")}</span>` : "";
    const badgeHtml = window.ClinicUI
      ? window.ClinicUI.renderStatusBadgeHtml(item.status)
      : `<span class="status-pill ${item.status}">${item.status}</span>`;

    let actionsHtml = "";
    if (item.status === "waiting") {
      actionsHtml = `
        <div class="table-actions-group">
          <button type="button" class="btn-call-patient" data-token="${item.tokenId}">${recT("btn_call_patient")} →</button>
          <button type="button" class="btn-table-action" data-noshow-token="${item.tokenId}">${recT("btn_mark_noshow")}</button>
          <button type="button" class="btn-table-danger" ${item.appointmentId ? `data-admin-cancel-apt="${item.appointmentId}"` : `data-admin-cancel-token="${item.tokenId}"`}>${recT("btn_cancel_apt")}</button>
        </div>
      `;
    } else if (item.status === "in_consultation") {
      actionsHtml = `
        <div class="table-actions-group">
          <button type="button" class="btn-table-action complete" data-complete-current="1">✔ ${recT("btn_complete_consult")}</button>
          <button type="button" class="btn-table-action" data-noshow-token="${item.tokenId}">${recT("btn_mark_noshow")}</button>
        </div>
      `;
    } else if (item.status === "confirmed" && item.appointmentId) {
      actionsHtml = `
        <div class="table-actions-group">
          <button type="button" class="btn-table-danger" data-admin-cancel-apt="${item.appointmentId}">${recT("btn_cancel_apt")}</button>
        </div>
      `;
    } else if (item.status === "cancelled") {
      actionsHtml = `<span class="table-audit-note">${escRec(item.cancellationReason || (window.ClinicUI ? window.ClinicUI.formatTimestamp(item.cancelledAt) : "") || recT("status_cancelled"))}</span>`;
    } else {
      actionsHtml = `<span class="table-audit-note">${escRec(recT(`status_${item.status}`))}</span>`;
    }

    row.innerHTML = `
      <td>
        <span class="token-cell-number">#${item.tokenId}</span>
        ${nextBadge}
      </td>
      <td>
        <strong>${escRec(item.visitorName)}</strong>
        <div style="font-size: 0.78rem; color: var(--text-muted);">${escRec(deptText)} • ${escRec(item.date)}</div>
        ${aptTag}
      </td>
      <td>${badgeHtml}</td>
      <td class="col-action">${actionsHtml}</td>
    `;
    queueRows.appendChild(row);
  });
  if(window.ClinicMotion)window.ClinicMotion.renderRows(queueTableBody,queueRows);else queueTableBody.replaceChildren(queueRows);
}

function openRecCancelModal(ctx, triggerEl) {
  if (!cancelConfirmModal) return;
  pendingCancelCtx = { ...ctx, triggerEl };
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
    confirmCancelSubmitBtn.textContent = recT("btn_confirm_cancel");
  }
  if (cancelModalDetails) {
    cancelModalDetails.innerHTML = `
      <div><strong>${recT("apt_token_label")} #${escRec(ctx.tokenId)}</strong>${ctx.appointmentId ? ` • ${recT("apt_ref_label")} <code>${escRec(ctx.appointmentId)}</code>` : ""}</div>
      <div>${escRec(ctx.visitorName || "")} • ${escRec(ctx.departmentLabel || "")}</div>
    `;
  }
  cancelConfirmModal.classList.add("visible");
  if (cancelReasonSelect) requestAnimationFrame(() => cancelReasonSelect.focus());
}

function closeRecCancelModal() {
  if (!cancelConfirmModal) return;
  cancelConfirmModal.classList.remove("visible");
  if (pendingCancelCtx && pendingCancelCtx.triggerEl && typeof pendingCancelCtx.triggerEl.focus === "function") {
    pendingCancelCtx.triggerEl.focus();
  }
  pendingCancelCtx = null;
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

if (doctorAvailabilitySelect) {
  doctorAvailabilitySelect.addEventListener("change", () => {
    if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;
    const res = window.QueueService.setDoctorAvailability(doctorAvailabilitySelect.value, currentStaffUser);
    if (res.success) {
      renderDashboard();
      if (window.ClinicToast) window.ClinicToast.show(`${recT("label_doctor_status")} ${recT(`doc_avail_${res.availability}`)}`, "info");
    }
  });
}

if (completeCurrentBtn) {
  completeCurrentBtn.addEventListener("click", () => {
    if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;
    const res = window.QueueService.completeCurrentConsultation(currentStaffUser);
    if (res.success) {
      renderDashboard();
      if (window.ClinicToast) window.ClinicToast.show(`${recT("status_completed")} (#${res.completedToken})`, "success");
    } else {
      showDashboardAlert(res.error, "error");
    }
  });
}

if (queueSearchInput) {
  queueSearchInput.addEventListener("input", () => {
    activeSearchQuery = queueSearchInput.value || "";
    renderDashboard();
  });
}

if (queueStatusFilters) {
  queueStatusFilters.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-filter-status]");
    if (!chip) return;
    activeFilterStatus = chip.getAttribute("data-filter-status") || "all";
    renderDashboard();
  });
}

if (keepAppointmentBtn) keepAppointmentBtn.addEventListener("click", closeRecCancelModal);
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
if (cancelConfirmModal) {
  cancelConfirmModal.addEventListener("click", (e) => {
    if (e.target === cancelConfirmModal) closeRecCancelModal();
  });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && cancelConfirmModal && cancelConfirmModal.classList.contains("visible")) {
    e.preventDefault();
    closeRecCancelModal();
  }
});

if (confirmCancelSubmitBtn) {
  confirmCancelSubmitBtn.addEventListener("click", async () => {
    if (!pendingCancelCtx || isCancelling || !currentStaffUser) return;
    isCancelling = true;
    confirmCancelSubmitBtn.disabled = true;
    confirmCancelSubmitBtn.textContent = recT("btn_cancelling");
    try {
      const rk = cancelReasonSelect ? cancelReasonSelect.value : "";
      const rl = rk ? recT(rk) : "";
      const note = cancelCustomReasonInput ? cancelCustomReasonInput.value.trim() : "";
      const reason = [rl, note].filter(Boolean).join(" — ");
      let res;
      if (pendingCancelCtx.type === "appointment") {
        res = await window.QueueService.cancelAppointmentAsync(pendingCancelCtx.appointmentId, {
          reason,
          actorEmail: currentStaffUser.email,
          actorUid: currentStaffUser.uid,
          actorRole: currentStaffUser.role
        });
      } else {
        res = window.QueueService.cancelQueueToken(pendingCancelCtx.tokenId, {
          reason,
          actorEmail: currentStaffUser.email,
          actorRole: currentStaffUser.role
        });
      }
      if (!res.success) {
        if (cancelModalErrorAlert) {
          cancelModalErrorAlert.textContent = res.i18nKey ? recT(res.i18nKey) : (res.error || recT("err_network_cancel"));
          cancelModalErrorAlert.classList.add("visible");
        }
        return;
      }
      const cid = pendingCancelCtx.appointmentId || `#${pendingCancelCtx.tokenId}`;
      closeRecCancelModal();
      renderDashboard();
      showDashboardAlert(recT("toast_apt_cancelled", { id: cid }));
      if (window.ClinicToast) window.ClinicToast.show(recT("toast_apt_cancelled", { id: cid }), "info");
    } finally {
      isCancelling = false;
      confirmCancelSubmitBtn.disabled = false;
      confirmCancelSubmitBtn.textContent = recT("btn_confirm_cancel");
    }
  });
}

queueTableBody.addEventListener("click", (e) => {
  if (!currentStaffUser || currentStaffUser.role !== "receptionist") return;
  const callBtn = e.target.closest(".btn-call-patient");
  if (callBtn) {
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
    return;
  }

  if (e.target.closest("[data-complete-current]") && completeCurrentBtn) {
    completeCurrentBtn.click();
    return;
  }

  const noShowBtn = e.target.closest("[data-noshow-token]");
  if (noShowBtn) {
    const tokId = noShowBtn.getAttribute("data-noshow-token");
    const res = window.QueueService.markNoShow(tokId, currentStaffUser);
    if (res.success) {
      renderDashboard();
      if (window.ClinicToast) window.ClinicToast.show(`#${tokId} — ${recT("status_no_show")}`, "info");
    }
    return;
  }

  const cancelAptBtn = e.target.closest("[data-admin-cancel-apt]");
  if (cancelAptBtn) {
    const aptId = cancelAptBtn.getAttribute("data-admin-cancel-apt");
    const apt = window.QueueService.getAppointments().find(a => a.id === aptId);
    if (!apt) return;
    openRecCancelModal({
      type: "appointment",
      appointmentId: apt.id,
      tokenId: apt.tokenId,
      visitorName: apt.visitorName,
      departmentLabel: recT(apt.departmentKey)
    }, cancelAptBtn);
    return;
  }

  const cancelTokBtn = e.target.closest("[data-admin-cancel-token]");
  if (cancelTokBtn) {
    const tokId = cancelTokBtn.getAttribute("data-admin-cancel-token");
    const snap = window.QueueService.getAdministrativeSnapshot();
    const rowItem = snap.rows.find(r => r.tokenId === tokId);
    openRecCancelModal({
      type: "token",
      appointmentId: null,
      tokenId: tokId,
      visitorName: rowItem ? rowItem.visitorName : `Walk-in #${tokId}`,
      departmentLabel: rowItem ? recT(rowItem.departmentKey) : recT("dept_general")
    }, cancelTokBtn);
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
  if ((e.key === "clinic_queue_state" || e.key === "clinic_appointments") && currentStaffUser && currentStaffUser.role === "receptionist") {
    renderDashboard();
  }
});

window.addEventListener("clinic_queue_updated", () => {
  if (currentStaffUser && currentStaffUser.role === "receptionist") renderDashboard();
});

window.addEventListener("clinic_appointments_updated", () => {
  if (currentStaffUser && currentStaffUser.role === "receptionist") renderDashboard();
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
