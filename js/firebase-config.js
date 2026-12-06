/**
 * Clinic Queue Tracking System - Firebase Configuration & Role-Based Auth Bridge
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Initializes Firebase App, Authentication, and Cloud Firestore.
 * Provides strictly separated login methods for Patients and Receptionists,
 * ensuring a Patient account can ONLY access the Patient Desk and a
 * Receptionist account can ONLY access the Receptionist Desk.
 */

// 1. Firebase Project Configuration
// Project ID: clinic-queue-tracker-a3b1b
// Public Web App credentials from Firebase Console:
// https://console.firebase.google.com/project/clinic-queue-tracker-a3b1b/settings/general
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "clinic-queue-tracker-a3b1b.firebaseapp.com",
  projectId: "clinic-queue-tracker-a3b1b",
  storageBucket: "clinic-queue-tracker-a3b1b.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Check if valid Firebase credentials have been configured
function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY" &&
    firebaseConfig.projectId !== "YOUR_PROJECT_ID"
  );
}

// Global Firebase service references
let app = null;
let auth = null;
let db = null;

// Per-tab session storage key so auth stays strictly isolated per session/role
const SESSION_AUTH_KEY = "clinic_active_auth_session";
const LEGACY_STAFF_AUTH_KEY = "clinic_reception_auth_session";

// Dedicated Demo Accounts (Strictly Separated by Role)
const DEMO_STAFF_ACCOUNTS = {
  "reception@clinic.com": {
    uid: "staff-patna-001",
    email: "reception@clinic.com",
    password: "clinic123",
    displayName: "Patna Clinic Reception Desk",
    role: "receptionist"
  }
};

const DEMO_PATIENT_ACCOUNTS = {
  "patient@clinic.com": {
    uid: "patient-demo-001",
    email: "patient@clinic.com",
    password: "patient123",
    displayName: "Registered Patient",
    role: "patient",
    defaultToken: null
  },
  "patient021@clinic.com": {
    uid: "patient-021",
    email: "patient021@clinic.com",
    password: "patient123",
    displayName: "Patient (Token #021)",
    role: "patient",
    defaultToken: "021"
  },
  "patient022@clinic.com": {
    uid: "patient-022",
    email: "patient022@clinic.com",
    password: "patient123",
    displayName: "Patient (Token #022)",
    role: "patient",
    defaultToken: "022"
  },
  "patient023@clinic.com": {
    uid: "patient-023",
    email: "patient023@clinic.com",
    password: "patient123",
    displayName: "Patient (Token #023)",
    role: "patient",
    defaultToken: "023"
  },
  "patient024@clinic.com": {
    uid: "patient-024",
    email: "patient024@clinic.com",
    password: "patient123",
    displayName: "Patient (Token #024)",
    role: "patient",
    defaultToken: "024"
  },
  "patient025@clinic.com": {
    uid: "patient-025",
    email: "patient025@clinic.com",
    password: "patient123",
    displayName: "Patient (Token #025)",
    role: "patient",
    defaultToken: "025"
  }
};

/**
 * Initializes Firebase SDK if configured.
 */
async function initializeFirebase() {
  // Clean up any stale legacy auth key so users always go through role-isolated login
  try {
    localStorage.removeItem(LEGACY_STAFF_AUTH_KEY);
  } catch (e) {}

  if (isFirebaseConfigured()) {
    try {
      const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
      const { getAuth, setPersistence, browserSessionPersistence } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
      const { getFirestore } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");

      app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      await setPersistence(auth, browserSessionPersistence);
      db = getFirestore(app);

      console.log("✅ Firebase initialized successfully with Cloud Firestore & Session Auth.");
      return { isLive: true, app, auth, db };
    } catch (err) {
      console.warn("⚠️ Failed to load Firebase CDN, falling back to local mode:", err);
    }
  } else {
    console.log("ℹ️ Running in Local Role-Auth Mode. Add Firebase credentials in js/firebase-config.js to connect live Cloud Firestore.");
  }

  return { isLive: false, app: null, auth: null, db: null };
}

// Auth state listeners registry
const authListeners = [];

function notifyAuthListeners(user) {
  authListeners.forEach((cb) => {
    try {
      cb(user);
    } catch (err) {
      console.warn("Auth listener notification error:", err);
    }
  });
}

/**
 * Resolves a shorthand patient login ID (e.g. "token025" -> "patient025@clinic.com").
 * @param {string} rawId
 * @returns {string}
 */
function normalizePatientIdentifier(rawId) {
  const cleaned = (rawId || "").trim().toLowerCase();
  const tokenMatch = cleaned.match(/^(?:token)?(02[1-5])$/);
  if (tokenMatch) {
    return `patient${tokenMatch[1]}@clinic.com`;
  }
  return cleaned;
}

/**
 * Determines whether an email belongs to clinic staff.
 * @param {string} email
 * @returns {boolean}
 */
function isStaffEmail(email) {
  const normalized = (email || "").trim().toLowerCase();
  return Boolean(
    DEMO_STAFF_ACCOUNTS[normalized] ||
    normalized.startsWith("reception") ||
    normalized.startsWith("staff") ||
    normalized.startsWith("admin")
  );
}

/**
 * Returns the currently active authenticated session object or null.
 * @returns {{ uid: string, email: string, displayName: string, role: "patient"|"receptionist", defaultToken?: string|null } | null}
 */
