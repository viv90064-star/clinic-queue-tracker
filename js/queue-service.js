/**
 * Clinic Queue Tracking System - Shared Queue, Doctor & Appointment Service
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Single source of truth for live queue progression, doctor availability,
 * appointment booking, transactional cancellation with history preservation,
 * automatic queue recalculation, and administrative analytics.
 */

const QUEUE_STORAGE_KEY = "clinic_queue_state";
const APPOINTMENTS_STORAGE_KEY = "clinic_appointments";

const APPOINTMENT_STATUSES = [
  "confirmed",
  "waiting",
  "in_consultation",
  "completed",
  "cancelled",
  "no_show"
];

const DOCTOR_AVAILABILITY_STATES = [
  "available",
  "in_consultation",
  "on_break",
  "off_duty"
];

const CLINIC_DOCTORS = {
  dept_general: {
    id: "doc-01",
    name: "Dr. Arvind Sharma",
    credentials: "MBBS, MD (General Medicine)",
    departmentKey: "dept_general",
    room: "Room 1",
    shiftHours: "09:00 AM – 06:00 PM"
  },
  dept_dental: {
    id: "doc-02",
    name: "Dr. Priya Verma",
    credentials: "BDS, MDS (Dental Care)",
    departmentKey: "dept_dental",
    room: "Room 2",
    shiftHours: "09:30 AM – 05:00 PM"
  },
  dept_pediatrics: {
    id: "doc-03",
    name: "Dr. Rohan Deshmukh",
    credentials: "MBBS, MD (Pediatrics)",
    departmentKey: "dept_pediatrics",
    room: "Room 3",
    shiftHours: "10:00 AM – 06:00 PM"
  },
  dept_followup: {
    id: "doc-01",
    name: "Dr. Arvind Sharma",
    credentials: "MBBS, MD (General Medicine)",
    departmentKey: "dept_followup",
    room: "Room 1",
    shiftHours: "09:00 AM – 06:00 PM"
  }
};

// Baseline pilot queue state (tokens 021 - 025 preserved cleanly)
const DEFAULT_QUEUE_STATE = {
  current_token: "021",
  current_status: "in_consultation",
  next_token: "022",
  total_waiting: 4,
  doctor_room: "Room 1",
  doctor_availability: "in_consultation",
  avg_mins_per_patient: 6,
  last_updated: new Date().toISOString(),
  tokens: [
    { token_id: "021", order: 1, status: "in_consultation", visitorName: "Ramesh Prasad", departmentKey: "dept_general", note: "Now being called in Room 1" },
    { token_id: "022", order: 2, status: "waiting", visitorName: "Sunita Devi", departmentKey: "dept_general", note: "Next in line" },
    { token_id: "023", order: 3, status: "waiting", visitorName: "Amitabh Sinha", departmentKey: "dept_general", note: "In waiting area" },
    { token_id: "024", order: 4, status: "waiting", visitorName: "Kavita Kumari", departmentKey: "dept_general", note: "In waiting area" },
    { token_id: "025", order: 5, status: "waiting", visitorName: "Rajesh Gupta", departmentKey: "dept_general", note: "In waiting area (Demo target token)" }
  ]
};

let firestoreListenerActive = false;
const activeCancellationLocks = new Set();
const processedCancellationRequestIds = new Map();

function normalizeQueueStatus(rawStatus) {
  if (!rawStatus) return "waiting";
  if (rawStatus === "calling") return "in_consultation";
  if (APPOINTMENT_STATUSES.includes(rawStatus)) return rawStatus;
  return "waiting";
}

function getTodayDateISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function qsTranslate(key, fallback, params) {
  if (typeof window !== "undefined" && window.I18n) {
    return window.I18n.t(key, params);
  }
  let out = fallback;
  if (params) {
    Object.keys(params).forEach((k) => {
      out = out.split(`{${k}}`).join(String(params[k]));
    });
  }
  return out;
}

/**
 * Safely migrates and recalculates queue metadata on read without discarding existing tokens.
 */
function reconcileQueueMetadata(state) {
  if (!state || !Array.isArray(state.tokens)) {
    return JSON.parse(JSON.stringify(DEFAULT_QUEUE_STATE));
  }

  state.tokens = state.tokens.map((t, idx) => ({
    ...t,
    order: typeof t.order === "number" ? t.order : idx + 1,
    status: normalizeQueueStatus(t.status)
  }));

  const activeConsult = state.tokens.find(t => t.status === "in_consultation");
  const waitingTokens = state.tokens
    .filter(t => t.status === "waiting")
    .sort((a, b) => a.order - b.order);

  state.current_token = activeConsult ? activeConsult.token_id : (state.current_token || "None");
  state.current_status = activeConsult ? "in_consultation" : (waitingTokens.length ? "available" : "idle");
  state.next_token = waitingTokens.length > 0 ? waitingTokens[0].token_id : "None";
  state.total_waiting = waitingTokens.length;

  if (!DOCTOR_AVAILABILITY_STATES.includes(state.doctor_availability)) {
    state.doctor_availability = activeConsult ? "in_consultation" : "available";
  }
  if (!state.doctor_room) {
    state.doctor_room = "Room 1";
  }
  if (!state.avg_mins_per_patient) {
    state.avg_mins_per_patient = 6;
  }
  return state;
}

