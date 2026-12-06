/**
 * Clinic Queue Tracking System - Shared Queue Service
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Single source of truth for queue data calculations and queue progression.
 * Connects directly to Cloud Firestore when Firebase is live,
 * with automatic local storage fallback for offline/instant testing.
 */

const QUEUE_STORAGE_KEY = "clinic_queue_state";

// Baseline sample queue data matching requirements
const DEFAULT_QUEUE_STATE = {
  current_token: "021",
  current_status: "calling",
  next_token: "022",
  total_waiting: 4,
  doctor_room: "Room 1",
  avg_mins_per_patient: 6,
  last_updated: new Date().toISOString(),
  tokens: [
    { token_id: "021", order: 1, status: "calling", note: "Now being called in Room 1" },
    { token_id: "022", order: 2, status: "waiting", note: "Next in line" },
    { token_id: "023", order: 3, status: "waiting", note: "In waiting area" },
    { token_id: "024", order: 4, status: "waiting", note: "In waiting area" },
    { token_id: "025", order: 5, status: "waiting", note: "In waiting area (Demo target token)" }
  ]
};

let firestoreListenerActive = false;

/**
 * Retrieves the current queue state from storage or initializes defaults.
 * @returns {object} Queue state object
 */
function getQueueState() {
  try {
    const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (err) {
    console.warn("Storage read failed, using defaults:", err);
  }
  saveQueueState(DEFAULT_QUEUE_STATE);
  return DEFAULT_QUEUE_STATE;
}

/**
 * Saves the queue state to storage and syncs to Firestore if live.
 * @param {object} state 
 */
function saveQueueState(state) {
  try {
    state.last_updated = new Date().toISOString();
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(state));

    // Dispatch a local custom event so this same tab/window knows storage changed
    window.dispatchEvent(new CustomEvent("clinic_queue_updated", { detail: state }));
  } catch (err) {
    console.error("Failed to save queue state:", err);
  }
}

/**
 * Syncs the entire queue state to Firestore.
 * @param {object} state 
 */
