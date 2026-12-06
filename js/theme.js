/**
 * Clinic Queue Tracking System - Light & Dark Theme Manager
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Manages user and OS-preferred color themes ("light" | "dark"),
 * persists choices cleanly in localStorage, updates Android/Windows
 * browser theme-color metadata, enables smooth transitions post-load
 * (zero FOUC / flicker), and syncs across tabs.
 */

const THEME_STORAGE_KEY = "clinic_preferred_theme";
const LARGE_TEXT_STORAGE_KEY = "clinic_large_text_mode";
const LIGHT_META_COLOR = "#f7f9ff";
const DARK_META_COLOR = "#110e16";

function tTheme(key, fallback) {
  if (typeof window !== "undefined" && window.I18n) {
    return window.I18n.t(key);
  }
  return fallback;
}

/**
 * Resolves the initial theme cleanly: saved manual override > OS preference > light.
 * @returns {"light"|"dark"}
 */
function resolvePreferredTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch (e) {}

  if (typeof window !== "undefined" && window.matchMedia) {
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
  }
  return "light";
}

function getCurrentTheme() {
  if (typeof document !== "undefined" && document.documentElement) {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
  }
  return resolvePreferredTheme();
}

/**
 * Updates browser address-bar theme-color meta tag (for Android Chrome & Edge/PWA).
 * @param {"light"|"dark"} theme
 */
function syncMetaThemeColor(theme) {
  if (typeof document === "undefined") return;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta && document.head) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    document.head.appendChild(meta);
  }
  if (meta) {
    meta.setAttribute("content", theme === "dark" ? DARK_META_COLOR : LIGHT_META_COLOR);
  }
}

/**
 * Updates all toggle buttons' icons, aria-pressed states, and localized labels.
 * @param {"light"|"dark"} theme
 */
function syncToggleButtonsUI(theme) {
  if (typeof document === "undefined") return;
  const isDark = theme === "dark";
  const labelText = isDark
    ? tTheme("theme_toggle_to_light", "Light Mode")
    : tTheme("theme_toggle_to_dark", "Dark Mode");

  document.querySelectorAll(".theme-toggle-btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(isDark));
    btn.setAttribute("aria-label", labelText);
    btn.setAttribute("title", labelText);
    const labelNode = btn.querySelector(".theme-toggle-text");
    if (labelNode) {
      labelNode.textContent = labelText;
    }
  });
}

/**
 * Applies a theme to the document root.
 * @param {"light"|"dark"} theme
 * @param {boolean} [persist=false]
 * @param {boolean} [notify=false]
 */
function applyTheme(theme, persist = false, notify = false) {
  const safeTheme = theme === "dark" ? "dark" : "light";

  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.setAttribute("data-theme", safeTheme);
    document.documentElement.style.colorScheme = safeTheme;
  }

  syncMetaThemeColor(safeTheme);
  syncToggleButtonsUI(safeTheme);

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
    } catch (e) {}
  }

  if (notify && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("clinic_theme_changed", { detail: safeTheme }));
  }
}

function toggleTheme() {
  const next = getCurrentTheme() === "dark" ? "light" : "dark";
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.classList.add("theme-animating");
    setTimeout(() => {
      document.documentElement.classList.remove("theme-animating");
    }, 320);
  }
  applyTheme(next, true, true);
  if (typeof window !== "undefined" && window.ClinicToast) {
    const msg = next === "dark"
      ? tTheme("toast_theme_dark", "Switched to Dark Mode")
      : tTheme("toast_theme_light", "Switched to Light Mode");
    window.ClinicToast.show(msg, "info");
  }
}

function initThemeControls() {
  const initial = resolvePreferredTheme();
  applyTheme(initial, false, false);

  if (typeof document !== "undefined") {
    document.querySelectorAll(".theme-toggle-btn").forEach((btn) => {
      if (!btn.dataset.themeBound) {
        btn.dataset.themeBound = "1";
        btn.addEventListener("click", toggleTheme);
      }
    });
  }

  // Listen for OS color-scheme changes if user has NOT saved an explicit manual preference
  if (typeof window !== "undefined" && window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemThemeChange = (e) => {
      let hasManual = false;
      try {
        hasManual = Boolean(localStorage.getItem(THEME_STORAGE_KEY));
      } catch (err) {}
      if (!hasManual) {
        applyTheme(e.matches ? "dark" : "light", false, false);
      }
    };
    if (mq.addEventListener) {
      mq.addEventListener("change", onSystemThemeChange);
    }
  }

  // Re-translate button label whenever regional language changes
  if (typeof window !== "undefined" && window.I18n) {
    window.I18n.onLanguageChange(() => {
      syncToggleButtonsUI(getCurrentTheme());
    });
  }
}

// Cross-tab theme sync
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark")) {
      applyTheme(e.newValue, false, false);
    }
  });
}

  // Expose Large-Text Accessibility helper for Elderly & Kiosk Patient Preferences
  window.ThemeManager = {
    resolvePreferredTheme,
    getCurrentTheme,
    applyTheme,
    toggleTheme,
    initThemeControls,
    getLargeTextEnabled() {
      try {
        return localStorage.getItem(LARGE_TEXT_STORAGE_KEY) === "true";
      } catch (e) {
        return false;
      }
    },
    setLargeTextEnabled(enabled) {
      const val = Boolean(enabled);
      try {
        localStorage.setItem(LARGE_TEXT_STORAGE_KEY, String(val));
      } catch (e) {}
      if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.setAttribute("data-large-text", val ? "true" : "false");
      }
      return val;
    }
  };