/**
 * Retrieves current queue state from localStorage with safe migration.
 */
function getQueueState() {
  try {
    const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (saved) {
      return reconcileQueueMetadata(JSON.parse(saved));
    }
  } catch (err) {
    console.warn("Storage read failed, using defaults:", err);
  }
  const initial = reconcileQueueMetadata(JSON.parse(JSON.stringify(DEFAULT_QUEUE_STATE)));
  saveQueueState(initial);
  return initial;
}

/**
 * Persists queue state locally and emits same-tab update event.
 */
function saveQueueState(state) {
  try {
    const clean = reconcileQueueMetadata(state);
    clean.last_updated = new Date().toISOString();
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(clean));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("clinic_queue_updated", { detail: clean }));
    }
  } catch (err) {
    console.error("Failed to save queue state:", err);
  }
}

/**
 * Syncs queue metadata & tokens safely to Cloud Firestore when configured.
 */
async function syncToFirestore(state) {
  if (!window.FirebaseBridge || !window.FirebaseBridge.isFirebaseConfigured()) {
    return { skipped: true };
  }
  const { doc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
  const fb = await window.FirebaseBridge.initializeFirebase();
  if (fb && fb.db) {
    await setDoc(doc(fb.db, "metadata", "clinic_queue"), {
      current_token: state.current_token,
      current_status: state.current_status,
      next_token: state.next_token,
      total_waiting: state.total_waiting,
      doctor_room: state.doctor_room,
      doctor_availability: state.doctor_availability,
      avg_mins_per_patient: state.avg_mins_per_patient,
      last_updated: state.last_updated,
      tokens: state.tokens
    }, { merge: true });
    return { synced: true };
  }
  return { skipped: true };
}

/**
 * Syncs an individual appointment document to Cloud Firestore when configured.
 */
async function syncAppointmentToFirestore(appointment) {
  if (!window.FirebaseBridge || !window.FirebaseBridge.isFirebaseConfigured()) {
    return { skipped: true };
  }
  const { doc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
  const fb = await window.FirebaseBridge.initializeFirebase();
  if (fb && fb.db) {
    await setDoc(doc(fb.db, "appointments", appointment.id), appointment, { merge: true });
    return { synced: true };
  }
  return { skipped: true };
}

/**
 * Starts real-time Firestore listener when Firebase keys are configured.
 */
async function initFirestoreListener() {
  if (firestoreListenerActive) return;
  if (!window.FirebaseBridge || !window.FirebaseBridge.isFirebaseConfigured()) return;

  try {
    const { doc, onSnapshot } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
    const fb = await window.FirebaseBridge.initializeFirebase();
    if (fb && fb.db) {
      firestoreListenerActive = true;
      onSnapshot(doc(fb.db, "metadata", "clinic_queue"), (snapshot) => {
        if (snapshot.exists()) {
          const remoteData = snapshot.data();
          if (remoteData && remoteData.tokens) {
            saveQueueState(remoteData);
          }
        }
      }, (error) => {
        console.warn("Firestore snapshot listener error:", error);
      });
    }
  } catch (err) {
    console.warn("Could not start Firestore listener:", err);
  }
}

/**
 * Retrieves booked appointments with safe schema migration (preserving history).
 */
function getAppointments() {
  try {
    const saved = localStorage.getItem(APPOINTMENTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const todayISO = getTodayDateISO();
        return parsed.map((apt) => {
          const migratedStatus = apt.status
            ? normalizeQueueStatus(apt.status)
            : (apt.inTodayQueue && apt.date === todayISO ? "waiting" : "confirmed");
          return {
            ...apt,
            status: migratedStatus,
            doctorName: apt.doctorName || (CLINIC_DOCTORS[apt.departmentKey] || CLINIC_DOCTORS.dept_general).name,
            room: apt.room || (CLINIC_DOCTORS[apt.departmentKey] || CLINIC_DOCTORS.dept_general).room
          };
        });
      }
    }
  } catch (err) {
    console.warn("Appointments storage read failed:", err);
  }
  return [];
}

function saveAppointments(appointments) {
  try {
    localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(appointments));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("clinic_appointments_updated", { detail: appointments }));
    }
  } catch (err) {
    console.error("Failed to save appointments:", err);
  }
}

/**
 * Synchronizes live token status transitions onto linked appointment records cleanly.
 */
function syncTokenStatusesToAppointments(state) {
  const appointments = getAppointments();
  if (!appointments.length) return;
  let dirty = false;

  const tokenMap = new Map(state.tokens.map(t => [t.token_id, t]));
  const updated = appointments.map((apt) => {
    if (!apt.inTodayQueue || apt.status === "cancelled" || apt.status === "completed" || apt.status === "no_show") {
      return apt;
    }
    const tok = tokenMap.get(apt.tokenId);
    if (!tok) return apt;
    const tokStatus = normalizeQueueStatus(tok.status);
    if (tokStatus !== apt.status) {
      dirty = true;
      const nextApt = { ...apt, status: tokStatus };
      if (tokStatus === "completed" && !nextApt.completedAt) {
        nextApt.completedAt = tok.completed_at || new Date().toISOString();
      }
      if (tokStatus === "no_show" && !nextApt.noShowAt) {
        nextApt.noShowAt = tok.no_show_at || new Date().toISOString();
      }
      return nextApt;
    }
    return apt;
  });

  if (dirty) {
    saveAppointments(updated);
  }
}