async function syncToFirestore(state) {
  if (!window.FirebaseBridge || !window.FirebaseBridge.isFirebaseConfigured()) {
    return;
  }
  try {
    const { doc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
    const fb = await window.FirebaseBridge.initializeFirebase();
    if (fb && fb.db) {
      await setDoc(doc(fb.db, "metadata", "clinic_queue"), {
        current_token: state.current_token,
        current_status: state.current_status,
        next_token: state.next_token,
        total_waiting: state.total_waiting,
        doctor_room: state.doctor_room,
        avg_mins_per_patient: state.avg_mins_per_patient,
        last_updated: state.last_updated,
        tokens: state.tokens
      }, { merge: true });
      console.log("☁️ Real-time Firestore queue synchronized.");
    }
  } catch (err) {
    console.warn("Firestore sync error (check firestore.rules):", err);
  }
}

/**
 * Initializes a real-time listener to Firestore to keep patients and staff updated.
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
            console.log("📡 Received real-time queue update from Cloud Firestore.");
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
 * Resets the queue state to initial default (021 calling, 022-025 waiting).
 */
function resetQueueState() {
  const fresh = JSON.parse(JSON.stringify(DEFAULT_QUEUE_STATE));
  fresh.last_updated = new Date().toISOString();
  saveQueueState(fresh);
  syncToFirestore(fresh);
  return fresh;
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
 * Advances the queue by calling a specific patient token, or the next in line.
 * @param {string} [tokenId] - Optional specific token to call (e.g. "022")
 * @returns {{ success: boolean, calledToken?: string, nextToken?: string, totalWaiting?: number, error?: string }}
 */
function callPatient(tokenId) {
  const state = getQueueState();

  // 1. Identify which token to call
  let targetToken = null;
  if (tokenId) {
    const normalized = tokenId.trim().padStart(3, "0");
    targetToken = state.tokens.find(t => t.token_id === normalized && t.status === "waiting");
    if (!targetToken) {
      return {
        success: false,
        error: qsTranslate("err_token_not_waiting", `Token #${tokenId} is not waiting in the queue.`, { token: tokenId })
      };
    }
  } else {
    // Call the first waiting token in order
    targetToken = state.tokens.find(t => t.status === "waiting");
    if (!targetToken) {
      return {
        success: false,
        error: qsTranslate("err_no_more_waiting", "No more waiting patients in today's queue!")
      };
    }
  }

  // 2. Mark previous calling token as completed
  const previousCalling = state.tokens.find(t => t.token_id === state.current_token);
  if (previousCalling) {
    previousCalling.status = "completed";
    previousCalling.completed_at = new Date().toISOString();
  }

  // 3. Update target token to calling
  targetToken.status = "calling";
  targetToken.called_at = new Date().toISOString();
  state.current_token = targetToken.token_id;
  state.current_status = "calling";

  // 4. Determine new next token
  const nextWaiting = state.tokens.find(t => t.status === "waiting");
  state.next_token = nextWaiting ? nextWaiting.token_id : "None";

  // 5. Update total waiting count
  const waitingCount = state.tokens.filter(t => t.status === "waiting").length;
  state.total_waiting = waitingCount;

  // 6. Save locally and sync to Cloud Firestore
  saveQueueState(state);
  syncToFirestore(state);

  return {
    success: true,
    calledToken: targetToken.token_id,
    nextToken: state.next_token,
    totalWaiting: state.total_waiting
  };
}

/**
 * Looks up a specific token and calculates its current queue metrics.
 * @param {string} tokenId - e.g. "025"
 * @returns {object|null} Computed token metrics or null if not found
 */
function getTokenQueueInfo(tokenId) {
  if (!tokenId) return null;

  const normalizedId = tokenId.trim().padStart(3, "0");
  const state = getQueueState();

  const tokenObj = state.tokens.find(t => t.token_id === normalizedId);
  if (!tokenObj) {
    return null;
  }

  const roomLabel = (!state.doctor_room || state.doctor_room === "Room 1")
    ? qsTranslate("room_name", "Room 1")
    : state.doctor_room;

  // 1. If completed
  if (tokenObj.status === "completed") {
    return {
      tokenId: normalizedId,
      status: "completed",
      statusLabel: qsTranslate("status_completed", "Consultation Completed"),
      patientsAhead: 0,
      patientsAheadDisplay: "00",
      estimatedWaitText: qsTranslate("wait_completed", "Completed"),
      waitMinutesOnly: "0",
      waitUnit: qsTranslate("unit_mins", "mins"),
      progressStep: 5,
      isTurnApproaching: false,
      isYourTurn: false,
      room: roomLabel,
      note: qsTranslate("status_completed", "Consultation Completed")
    };
  }

  // 2. If currently being called by doctor
  const isCurrentlyCalling = (state.current_token === normalizedId) || (tokenObj.status === "calling");

  if (isCurrentlyCalling) {
    return {
      tokenId: normalizedId,
      status: "calling",
      statusLabel: qsTranslate("status_calling", "Now Being Called"),
      patientsAhead: 0,
      patientsAheadDisplay: "00",
      estimatedWaitText: qsTranslate("wait_now", "Now (Your Turn!)"),
      waitMinutesOnly: "0",
      waitUnit: qsTranslate("unit_mins", "mins"),
      progressStep: 5,
      isTurnApproaching: true,
      isYourTurn: true,
      room: roomLabel,
      note: qsTranslate("alert_now_msg", `Token #${normalizedId}: Please proceed immediately to Consultation ${roomLabel}.`, { token: normalizedId, room: roomLabel })
    };
  }

  // 3. Count active consultations ahead:
  // a) Tokens in line waiting with an earlier order number
  const waitingAhead = state.tokens.filter(t => 
    t.status === "waiting" && t.order < tokenObj.order
  ).length;

  // b) Active token currently in consultation with the doctor (if any)
  const activeDoctorConsultation = state.tokens.find(t => 
    t.token_id === state.current_token && t.status === "calling"
  );
  const currentCallingCount = (activeDoctorConsultation && activeDoctorConsultation.token_id !== normalizedId) ? 1 : 0;
  
  const totalPatientsAhead = waitingAhead + currentCallingCount;

  // 4. Calculate estimated waiting-time range (5 to 7.5 mins per consultation)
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
    // 4 or more patients ahead (e.g. 4 ahead -> 20-30 mins)
    const minWait = totalPatientsAhead * 5;
    const maxWait = Math.round((totalPatientsAhead * 7.5) / 5) * 5;
    estimatedWaitText = qsTranslate("wait_range_mins", `${minWait}–${maxWait} minutes`, { min: minWait, max: maxWait });
    waitMinutesOnly = `${minWait}–${maxWait}`;
    progressStep = 1;
  }

  const patientsAheadDisplay = String(totalPatientsAhead).padStart(2, "0");
  
  // Turn approaching when 1 patient ahead or next in line
  const isTurnApproaching = totalPatientsAhead <= 1;

  return {
    tokenId: normalizedId,
    status: tokenObj.status,
    statusLabel: qsTranslate("status_waiting", "Waiting"),
    patientsAhead: totalPatientsAhead,
    patientsAheadDisplay: patientsAheadDisplay,
    estimatedWaitText: estimatedWaitText,
    waitMinutesOnly: waitMinutesOnly,
    waitUnit: waitUnit,
    progressStep: progressStep,
    isTurnApproaching: isTurnApproaching,
    isYourTurn: false,
    room: roomLabel,
    note: isTurnApproaching
      ? qsTranslate("alert_approaching_msg", `You are next in line. Please stay near Consultation ${roomLabel}.`, { room: roomLabel })
      : qsTranslate("status_sub_registered", "You're registered. We'll take it from here.")
  };
}

// Start listener if Firebase is available
if (typeof window !== "undefined") {
  window.addEventListener("DOMContentLoaded", () => {
    initFirestoreListener();
  });
}

// Export for app scripts
window.QueueService = {
  getQueueState,
  saveQueueState,
  resetQueueState,
  callPatient,
  getTokenQueueInfo,
  syncToFirestore,
  initFirestoreListener
};