function getCurrentUser() {
  try {
    const saved = sessionStorage.getItem(SESSION_AUTH_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && (parsed.role === "patient" || parsed.role === "receptionist")) {
        return parsed;
      }
    }
  } catch (e) {}
  return null;
}

/**
 * Persists authenticated session for the current tab and notifies listeners.
 * @param {object|null} user
 */
function setSessionUser(user) {
  if (user) {
    sessionStorage.setItem(SESSION_AUTH_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    sessionStorage.removeItem("clinic_current_token");
  }
  notifyAuthListeners(user);
  window.dispatchEvent(new CustomEvent("clinic_auth_updated", { detail: user }));
}

function i18nError(key, fallback) {
  const msg = (typeof window !== "undefined" && window.I18n) ? window.I18n.t(key) : fallback;
  const err = new Error(msg);
  err.i18nKey = key;
  return err;
}

/**
 * Patient Authentication: Sign In (Strictly Patient Role Only)
 * Rejects staff credentials and unlocks ONLY the Patient Desk.
 * @param {string} identifier - Patient email (e.g. patient@clinic.com) or token ID (e.g. token025)
 * @param {string} password - Patient passcode
 */
async function loginPatient(identifier, password) {
  const normalizedId = normalizePatientIdentifier(identifier);

  // Prevent staff account from signing into Patient Login
  if (isStaffEmail(normalizedId)) {
    const error = i18nError(
      "err_role_staff_in_patient",
      "This is a Staff account. Staff credentials cannot be used here — please switch to Receptionist Login."
    );
    error.code = "auth/role-mismatch";
    throw error;
  }

  if (isFirebaseConfigured() && auth) {
    const { signInWithEmailAndPassword } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
    const cred = await signInWithEmailAndPassword(auth, normalizedId, password);
    const patientUser = {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName || "Registered Patient",
      role: "patient",
      defaultToken: null
    };
    setSessionUser(patientUser);
    return { user: patientUser };
  }

  const account = DEMO_PATIENT_ACCOUNTS[normalizedId];
  if (account && password === account.password) {
    const patientUser = {
      uid: account.uid,
      email: account.email,
      displayName: account.displayName,
      role: "patient",
      defaultToken: account.defaultToken
    };
    setSessionUser(patientUser);
    return { user: patientUser };
  }

  const error = i18nError(
    "err_invalid_patient",
    "Invalid patient credentials. (Demo patient: patient@clinic.com / patient123)"
  );
  error.code = "auth/invalid-credential";
  throw error;
}

/**
 * Receptionist Authentication: Sign In (Strictly Receptionist Role Only)
 * Rejects patient credentials and unlocks ONLY the Receptionist Desk.
 * @param {string} email - Staff email (e.g. reception@clinic.com)
 * @param {string} password - Staff password
 */
async function loginReceptionist(email, password) {
  const cleanEmail = (email || "").trim().toLowerCase();

  // Prevent patient accounts from logging into Receptionist Desk
  const maybePatient = normalizePatientIdentifier(cleanEmail);
  if (DEMO_PATIENT_ACCOUNTS[maybePatient]) {
    const error = i18nError(
      "err_role_patient_in_staff",
      "Access Denied: Patient accounts cannot sign in to the Receptionist Desk. Please use Patient Login."
    );
    error.code = "auth/role-mismatch";
    throw error;
  }

  if (isFirebaseConfigured() && auth) {
    if (!isStaffEmail(cleanEmail)) {
      const error = i18nError(
        "err_unauthorized_role",
        "Access Denied: This account is not authorized as reception staff."
      );
      error.code = "auth/unauthorized-role";
      throw error;
    }
    const { signInWithEmailAndPassword } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const staffUser = {
      uid: cred.user.uid,
      email: cred.user.email,
      displayName: cred.user.displayName || "Patna Clinic Reception Desk",
      role: "receptionist"
    };
    setSessionUser(staffUser);
    return { user: staffUser };
  }

  const staffAccount = DEMO_STAFF_ACCOUNTS[cleanEmail];
  if (staffAccount && password === staffAccount.password) {
    const staffUser = {
      uid: staffAccount.uid,
      email: staffAccount.email,
      displayName: staffAccount.displayName,
      role: "receptionist"
    };
    setSessionUser(staffUser);
    return { user: staffUser };
  }

  const error = i18nError(
    "err_invalid_staff",
    "Invalid staff credentials. (Demo staff: reception@clinic.com / clinic123)"
  );
  error.code = "auth/invalid-credential";
  throw error;
}

/**
 * Unified Sign Out (Clears whichever role session is active)
 */
async function logout() {
  if (isFirebaseConfigured() && auth) {
    const { signOut } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");
    await signOut(auth);
  }
  try {
    localStorage.removeItem(LEGACY_STAFF_AUTH_KEY);
  } catch (e) {}
  setSessionUser(null);
  return true;
}

/**
 * Alias preserved for backward compatibility
 */
async function logoutReceptionist() {
  return await logout();
}

/**
 * Role-Aware Authentication State Observer
 * @param {Function} callback - Invoked whenever active session changes
 */
async function observeAuthState(callback) {
  if (typeof callback === "function") {
    if (!authListeners.includes(callback)) {
      authListeners.push(callback);
    }
    // Immediately invoke with current per-tab session state
    callback(getCurrentUser());
  }
}

// Export for app usage
window.FirebaseBridge = {
  firebaseConfig,
  isFirebaseConfigured,
  initializeFirebase,
  getCurrentUser,
  loginPatient,
  loginReceptionist,
  logout,
  logoutReceptionist,
  observeAuthState
};