/**
 * Resets queue state & clears demo appointments cleanly.
 */
function resetQueueState() {
  activeCancellationLocks.clear();
  processedCancellationRequestIds.clear();
  const fresh = reconcileQueueMetadata(JSON.parse(JSON.stringify(DEFAULT_QUEUE_STATE)));
  fresh.last_updated = new Date().toISOString();
  saveAppointments([]);
  saveQueueState(fresh);
  syncToFirestore(fresh).catch(() => {});
  return fresh;
}

function isValidTokenInQueue(tokenId) {
  if (!tokenId) return false;
  const normalized = tokenId.trim().padStart(3, "0");
  const state = getQueueState();
  return state.tokens.some(t => t.token_id === normalized);
}

/**
 * Returns doctor profile + live clinic availability status.
 */
function getDoctorInfo(departmentKey = "dept_general") {
  const state = getQueueState();
  const docMeta = CLINIC_DOCTORS[departmentKey] || CLINIC_DOCTORS.dept_general;
  const activeConsult = state.tokens.find(t => t.status === "in_consultation");

  return {
    ...docMeta,
    availability: state.doctor_availability || (activeConsult ? "in_consultation" : "available"),
    currentToken: state.current_token || "None",
    waitingCount: state.total_waiting
  };
}

/**
 * Updates doctor availability status (Staff / Doctor authorization required).
 */
function setDoctorAvailability(availability, actor = {}) {
  const role = actor.role || actor.actorRole;
  if (role !== "receptionist" && role !== "doctor") {
    return {
      success: false,
      code: "FORBIDDEN",
      i18nKey: "err_staff_only_action",
      error: qsTranslate("err_staff_only_action", "Only authorized clinic staff can update doctor availability.")
    };
  }
  if (!DOCTOR_AVAILABILITY_STATES.includes(availability)) {
    return { success: false, error: "Invalid doctor availability state." };
  }

  const state = getQueueState();
  state.doctor_availability = availability;
  saveQueueState(state);
  syncToFirestore(state).catch(() => {});
  return { success: true, availability };
}

/**
 * Returns slot occupancy status for a given calendar date so cancelled slots become available again.
 */
function getSlotAvailability(date, bookedByEmail) {
  const cleanDate = (date || getTodayDateISO()).trim();
  const appointments = getAppointments();
  const activeForUser = new Set();

  appointments.forEach((a) => {
    if (
      a.date === cleanDate &&
      a.bookedByEmail === bookedByEmail &&
      (a.status === "confirmed" || a.status === "waiting" || a.status === "in_consultation")
    ) {
      activeForUser.add(a.timeSlotKey);
    }
  });

  return { date: cleanDate, bookedSlotsForUser: Array.from(activeForUser) };
}

/**
 * Books a new clinic appointment, preserves token numbering sequence, and joins today's queue.
 */
