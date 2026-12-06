/**
 * Clinic Queue Tracking System - Shared Accessible UI Components
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Centralizes XSS escaping, WCAG accessible multi-cue status badges
 * (Blue Confirmed, Amber Waiting, Purple In Consultation, Green Completed,
 * Red Cancelled, Grey No Show), doctor availability pills, and the shared
 * appointment cancellation confirmation modal.
 */

(function initClinicUIComponents() {
  function tr(key, fallback, params) {
    if (typeof window !== "undefined" && window.I18n) {
      return window.I18n.t(key, params);
    }
    return fallback;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const STATUS_META = {
    confirmed: {
      css: "confirmed",
      icon: "✓",
      i18nKey: "status_confirmed",
      fallback: "Confirmed"
    },
    waiting: {
      css: "waiting",
      icon: "⏳",
      i18nKey: "status_waiting",
      fallback: "Waiting"
    },
    calling: {
      css: "in_consultation",
      icon: "🩺",
      i18nKey: "status_in_consultation",
      fallback: "In Consultation"
    },
    in_consultation: {
      css: "in_consultation",
      icon: "🩺",
      i18nKey: "status_in_consultation",
      fallback: "In Consultation"
    },
    completed: {
      css: "completed",
      icon: "✔",
      i18nKey: "status_completed",
      fallback: "Completed"
    },
    cancelled: {
      css: "cancelled",
      icon: "✕",
      i18nKey: "status_cancelled",
      fallback: "Cancelled"
    },
    no_show: {
      css: "no_show",
      icon: "⊘",
      i18nKey: "status_no_show",
      fallback: "No Show"
    }
  };

  const DOCTOR_AVAIL_META = {
    available: {
      css: "available",
      icon: "●",
      i18nKey: "doc_avail_available",
      fallback: "Available"
    },
    in_consultation: {
      css: "in_consultation",
      icon: "🩺",
      i18nKey: "doc_avail_in_consultation",
      fallback: "In Consultation"
    },
    on_break: {
      css: "on_break",
      icon: "☕",
      i18nKey: "doc_avail_on_break",
      fallback: "On Break"
    },
    off_duty: {
      css: "off_duty",
      icon: "○",
      i18nKey: "doc_avail_off_duty",
      fallback: "Off Duty"
    }
  };

  /**
   * Normalizes status string consistently.
   */
  function normalizeStatusKey(raw) {
    if (!raw) return "waiting";
    if (raw === "calling") return "in_consultation";
    return STATUS_META[raw] ? raw : "waiting";
  }

  /**
   * Renders an accessible HTML status pill (Color + Icon + Text, never color alone).
   */
  function renderStatusBadgeHtml(rawStatus, extraClass = "") {
    const key = normalizeStatusKey(rawStatus);
    const meta = STATUS_META[key] || STATUS_META.waiting;
    const label = tr(meta.i18nKey, meta.fallback);
    const cls = ["status-pill", meta.css, extraClass].filter(Boolean).join(" ");
    return `<span class="${cls}" data-status="${meta.css}"><span class="status-icon" aria-hidden="true">${meta.icon}</span><span>${escapeHtml(label)}</span></span>`;
  }

  /**
   * Updates an existing `.status-pill` container element safely with icon + text.
   */
  function applyStatusBadgeElement(pillEl, rawStatus, customLabel) {
    if (!pillEl) return;
    const key = normalizeStatusKey(rawStatus);
    const meta = STATUS_META[key] || STATUS_META.waiting;
    const label = customLabel || tr(meta.i18nKey, meta.fallback);
    pillEl.className = `status-pill ${meta.css}`;
    pillEl.innerHTML = `<span class="status-icon" aria-hidden="true">${meta.icon}</span><span>${escapeHtml(label)}</span>`;
  }

  /**
   * Renders live doctor availability pill HTML (Color + Icon + Label).
   */
  function renderDoctorAvailabilityHtml(availKey) {
    const meta = DOCTOR_AVAIL_META[availKey] || DOCTOR_AVAIL_META.available;
    const label = tr(meta.i18nKey, meta.fallback);
    return `<span class="doctor-avail-pill ${meta.css}"><span aria-hidden="true">${meta.icon}</span> <span>${escapeHtml(label)}</span></span>`;
  }

  /**
   * Formats ISO timestamps nicely using the user's active locale.
   */
  function formatTimestamp(isoStr) {
    if (!isoStr) return "";
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return String(isoStr);
      return d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return String(isoStr);
    }
  }

  window.ClinicUI = {
    STATUS_META,
    DOCTOR_AVAIL_META,
    escapeHtml,
    normalizeStatusKey,
    renderStatusBadgeHtml,
    applyStatusBadgeElement,
    renderDoctorAvailabilityHtml,
    formatTimestamp
  };
})();
