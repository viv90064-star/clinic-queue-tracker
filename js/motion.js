/* ClinicQueue motion layer: native Web Animations and IntersectionObserver.
   Never changes a queue value, auth state, form input, focus or navigation. */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const ease = "cubic-bezier(.22, 1, .36, 1)";
  const cardSelector = [
    ".auth-form-card", ".bento-hero-lookup", ".bento-upcoming-peach",
    ".bento-doctors-lavender", ".bento-recent-history", ".queue-hero-editorial",
    ".metric-box", ".queue-timeline-card", ".room-directions-bento",
    ".dashboard-surface-card", ".reception-card", ".admin-stat-mini",
    ".history-stat-bento", ".doctor-suites-panel", ".queue-table-section",
    ".booking-summary-lavender"
  ].join(",");
  const heroSelector = ".auth-hero-card, .queue-hero-editorial, .bento-hero-lookup";
  const metricSelector = [
    "#headerServingText", "#tokenNumberDisplay", "#patientsAheadDisplay",
    "#waitTimeDisplay", "#rcCurrentToken", "#rcNextToken", "#rcTotalWaiting",
    "#rcTodayRegistered", "#rcCompletedCount", "#rcCancelledCount", "#rcAvgWait",
    "#histTotalCount", "#histCompletedCount", "#histNextVisitLabel"
  ].join(",");
  const viewSelector = [
    ".portal-view", ".patient-subview", "#patientAuthGateView", "#queueStatusView",
    "#patientAccessDeniedView", "#invalidTokenView", "#staffAuthGateView"
  ].join(",");
  const activeAnimations = new Map();
  const seenCards = new WeakSet();
  const viewVisibility = new WeakMap();

  function isVisible(el) {
    return el.isConnected && el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== "hidden";
  }

  function animate(el, frames, duration, delay = 0) {
    if (reduced.matches || !isVisible(el) || typeof el.animate !== "function") return;
    // Do not animate a focused input or a card containing active keyboard focus.
    if (el.contains(document.activeElement) && document.activeElement !== document.body) return;
    const prior = activeAnimations.get(el);
    if (prior) prior.cancel();
    const animation = el.animate(frames, { duration, delay, easing: ease, fill: "none" });
    activeAnimations.set(el, animation);
    const release = () => {
      if (activeAnimations.get(el) === animation) activeAnimations.delete(el);
    };
    animation.onfinish = release;
    animation.oncancel = release;
  }

  function entrance(el, index = 0) {
    animate(el, [
      { opacity: .86, transform: "translateY(12px)" },
      { opacity: 1, transform: "translateY(0)" }
    ], 520, Math.min(index, 4) * 45);
  }

  function heroEntrance(hero) {
    const items = hero.querySelectorAll(".section-badge, .page-title, .page-subtitle, .auth-live-preview-pillcard, .auth-role-mini-card");
    items.forEach((el, index) => {
      animate(el, [
        { opacity: .78, transform: "translateY(15px)" },
        { opacity: 1, transform: "translateY(0)" }
      ], 620, Math.min(index, 5) * 48);
    });
  }

  function init() {
    const cards = Array.from(document.querySelectorAll(cardSelector));
    cards.forEach(el => el.classList.add("clinic-motion-card"));
    const heroes = Array.from(document.querySelectorAll(heroSelector));

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
          const el = entry.target;
          if (!seenCards.has(el)) {
            seenCards.add(el);
            entrance(el, index);
          }
          observer.unobserve(el);
        });
      }, { threshold: .08, rootMargin: "0px 0px -12px 0px" });
      cards.forEach(el => observer.observe(el));
    } else {
      cards.filter(isVisible).forEach((el, index) => {
        seenCards.add(el);
        entrance(el, index);
      });
    }
    heroes.filter(isVisible).forEach(heroEntrance);

    // Animate only actual view changes, not each background queue refresh.
    const views = Array.from(document.querySelectorAll(viewSelector));
    views.forEach(el => viewVisibility.set(el, isVisible(el)));
    if ("MutationObserver" in window) {
      let viewFrame = 0;
      const viewObserver = new MutationObserver(() => {
        if (viewFrame) return;
        viewFrame = requestAnimationFrame(() => {
          viewFrame = 0;
          const entered = [];
          views.forEach(view => {
            const visible = isVisible(view);
            if (visible && !viewVisibility.get(view)) entered.push(view);
            viewVisibility.set(view, visible);
          });
          // Prefer the most specific view if a parent and child open together.
          entered.filter(view => !entered.some(other => other !== view && view.contains(other)))
            .forEach(view => {
              Array.from(view.querySelectorAll(cardSelector)).filter(el => seenCards.has(el) && isVisible(el)).slice(0, 12)
                .forEach(entrance);
              view.querySelectorAll(heroSelector).forEach(heroEntrance);
            });
        });
      });
      views.forEach(view => viewObserver.observe(view, { attributes: true, attributeFilter: ["class", "style", "hidden"] }));

      // Animate displayed values only when their text actually changes.
      // No fake intermediate counts, numeric rounding or aria-live rewrites.
      document.querySelectorAll(metricSelector).forEach(el => {
        let previous = el.textContent.trim();
        const observer = new MutationObserver(() => {
          const next = el.textContent.trim();
          if (next === previous) return;
          previous = next;
          animate(el, [
            { opacity: .80, transform: "translateY(5px)" },
            { opacity: 1, transform: "translateY(0)" }
          ], 330);
        });
        observer.observe(el, { childList: true, characterData: true, subtree: true });
      });
    }

    // A pointer-following light field; no movement of inputs or buttons.
    heroes.forEach(hero => {
      let frame = 0, x = 22, y = 18;
      hero.addEventListener("pointermove", event => {
        if (reduced.matches || !finePointer.matches || event.pointerType !== "mouse") return;
        const rect = hero.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        x = Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100));
        y = Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100));
        if (!frame) frame = requestAnimationFrame(() => {
          frame = 0;
          hero.style.setProperty("--motion-x", x.toFixed(1) + "%");
          hero.style.setProperty("--motion-y", y.toFixed(1) + "%");
        });
      }, { passive: true });
      hero.addEventListener("pointerleave", () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        hero.style.removeProperty("--motion-x");
        hero.style.removeProperty("--motion-y");
      }, { passive: true });
    });

    const progress = document.createElement("div");
    progress.className = "clinic-scroll-progress";
    progress.setAttribute("aria-hidden", "true");
    document.body.appendChild(progress);
    let scrollFrame = 0;
    const update = () => {
      scrollFrame = 0;
      const root = document.scrollingElement || document.documentElement;
      const distance = root.scrollHeight - root.clientHeight;
      const ratio = distance > 1 ? Math.max(0, Math.min(1, root.scrollTop / distance)) : 0;
      progress.style.transform = "scaleX(" + ratio + ")";
    };
    const requestUpdate = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(requestUpdate).observe(document.body);
    update();

    const onMotionChange = () => {
      if (reduced.matches) {
        activeAnimations.forEach(animation => animation.cancel());
        activeAnimations.clear();
        heroes.forEach(hero => {
          hero.style.removeProperty("--motion-x");
          hero.style.removeProperty("--motion-y");
        });
      }
    };
    if (reduced.addEventListener) reduced.addEventListener("change", onMotionChange);
    else if (reduced.addListener) reduced.addListener(onMotionChange);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