function bookAppointment({ visitorName, departmentKey, date, timeSlotKey, notes, bookedByEmail, bookedByUid }) {
  const cleanName = (visitorName || "").trim();
  const cleanDate = (date || getTodayDateISO()).trim();
  const cleanDept = CLINIC_DOCTORS[departmentKey] ? departmentKey : "dept_general";
  const cleanSlot = (timeSlotKey || "slot_1000").trim();
  const cleanNotes = (notes || "").trim();
  const ownerEmail = (bookedByEmail || "").trim().toLowerCase();
  const ownerUid = (bookedByUid || (ownerEmail ? `uid-${ownerEmail.replace(/[^a-z0-9]/gi, "-")}` : "")).trim();
  const todayISO = getTodayDateISO();

  if (!ownerEmail) {
    return {
      success: false,
      code: "UNAUTHORIZED",
      i18nKey: "err_patient_required",
      error: qsTranslate("err_patient_required", "Please log in as a patient before checking or booking a token.")
    };
  }

  if (!cleanName || cleanName.length < 2) {
    return {
      success: false,
      i18nKey: "err_book_name",
      error: qsTranslate("err_book_name", "Please enter the patient or visitor name.")
    };
  }

  if (cleanDate < todayISO) {
    return {
      success: false,
      i18nKey: "err_book_date_past",
      error: qsTranslate("err_book_date_past", "Appointment date cannot be in the past.")
    };
  }

  const appointments = getAppointments();

  // Active conflict guard: ignores cancelled / completed / no_show appointments so released slots can be rebooked
  const duplicate = appointments.find(a =>
    a.bookedByEmail.toLowerCase() === ownerEmail &&
    a.date === cleanDate &&
    a.timeSlotKey === cleanSlot &&
    (a.status === "confirmed" || a.status === "waiting" || a.status === "in_consultation")
  );

  if (duplicate) {
    const slotText = qsTranslate(cleanSlot, cleanSlot);
    return {
      success: false,
      i18nKey: "err_book_duplicate",
      i18nParams: { slot: slotText },
      error: qsTranslate("err_book_duplicate", `An appointment is already booked for this slot (${slotText}).`, { slot: slotText })
    };
  }

  const state = getQueueState();

  // Sequential token generation without mutating or reusing any historical token IDs
  let maxTokenNum = 25;
  state.tokens.forEach((t) => {
    const num = parseInt(t.token_id, 10);
    if (!Number.isNaN(num) && num > maxTokenNum) maxTokenNum = num;
  });
  appointments.forEach((a) => {
    const num = parseInt(a.tokenId, 10);
    if (!Number.isNaN(num) && num > maxTokenNum) maxTokenNum = num;
  });

  const newTokenId = String(maxTokenNum + 1).padStart(3, "0");
  const refId = `APT-${newTokenId}`;
  const isToday = cleanDate === todayISO;
  const docMeta = CLINIC_DOCTORS[cleanDept] || CLINIC_DOCTORS.dept_general;

  if (isToday) {
    let maxOrder = 0;
    state.tokens.forEach((t) => {
      if (typeof t.order === "number" && t.order > maxOrder) maxOrder = t.order;
    });

    state.tokens.push({
      token_id: newTokenId,
      order: maxOrder + 1,
      status: "waiting",
      isAppointment: true,
      appointmentId: refId,
      bookedByUid: ownerUid,
      departmentKey: cleanDept,
      timeSlotKey: cleanSlot,
      visitorName: cleanName,
      note: cleanNotes || "Booked appointment"
    });

    saveQueueState(state);
    syncToFirestore(state).catch(() => {});
  }

  const appointment = {
    id: refId,
    tokenId: newTokenId,
    visitorName: cleanName,
    departmentKey: cleanDept,
    doctorName: docMeta.name,
    room: docMeta.room,
    date: cleanDate,
    timeSlotKey: cleanSlot,
    notes: cleanNotes,
    bookedByEmail: ownerEmail,
    bookedByUid: ownerUid,
    status: isToday ? "waiting" : "confirmed",
    inTodayQueue: isToday,
    createdAt: new Date().toISOString()
  };

  appointments.unshift(appointment);
  saveAppointments(appointments);
  syncAppointmentToFirestore(appointment).catch(() => {});

  return {
    success: true,
    appointment
  };
}

/**
 * Core transactional appointment cancellation helper (synchronous state + optional rollback).
 */
