/**
 * Clinic Queue Tracking System - Modern UI/UX Interactions & Accessibility
 * Author: Vivek Kumar (MSOT B.Tech CSE)
 * 
 * Purpose:
 * Enhances responsiveness, tactile micro-interactions, keyboard navigation,
 * scroll-triggered reveals, passive parallax depth, and live feedback toasts
 * while honoring prefers-reduced-motion and avoiding third-party bloat.
 */

(function initClinicEnhancements() {
  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // =========================================================================
  // 1. Accessible Live Feedback Toast System
  // =========================================================================
  let toastContainer = null;
  let toastDismissTimer = null;

  function ensureToastElement() {
    if (typeof document === "undefined") return null;
    if (toastContainer) return toastContainer;
    toastContainer = document.getElementById("clinicToast");
    if (!toastContainer) {
      toastContainer = document.createElement("div");
      toastContainer.id = "clinicToast";
      toastContainer.className = "clinic-toast";
      toastContainer.setAttribute("role", "status");
      toastContainer.setAttribute("aria-live", "polite");
      document.body.appendChild(toastContainer);
    }
    return toastContainer;
  }

  function showToast(message, type = "info") {
    if (!message || typeof document === "undefined") return;
    const el = ensureToastElement();
    if (!el) return;

    if (toastDismissTimer) {
      clearTimeout(toastDismissTimer);
      toastDismissTimer = null;
    }

    el.textContent = message;
    el.className = `clinic-toast visible toast-${type}`;

    toastDismissTimer = setTimeout(() => {
      el.classList.remove("visible");
      toastDismissTimer = null;
    }, 3200);
  }

  window.ClinicToast = { show: showToast };

  // =========================================================================
  // 2. WAI-ARIA Tablist Keyboard Navigation (ArrowLeft / Right / Home / End)
  // =========================================================================
  function bindTablistKeyboardSupport() {
    if (typeof document === "undefined") return;

    document.addEventListener("keydown", (e) => {
      const tab = e.target && e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (!tab) return;

      const tablist = tab.closest('[role="tablist"]');
      if (!tablist) return;

      const tabs = Array.from(tablist.querySelectorAll('[role="tab"]')).filter(
        el => !el.disabled && el.offsetParent !== null
      );
      if (tabs.length < 2) return;

      const idx = tabs.indexOf(tab);
      let nextIdx = -1;

      if (e.key === "ArrowRight") {
        nextIdx = (idx + 1) % tabs.length;
      } else if (e.key === "ArrowLeft") {
        nextIdx = (idx - 1 + tabs.length) % tabs.length;
      } else if (e.key === "Home") {
        nextIdx = 0;
      } else if (e.key === "End") {
        nextIdx = tabs.length - 1;
      }

      if (nextIdx !== -1) {
        e.preventDefault();
        tabs[nextIdx].focus();
        tabs[nextIdx].click();
      }
    });
  }

  // =========================================================================
  // 3. Turn Approaching Modal: Escape Dismissal & Focus Restoration
  // =========================================================================
  let lastTriggerEl = null;

  function bindDialogKeyboardSupport() {
    if (typeof document === "undefined") return;

    const modal = document.getElementById("turnApproachingModal") || document.getElementById("turnApproachingView");
    const openBtn = document.getElementById("viewTurnStatusBtn");
    const closeBtn = document.getElementById("closeTurnStatusBtn");
    if (!modal || !closeBtn) return;

    if (openBtn) {
      openBtn.addEventListener("click", () => {
        lastTriggerEl = openBtn;
        requestAnimationFrame(() => {
          closeBtn.focus();
        });
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("visible")) {
        e.preventDefault();
        closeBtn.click();
        modal.classList.remove("visible");
        if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
          lastTriggerEl.focus();
        }
      }
    });

    closeBtn.addEventListener("click", () => {
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        setTimeout(() => lastTriggerEl.focus(), 50);
      }
    });
  }

  // =========================================================================
  // 4. Performant Scroll-Triggered Reveal Animations (IntersectionObserver)
  // =========================================================================
  function initScrollReveals() {
    if (typeof document === "undefined") return;
    const targets = document.querySelectorAll(".reveal-on-scroll");
    if (targets.length === 0) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -16px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
  }

  // =========================================================================
  // 5. Passive Scroll Parallax & Sticky Header Polish
  // =========================================================================
  function initScrollParallax() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (prefersReducedMotion()) return;

    let ticking = false;
    const updateScrollVars = () => {
      const y = window.scrollY || 0;
      const offset = Math.min(24, Math.round(y * 0.08));
      document.documentElement.style.setProperty("--ambient-parallax-y", `${offset}px`);
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateScrollVars);
        }
      },
      { passive: true }
    );
  }

  // =========================================================================
  // 6. Lightweight Tactile Button Ripple (Delegated, Auto-Cleaned)
  // =========================================================================
  function initButtonRipple() {
    if (typeof document === "undefined" || prefersReducedMotion()) return;

    document.addEventListener(
      "pointerdown",
      (e) => {
        const btn = e.target && e.target.closest
          ? e.target.closest(".btn-primary, .btn-patient-login, .btn-update-queue, .btn-call-patient")
          : null;
        if (!btn || btn.disabled) return;

        const rect = btn.getBoundingClientRect ? btn.getBoundingClientRect() : null;
        if (!rect || rect.width === 0) return;

        const ripple = document.createElement("span");
        ripple.className = "ui-btn-ripple";
        const size = Math.max(rect.width, rect.height);
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${(e.clientX || rect.left + rect.width / 2) - rect.left - size / 2}px`;
        ripple.style.top = `${(e.clientY || rect.top + rect.height / 2) - rect.top - size / 2}px`;

        btn.appendChild(ripple);
        ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
        setTimeout(() => {
          if (ripple.parentNode) ripple.remove();
        }, 600);
      },
      { passive: true }
    );
  }

  // =========================================================================
  // 7. Language Change Live Feedback Announcement
  // =========================================================================
  function bindLanguageToastFeedback() {
    if (typeof window === "undefined" || !window.I18n) return;
    window.I18n.onLanguageChange((langCode) => {
      const langObj = window.I18n.getSupportedLanguages().find(l => l.code === langCode);
      const label = langObj ? langObj.label : langCode;
      showToast(window.I18n.t("toast_lang_changed", { lang: label }), "info");
    });
  }

  // =========================================================================
  // 8. Responsive App Sidebar & Mobile/Tablet Slide-Over Drawer
  // =========================================================================
  function initResponsiveSidebar() {
    if (typeof document === "undefined") return;
    const toggleBtn = document.getElementById("sidebarToggleBtn");
    const sidebar = document.getElementById("appSidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    const closeBtn = document.getElementById("sidebarCloseBtn");
    if (!toggleBtn || !sidebar) return;

    const isDesktop = () =>
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(min-width: 1024px)").matches;

    function closeDrawer() {
      document.body.classList.remove("sidebar-open");
      if (backdrop) backdrop.classList.remove("visible");
      if (!isDesktop()) {
        toggleBtn.setAttribute("aria-expanded", "false");
      }
    }

    function openDrawer() {
      document.body.classList.add("sidebar-open");
      if (backdrop) backdrop.classList.add("visible");
      toggleBtn.setAttribute("aria-expanded", "true");
      if (closeBtn) {
        requestAnimationFrame(() => closeBtn.focus());
      }
    }

    function syncAriaForViewport() {
      if (isDesktop()) {
        document.body.classList.remove("sidebar-open");
        if (backdrop) backdrop.classList.remove("visible");
        const isCollapsed = document.body.classList.contains("sidebar-collapsed");
        toggleBtn.setAttribute("aria-expanded", String(!isCollapsed));
      } else {
        toggleBtn.setAttribute("aria-expanded", String(document.body.classList.contains("sidebar-open")));
      }
    }

    toggleBtn.addEventListener("click", () => {
      if (isDesktop()) {
        const collapsed = document.body.classList.toggle("sidebar-collapsed");
        toggleBtn.setAttribute("aria-expanded", String(!collapsed));
      } else if (document.body.classList.contains("sidebar-open")) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    const sidebarCollapseBtn = document.getElementById("sidebarCollapseBtn");
    if (sidebarCollapseBtn) {
      sidebarCollapseBtn.addEventListener("click", () => {
        if (isDesktop()) {
          const collapsed = document.body.classList.toggle("sidebar-collapsed");
          toggleBtn.setAttribute("aria-expanded", String(!collapsed));
          sidebarCollapseBtn.setAttribute("aria-expanded", String(!collapsed));
        } else {
          closeDrawer();
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        closeDrawer();
        toggleBtn.focus();
      });
    }

    if (backdrop) {
      backdrop.addEventListener("click", closeDrawer);
    }

    sidebar.addEventListener("click", (e) => {
      const navEl = e.target && e.target.closest ? e.target.closest(".sidebar-nav-item") : null;
      if (navEl && !isDesktop()) {
        closeDrawer();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("sidebar-open")) {
        e.preventDefault();
        closeDrawer();
        toggleBtn.focus();
      }
    });

    if (typeof window !== "undefined" && window.matchMedia) {
      const desktopMq = window.matchMedia("(min-width: 1024px)");
      if (desktopMq.addEventListener) {
        desktopMq.addEventListener("change", syncAriaForViewport);
      }
    }

    syncAriaForViewport();
    window.ClinicLayout = { closeSidebarDrawer: closeDrawer };
  }

  // Initialize safely after DOM loads
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", () => {
      if (window.ThemeManager) {
        window.ThemeManager.initThemeControls();
      }
      initResponsiveSidebar();
      bindTablistKeyboardSupport();
      bindDialogKeyboardSupport();
      initScrollReveals();
      initScrollParallax();
      initButtonRipple();
      bindLanguageToastFeedback();
    });
  }
})();