function executeCancellationTransaction(appointmentId, options = {}) {
  const { reason = "", actorEmail = "", actorUid = "", actorRole = "", requestId = "" } = options;

  if (!appointmentId) {
    return { success: false, code: "BAD_REQUEST", error: "Appointment ID is required." };
  }

  // Idempotency & concurrency lock guard
  if (requestId && processedCancellationRequestIds.has(requestId)) {
    return {
      success: false,
      code: "DUPLICATE_REQUEST",
      i18nKey: "err_cancel_already",
      error: qsTranslate("err_cancel_already", "This appointment has already been cancelled.")
    };
  }
  if (activeCancellationLocks.has(appointmentId)) {
    return {
      success: false,
      code: "CONFLICT_LOCKED",
      i18nKey: "err_cancel_in_progress_lock",
      error: qsTranslate("err_cancel_in_progress_lock", "Cancellation request is already being processed.")
    };
  }

  activeCancellationLocks.add(appointmentId);
  try {
    const appointments = getAppointments();
    const targetIdx = appointments.findIndex(a => a.id === appointmentId);
    if (targetIdx === -1) {
      return {
        success: false,
        code: "NOT_FOUND",
        i18nKey: "err_apt_not_found",
        error: qsTranslate("err_apt_not_found", "Appointment record could not be found.")
      };
    }

    const target = appointments[targetIdx];
    const cleanActorEmail = (actorEmail || "").trim().toLowerCase();
    const isStaff = actorRole === "receptionist" || actorRole === "doctor";
    const matchesUid = Boolean(actorUid && target.bookedByUid && actorUid === target.bookedByUid);
    const matchesEmail = Boolean(cleanActorEmail && target.bookedByEmail && target.bookedByEmail.toLowerCase() === cleanActorEmail);
    const isOwner = actorRole === "patient" && (matchesUid || matchesEmail);

    if (!isStaff && !isOwner) {
      return {
        success: false,
        code: "FORBIDDEN",
        i18nKey: "err_cancel_unauthorized",
        error: qsTranslate("err_cancel_unauthorized", "You are not authorized to cancel another user's appointment.")
      };
    }

    const state = getQueueState();
    const tokenObj = target.inTodayQueue ? state.tokens.find(t => t.token_id === target.tokenId) : null;
    const effectiveStatus = tokenObj ? normalizeQueueStatus(tokenObj.status) : normalizeQueueStatus(target.status);

    if (effectiveStatus === "cancelled") {
      return {
        success: false,
        code: "ALREADY_CANCELLED",
        i18nKey: "err_cancel_already",
        error: qsTranslate("err_cancel_already", "This appointment has already been cancelled.")
      };
    }

    if (effectiveStatus === "completed") {
      return {
        success: false,
        code: "COMPLETED",
        i18nKey: "err_cancel_completed",
        error: qsTranslate("err_cancel_completed", "Completed consultations cannot be cancelled.")
      };
    }

    if (effectiveStatus === "in_consultation") {
      return {
        success: false,
        code: "IN_CONSULTATION",
        i18nKey: "err_cancel_in_progress",
        error: qsTranslate("err_cancel_in_progress", "Consultations already in progress cannot be cancelled.")
      };
    }

    if (effectiveStatus === "no_show") {
      return {
        success: false,
        code: "NO_SHOW",
        i18nKey: "err_cancel_closed",
        error: qsTranslate("err_cancel_closed", "Closed appointments cannot be cancelled.")
      };
    }

    // Snapshot before mutation for atomic rollback on remote sync error
    const prevAppointmentsSnapshot = JSON.stringify(appointments);
    const prevQueueSnapshot = JSON.stringify(state);

    const nowISO = new Date().toISOString();
    const cleanReason = String(reason || "").trim().slice(0, 160);

    const updatedAppointment = {
      ...target,
      status: "cancelled",
      inTodayQueue: false,
      cancelledAt: nowISO,
      cancelledBy: cleanActorEmail || actorRole,
      cancelledByRole: actorRole || "patient",
      cancellationReason: cleanReason
    };

    // Preserve appointment record inside history instead of deleting
    appointments[targetIdx] = updatedAppointment;

    if (tokenObj && tokenObj.status === "waiting") {
      // Preserve existing token numbering — update token status cleanly & remove from active waiting count
      tokenObj.status = "cancelled";
      tokenObj.cancelled_at = nowISO;
      tokenObj.cancellationReason = cleanReason;
      tokenObj.note = cleanReason ? `Cancelled: ${cleanReason}` : "Cancelled by patient";
    }

    saveQueueState(state);
    saveAppointments(appointments);

    if (requestId) {
      processedCancellationRequestIds.set(requestId, updatedAppointment);
    }

    return {
      success: true,
      appointment: updatedAppointment,
      queueState: getQueueState(),
      _rollback: () => {
        try {
          localStorage.setItem(APPOINTMENTS_STORAGE_KEY, prevAppointmentsSnapshot);
          localStorage.setItem(QUEUE_STORAGE_KEY, prevQueueSnapshot);
          if (requestId) processedCancellationRequestIds.delete(requestId);
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("clinic_appointments_updated", { detail: JSON.parse(prevAppointmentsSnapshot) }));
            window.dispatchEvent(new CustomEvent("clinic_queue_updated", { detail: JSON.parse(prevQueueSnapshot) }));
          }
        } catch (e) {}
      }
    };
  } finally {
    activeCancellationLocks.delete(appointmentId);
  }
}

/**
 * Cancels an appointment synchronously (syncs asynchronously to Firestore when online).
 */
function cancelAppointment(appointmentId, options = {}) {
  const res = executeCancellationTransaction(appointmentId, options);
  if (!res.success) return res;

  Promise.all([
    syncAppointmentToFirestore(res.appointment),
    syncToFirestore(res.queueState)
  ]).catch((err) => {
    console.warn("Background Firestore cancel sync failed:", err);
  });

  const { _rollback, ...publicResult } = res;
  return publicResult;
}

/**
 * Async transactional cancellation that rolls back safely if network/Firestore persistence fails.
 */
async function cancelAppointmentAsync(appointmentId, options = {}) {
  if (activeCancellationLocks.has(appointmentId)) {
    return {
      success: false,
      code: "CONFLICT_LOCKED",
      i18nKey: "err_cancel_in_progress_lock",
      error: qsTranslate("err_cancel_in_progress_lock", "Cancellation request is already being processed.")
    };
  }

  const res = executeCancellationTransaction(appointmentId, options);
  if (!res.success) return res;

  try {
    if (options.simulateNetworkError) {
      throw new Error(qsTranslate("err_network_cancel", "Network timeout while saving cancellation. Please try again."));
    }
    await Promise.all([
      syncAppointmentToFirestore(res.appointment),
      syncToFirestore(res.queueState)
    ]);
    const { _rollback, ...publicResult } = res;
    return publicResult;
  } catch (err) {
    if (typeof res._rollback === "function") {
      res._rollback();
    }
    return {
      success: false,
      code: "NETWORK_ERROR",
      i18nKey: "err_network_cancel",
      error: err.message || qsTranslate("err_network_cancel", "Network error during cancellation. Your appointment was kept safely.")
    };
  }
}

/**
 * Receptionist / Doctor cancels any active waiting queue entry (linked appointment or walk-in token).
 */
function cancelQueueToken(tokenId, options = {}) {
  const { actorEmail = "", actorRole = "", reason = "" } = options;
  if (actorRole !== "receptionist" && actorRole !== "doctor") {
    return {
      success: false,
      code: "FORBIDDEN",
      i18nKey: "err_staff_only_action",
      error: qsTranslate("err_staff_only_action", "Only authorized staff can cancel walk-in queue tokens.")
    };
  }

  const normalized = (tokenId || "").trim().padStart(3, "0");
  const appointments = getAppointments();
  const linked = appointments.find(a => a.tokenId === normalized && a.status !== "cancelled");
  if (linked) {
    return cancelAppointment(linked.id, { reason, actorEmail, actorRole });
  }

  const state = getQueueState();
  const tok = state.tokens.find(t => t.token_id === normalized);
  if (!tok) return { success: false, error: "Token not found." };
  if (tok.status !== "waiting") {
    return {
      success: false,
      error: qsTranslate("err_token_not_waiting", `Token #${normalized} is not waiting in the queue.`, { token: normalized })
    };
  }

  const nowISO = new Date().toISOString();
  tok.status = "cancelled";
  tok.cancelled_at = nowISO;
  tok.cancellationReason = String(reason || "").trim().slice(0, 160);
  tok.note = tok.cancellationReason ? `Cancelled by staff: ${tok.cancellationReason}` : "Cancelled by staff";
  saveQueueState(state);
  syncToFirestore(state).catch(() => {});
  return { success: true, token: tok };
}

/**
 * Calls a specific waiting token or skips cancelled/completed tokens to call the next waiting patient.
 */
function callPatient(tokenId) {
  const state = getQueueState();

  let targetToken = null;
  if (tokenId) {
    const normalized = tokenId.trim().padStart(3, "0");
    targetToken = state.tokens.find(t => t.token_id === normalized && t.status === "waiting");
    if (!targetToken) {
      return {
        success: false,
        error: qsTranslate("err_token_not_waiting", `Token #${normalized} is not waiting in the queue.`, { token: normalized })
      };
    }
  } else {
    // Skips cancelled, completed, and no_show tokens automatically
    targetToken = state.tokens
      .filter(t => t.status === "waiting")
      .sort((a, b) => a.order - b.order)[0] || null;
    if (!targetToken) {
      return {
        success: false,
        error: qsTranslate("err_no_more_waiting", "No more waiting patients in today's queue!")
      };
    }
  }

  const nowISO = new Date().toISOString();
  const previousCalling = state.tokens.find(t => t.token_id === state.current_token && t.status === "in_consultation");
  if (previousCalling) {
    previousCalling.status = "completed";
    previousCalling.completed_at = nowISO;
  }

  targetToken.status = "in_consultation";
  targetToken.called_at = nowISO;
  state.current_token = targetToken.token_id;
  state.current_status = "in_consultation";
  state.doctor_availability = "in_consultation";

  saveQueueState(state);
  syncTokenStatusesToAppointments(state);
  syncToFirestore(state).catch(() => {});

  const refreshed = getQueueState();
  return {
    success: true,
    calledToken: targetToken.token_id,
    nextToken: refreshed.next_token,
    totalWaiting: refreshed.total_waiting
  };
}

/**
 * Marks the currently active in-consultation token as completed cleanly.
 */
function completeCurrentConsultation(actor = {}) {
  const role = actor.role || actor.actorRole;
  if (role !== "receptionist" && role !== "doctor") {
    return { success: false, error: qsTranslate("err_staff_only_action", "Staff permission required.") };
  }

  const state = getQueueState();
  const current = state.tokens.find(t => t.status === "in_consultation" || t.token_id === state.current_token);
  if (!current || current.status !== "in_consultation") {
    return { success: false, error: qsTranslate("err_no_active_consultation", "No active consultation to complete.") };
  }

  current.status = "completed";
  current.completed_at = new Date().toISOString();
  state.current_token = "None";
  state.doctor_availability = "available";
  saveQueueState(state);
  syncTokenStatusesToAppointments(state);
  syncToFirestore(state).catch(() => {});
  return { success: true, completedToken: current.token_id };
}

/**
 * Marks a waiting or in-consultation token as No Show cleanly and updates waiting counts.
 */
function markNoShow(tokenId, actor = {}) {
  const role = actor.role || actor.actorRole;
  if (role !== "receptionist" && role !== "doctor") {
    return { success: false, error: qsTranslate("err_staff_only_action", "Staff permission required.") };
  }

  const normalized = (tokenId || "").trim().padStart(3, "0");
  const state = getQueueState();
  const tok = state.tokens.find(t => t.token_id === normalized);
  if (!tok || (tok.status !== "waiting" && tok.status !== "in_consultation")) {
    return { success: false, error: qsTranslate("err_token_not_waiting", `Token #${normalized} is not active.`, { token: normalized }) };
  }

  tok.status = "no_show";
  tok.no_show_at = new Date().toISOString();
  if (state.current_token === normalized) {
    state.current_token = "None";
    state.doctor_availability = "available";
  }
  saveQueueState(state);
  syncTokenStatusesToAppointments(state);
  syncToFirestore(state).catch(() => {});
  return { success: true, tokenId: normalized };
}

/**
 * Calculates token position, ahead count, wait range, and progress step dynamically.
 */
function getTokenQueueInfo(tokenId) {
  if (!tokenId) return null;

  const normalizedId = tokenId.trim().padStart(3, "0");
  const state = getQueueState();
  const tokenObj = state.tokens.find(t => t.token_id === normalizedId);
  if (!tokenObj) {
    return null;
  }

  const status = normalizeQueueStatus(tokenObj.status);
  const deptKey = tokenObj.departmentKey || "dept_general";
  const docMeta = CLINIC_DOCTORS[deptKey] || CLINIC_DOCTORS.dept_general;
  const roomLabel = (!docMeta.room || docMeta.room === "Room 1")
    ? qsTranslate("room_name", "Room 1")
    : docMeta.room;

  if (status === "cancelled") {
    return {
      tokenId: normalizedId,
      status: "cancelled",
      statusLabel: qsTranslate("status_cancelled", "Cancelled"),
      patientsAhead: 0,
      patientsAheadDisplay: "00",
      estimatedWaitText: qsTranslate("status_cancelled", "Cancelled"),
      waitMinutesOnly: "—",
      waitUnit: "",
      progressStep: 0,
      isTurnApproaching: false,
      isYourTurn: false,
      room: roomLabel,
      doctorName: docMeta.name,
      note: qsTranslate("apt_cancelled_notice", "Appointment cancelled.")
    };
  }

  if (status === "no_show") {
    return {
      tokenId: normalizedId,
      status: "no_show",
      statusLabel: qsTranslate("status_no_show", "No Show"),
      patientsAhead: 0,
      patientsAheadDisplay: "00",
      estimatedWaitText: qsTranslate("status_no_show", "No Show"),
      waitMinutesOnly: "—",
      waitUnit: "",
      progressStep: 0,
      isTurnApproaching: false,
      isYourTurn: false,
      room: roomLabel,
      doctorName: docMeta.name,
      note: qsTranslate("status_no_show", "No Show")
    };
  }

  if (status === "completed") {
    return {
      tokenId: normalizedId,
      status: "completed",
      statusLabel: qsTranslate("status_completed", "Completed"),
      patientsAhead: 0,
      patientsAheadDisplay: "00",
      estimatedWaitText: qsTranslate("wait_completed", "Completed"),
      waitMinutesOnly: "0",
      waitUnit: qsTranslate("unit_mins", "mins"),
      progressStep: 5,
      isTurnApproaching: false,
      isYourTurn: false,
      room: roomLabel,
      doctorName: docMeta.name,
      note: qsTranslate("status_completed", "Completed")
    };
  }

  if (status === "in_consultation") {
    return {
      tokenId: normalizedId,
      status: "in_consultation",
      statusLabel: qsTranslate("status_in_consultation", "In Consultation"),
      patientsAhead: 0,
      patientsAheadDisplay: "00",
      estimatedWaitText: qsTranslate("wait_now", "Now (Your Turn!)"),
      waitMinutesOnly: "0",
      waitUnit: qsTranslate("unit_mins", "mins"),
      progressStep: 5,
      isTurnApproaching: true,
      isYourTurn: true,
      room: roomLabel,
      doctorName: docMeta.name,
      note: qsTranslate("alert_now_msg", `Token #${normalizedId}: Please proceed immediately to Consultation ${roomLabel}.`, { token: normalizedId, room: roomLabel })
    };
  }

  // Only count active waiting tokens with an earlier order (cancelled/no_show are excluded!)
  const waitingAhead = state.tokens.filter(t =>
    t.status === "waiting" && t.order < tokenObj.order
  ).length;

  const activeDoctorConsultation = state.tokens.find(t =>
    t.status === "in_consultation" && t.token_id !== normalizedId
  );
  const totalPatientsAhead = waitingAhead + (activeDoctorConsultation ? 1 : 0);

  let estimatedWaitText = "";
  let waitMinutesOnly = "";
  const waitUnit = qsTranslate("unit_minutes", "minutes");
  let progressStep = 1;

  if (totalPatientsAhead === 0) {
    estimatedWaitText = qsTranslate("wait_next_lt5", "Next in line (< 5 mins)");
    waitMinutesOnly = "< 5";
    progressStep = 4;
  } else if (totalPatientsAhead === 1) {
    estimatedWaitText = qsTranslate("wait_range_mins", "5–10 minutes", { min: 5, max: 10 });
    waitMinutesOnly = "5–10";
    progressStep = 4;
  } else if (totalPatientsAhead === 2) {
    estimatedWaitText = qsTranslate("wait_range_mins", "10–15 minutes", { min: 10, max: 15 });
    waitMinutesOnly = "10–15";
    progressStep = 3;
  } else if (totalPatientsAhead === 3) {
    estimatedWaitText = qsTranslate("wait_range_mins", "15–20 minutes", { min: 15, max: 20 });
    waitMinutesOnly = "15–20";
    progressStep = 2;
  } else {
    const minWait = totalPatientsAhead * 5;
    const maxWait = Math.round((totalPatientsAhead * 7.5) / 5) * 5;
    estimatedWaitText = qsTranslate("wait_range_mins", `${minWait}–${maxWait} minutes`, { min: minWait, max: maxWait });
    waitMinutesOnly = `${minWait}–${maxWait}`;
    progressStep = 1;
  }

  const isTurnApproaching = totalPatientsAhead <= 1;
  return {
    tokenId: normalizedId,
    status: "waiting",
    statusLabel: qsTranslate("status_waiting", "Waiting"),
    patientsAhead: totalPatientsAhead,
    patientsAheadDisplay: String(totalPatientsAhead).padStart(2, "0"),
    estimatedWaitText,
    waitMinutesOnly,
    waitUnit,
    progressStep,
    isTurnApproaching,
    isYourTurn: false,
    room: roomLabel,
    doctorName: docMeta.name,
    note: isTurnApproaching
      ? qsTranslate("alert_approaching_msg", `You are next in line. Please stay near Consultation ${roomLabel}.`, { room: roomLabel })
      : qsTranslate("status_sub_registered", "You're registered. We'll take it from here.")
  };
}

/**
 * Returns combined unified administrative metrics & rows across today's queue + appointments.
 */
function getAdministrativeSnapshot() {
  const state = getQueueState();
  const appointments = getAppointments();
  const todayISO = getTodayDateISO();

  const appointmentMapByToken = new Map();
  appointments.forEach((a) => {
    if (a.date === todayISO) {
      appointmentMapByToken.set(a.tokenId, a);
    }
  });

  // Build unified roster combining today's queue tokens and future confirmed appointments
  const rows = [];
  const seenTokens = new Set();

  state.tokens.forEach((t) => {
    seenTokens.add(t.token_id);
    const linked = appointmentMapByToken.get(t.token_id) || null;
    rows.push({
      tokenId: t.token_id,
      order: t.order,
      appointmentId: linked ? linked.id : (t.appointmentId || null),
      visitorName: (linked && linked.visitorName) || t.visitorName || `Walk-in #${t.token_id}`,
      departmentKey: (linked && linked.departmentKey) || t.departmentKey || "dept_general",
      timeSlotKey: (linked && linked.timeSlotKey) || t.timeSlotKey || null,
      date: (linked && linked.date) || todayISO,
      status: normalizeQueueStatus(t.status),
      isAppointment: Boolean(linked || t.isAppointment),
      isNext: t.token_id === state.next_token && t.status === "waiting",
      notes: (linked && linked.notes) || t.note || "",
      cancellationReason: (linked && linked.cancellationReason) || t.cancellationReason || "",
      cancelledAt: (linked && linked.cancelledAt) || t.cancelled_at || null
    });
  });

  appointments.forEach((apt) => {
    if (!seenTokens.has(apt.tokenId) || apt.date !== todayISO) {
      rows.push({
        tokenId: apt.tokenId,
        order: 999,
        appointmentId: apt.id,
        visitorName: apt.visitorName,
        departmentKey: apt.departmentKey,
        timeSlotKey: apt.timeSlotKey,
        date: apt.date,
        status: normalizeQueueStatus(apt.status),
        isAppointment: true,
        isNext: false,
        notes: apt.notes || "",
        cancellationReason: apt.cancellationReason || "",
        cancelledAt: apt.cancelledAt || null
      });
    }
  });

  const todayRows = rows.filter(r => r.date === todayISO);
  const totalRegisteredToday = todayRows.length;
  const todaysBookedAppointmentsCount = appointments.filter(a => a.date === todayISO).length;
  const waitingCount = state.tokens.filter(t => t.status === "waiting").length;
  const completedCount = state.tokens.filter(t => t.status === "completed").length;
  const cancelledCount = rows.filter(r => r.status === "cancelled").length;
  const noShowCount = rows.filter(r => r.status === "no_show").length;
  const confirmedFutureCount = rows.filter(r => r.status === "confirmed").length;

  // Dynamic clinic average waiting time based on active queue depth
  const perPatientAvg = state.avg_mins_per_patient || 6;
  const avgWaitMins = waitingCount > 0 ? Math.round(((waitingCount + 1) / 2) * perPatientAvg) : 0;

  return {
    metrics: {
      currentToken: state.current_token || "None",
      nextToken: state.next_token || "None",
      waitingCount,
      totalRegisteredToday,
      todaysAppointmentsCount: todaysBookedAppointmentsCount || totalRegisteredToday,
      completedCount,
      cancelledCount,
      noShowCount,
      confirmedFutureCount,
      avgWaitMins,
      doctorAvailability: state.doctor_availability || "available"
    },
    doctor: getDoctorInfo("dept_general"),
    rows
  };
}

if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    initFirestoreListener();
  });
}

window.QueueService = {
  APPOINTMENT_STATUSES,
  DOCTOR_AVAILABILITY_STATES,
  CLINIC_DOCTORS,
  getQueueState,
  saveQueueState,
  resetQueueState,
  callPatient,
  completeCurrentConsultation,
  markNoShow,
  cancelQueueToken,
  getTokenQueueInfo,
  isValidTokenInQueue,
  getTodayDateISO,
  getAppointments,
  getSlotAvailability,
  bookAppointment,
  cancelAppointment,
  cancelAppointmentAsync,
  getDoctorInfo,
  setDoctorAvailability,
  getAdministrativeSnapshot,
  syncToFirestore,
  initFirestoreListener
};
