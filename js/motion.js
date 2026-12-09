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
    ".booking-summary-lavender", ".care-hero", ".care-benefits", ".care-specialty", ".care-doctor", ".care-how-grid", ".care-bottom-cta"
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
    const animation = el.animate(frames, { duration, delay, easing: ease, fill: "backwards" });
    activeAnimations.set(el, animation);
    const release = () => {
      if (activeAnimations.get(el) === animation) activeAnimations.delete(el);
    };
    animation.onfinish = release;
    animation.oncancel = release;
  }

  function entrance(el, index = 0) {
    if(el.matches(".care-doctor")) { animate(el,[{opacity:.8},{opacity:1}],360);return; }
    animate(el, [
      { opacity: .86, transform: "translateY(12px)" },
      { opacity: 1, transform: "translateY(0)" }
    ], 520, Math.min(index, 4) * 45);
  }

  function heroEntrance(hero) {
    const items = hero.querySelectorAll(".section-badge, .page-title, .page-subtitle, .auth-live-preview-pillcard, .auth-role-mini-card");
    items.forEach((el, index) => {
      animate(el, [
        { opacity: .68, transform: "translateY(19px)" },
        { opacity: 1, transform: "translateY(0)" }
      ], 580, Math.min(index, 5) * 45);
    });
  }


  // Draw decorative lines and patient-specific silk ribbons without changing layout or text.
  function initEditorialDetails(heroes) {
    const svgNS = "http://www.w3.org/2000/svg";
    heroes.forEach(hero => {
      if (hero.matches(".bento-hero-lookup, .queue-hero-editorial")) {
        const silk = document.createElement("div");
        silk.className = "clinic-motion-silk";
        silk.setAttribute("aria-hidden", "true");
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("viewBox", "0 0 640 300");
        svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
        svg.setAttribute("focusable", "false");
        // Two families of open Bezier curves; the text remains on the quiet side.
        for (let family=0;family<2;family++) {
          const group = document.createElementNS(svgNS, "g");
          group.setAttribute("class", family ? "clinic-silk-ribbon clinic-silk-ribbon--soft" : "clinic-silk-ribbon");
          for(let i=0;i<(family?5:9);i++){
            const p=document.createElementNS(svgNS,"path");
            const n=i*15+family*21;
            p.setAttribute("d",family
              ? "M 180 "+(315+n)+" C 380 "+(315+n)+", 290 "+(-70+n)+", 710 "+(35+n)
              : "M 125 "+(-90+n)+" C 340 "+(-95+n)+", 325 "+(330+n)+", 710 "+(112+n));
            p.setAttribute("fill","none");
            p.setAttribute("stroke","currentColor");
            p.setAttribute("stroke-width",family?"0.9":"1.1");
            p.setAttribute("vector-effect","non-scaling-stroke");
            group.appendChild(p);
          }
          svg.appendChild(group);
        }
        silk.appendChild(svg);
        hero.prepend(silk);
        // A short entrance motion once visible; stop after one pass.
        if ("IntersectionObserver" in window) {
          const observer=new IntersectionObserver(entries=>{
            if(entries.some(entry=>entry.isIntersecting)){
              if(!reduced.matches)silk.classList.add("is-flowing");
              observer.disconnect();
            }
          },{threshold:.08});
          observer.observe(hero);
        } else if(!reduced.matches)silk.classList.add("is-flowing");
      } else {
        const orbit = document.createElement("div");
        orbit.className = "clinic-motion-orbit";
        orbit.setAttribute("aria-hidden", "true");
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("viewBox", "0 0 280 280");
        svg.setAttribute("focusable", "false");
        [60, 83, 106, 129].forEach((radius, index) => {
          const circle = document.createElementNS(svgNS, "circle");
          circle.setAttribute("cx", "140");
          circle.setAttribute("cy", "140");
          circle.setAttribute("r", String(radius));
          circle.setAttribute("fill", "none");
          circle.setAttribute("stroke", "currentColor");
          circle.setAttribute("stroke-width", index === 1 ? "1.4" : "1");
          circle.setAttribute("stroke-dasharray", index % 2 ? "100 25" : "none");
          svg.appendChild(circle);
        });
        orbit.appendChild(svg);
        hero.prepend(orbit);
      }
      const heading = hero.querySelector(".page-title");
      if (heading) {
        const line = document.createElement("span");
        line.className = "clinic-motion-line";
        line.setAttribute("aria-hidden", "true");
        heading.insertAdjacentElement("afterend", line);
      }
    });
  }

  // Follow the real active tab; existing tab buttons, ARIA and focus stay intact.
  function initSlidingTabIndicators() {
    document.querySelectorAll(".login-role-tabs, .patient-subnav").forEach(group => {
      group.classList.add("clinic-motion-tabs");
      const indicator = document.createElement("span");
      indicator.className = "clinic-tab-indicator";
      indicator.setAttribute("aria-hidden", "true");
      group.appendChild(indicator);
      let frame = 0;
      const update = () => {
        frame = 0;
        const active = group.querySelector('[role="tab"][aria-selected="true"], .login-role-tab.active-patient, .login-role-tab.active-staff, .patient-subnav-btn.active');
        if (!active || !isVisible(group) || !isVisible(active)) {
          indicator.classList.remove("is-ready");
          return;
        }
        const inset = Math.min(12, active.offsetWidth / 5);
        const width = Math.max(1, active.offsetWidth - inset * 2);
        const left = active.offsetLeft + inset;
        const top = active.offsetTop + active.offsetHeight - 5;
        indicator.style.transform = "translate3d(" + left + "px," + top + "px,0) scaleX(" + width + ")";
        indicator.classList.add("is-ready");
      };
      const schedule = () => {
        if (!frame) frame = requestAnimationFrame(update);
      };
      if ("MutationObserver" in window) {
        const observer = new MutationObserver(schedule);
        group.querySelectorAll('[role="tab"], .login-role-tab, .patient-subnav-btn').forEach(tab =>
          observer.observe(tab, { attributes: true, attributeFilter: ["class", "aria-selected"] }));
      }
      if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(group);
      window.addEventListener("resize", schedule, { passive: true });
      group.addEventListener("click", schedule);
      update();
    });
  }


  // Reconcile only the rendered rows. Data, actions and authentication still
  // belong to the existing portal controllers. No cloned or stale token rows.
  function renderRows(container, content) {
    if (!container) return;
    const fragment = typeof content === "string" ? (()=>{const template=document.createElement("template");template.innerHTML=content;return template.content;})() : content;
    const incoming=Array.from(fragment.children);
    const old=Array.from(container.children);
    const key=el=>el.dataset.motionKey || null;
    const oldByKey=new Map(old.filter(el=>key(el)).map(el=>[key(el),el]));
    const counts=new Map();
    incoming.forEach(el=>{const k=key(el);if(k)counts.set(k,(counts.get(k)||0)+1);});
    const visible=!reduced.matches&&isVisible(container)&&!document.hidden;
    const rects=new Map(), focused=document.activeElement;
    const focusRow=old.find(el=>el.contains(focused));
    const focusAttrs=["data-token","data-noshow-token","data-admin-cancel-apt","data-admin-cancel-token","data-complete-current","data-select-dept"];
    const focusAttr=focusRow&&focusAttrs.find(a=>focused.hasAttribute(a));
    if(visible) old.forEach(el=>{if(key(el))rects.set(key(el),el.getBoundingClientRect());});
    const changed=new Set(),added=new Set();
    const desired=incoming.map(el=>{
      const k=key(el),prior=k&&counts.get(k)===1?oldByKey.get(k):null;
      if(!prior){if(k)added.add(k);return el;}
      if(prior.outerHTML===el.outerHTML)return prior;
      if(prior.dataset.motionStatus!==el.dataset.motionStatus)changed.add(k);
      return el;
    });
    // Skip equivalent renders entirely, including recurring Firestore updates.
    if(old.length===desired.length&&old.every((el,i)=>el===desired[i]))return;
    if(visible)old.forEach(el=>{const anim=activeAnimations.get(el);if(anim)anim.cancel();});
    const keep=new Set(desired);
    old.forEach(el=>{if(!keep.has(el)){const anim=activeAnimations.get(el);if(anim)anim.cancel();el.remove();}});
    desired.forEach((el,i)=>{if(container.children[i]!==el)container.insertBefore(el,container.children[i]||null);});
    // Preserve the action's focus if a live status update replaced its row.
    if(focusRow&&focusAttr&&key(focusRow)&&!focused.isConnected){
      const row=desired.find(el=>key(el)===key(focusRow));
      const next=row&&[row,...row.querySelectorAll("button,a")].find(el=>el.getAttribute(focusAttr)===focused.getAttribute(focusAttr));
      if(next&&!next.disabled)next.focus({preventScroll:true});
    }
    if(!visible||!old.length)return;
    const moves=desired.map(el=>({el,k:key(el),rect:el.getBoundingClientRect()}));
    moves.forEach(({el,k,rect})=>{
      if(!k||el.contains(document.activeElement))return;
      const prev=rects.get(k),dy=prev?prev.top-rect.top:0;
      if(prev&&Math.abs(dy)>1&&Math.abs(dy)<240&&!container.matches("tbody")){
        animate(el,[{transform:"translateY("+dy+"px)"},{transform:"translateY(0)"}],360);
      }else if(added.has(k)&&!container.matches("tbody")){
        animate(el,[{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],250);
      }
      if(changed.has(k)){
        // Highlight the actual changed badge, not a flashing table or count.
        const badge=el.querySelector(".status-pill, .status-badge, td:nth-child(3)");
        if(badge)animate(badge,[{boxShadow:"0 0 0 3px var(--accent-blue-soft-border)"},{boxShadow:"0 0 0 0 transparent"}],650);
      }
    });
  }

  let bookingConfirmed=false;
  function updateBooking(){
    const steps=document.getElementById("clinicBookingSteps");
    const dept=document.getElementById("bookDepartment"),date=document.getElementById("bookDate"),slot=document.getElementById("bookTimeSlot");
    if(!steps||!dept||!date||!slot)return;
    const card=document.getElementById("bookingSuccessCard");
    if(!card||!card.classList.contains("visible"))bookingConfirmed=false;
    const matching=Array.from(document.querySelectorAll("[data-slot-value]")).find(el=>el.dataset.slotValue===slot.value);
    const hasDept=!!dept.value,hasSlot=hasDept&&!!date.value&&date.validity.valid&&!!slot.value&&!(matching&&matching.disabled);
    const done=bookingConfirmed?3:hasSlot?2:hasDept?1:0;
    steps.style.setProperty("--booking-progress",String(Math.min(done,2)/2));
    Array.from(steps.querySelectorAll("li")).forEach((el,i)=>{
      el.classList.toggle("is-done",i<done);
      if(i===done)el.setAttribute("aria-current","step");else el.removeAttribute("aria-current");
    });
  }
  function bookingSuccess(){
    bookingConfirmed=true;updateBooking();
    const card=document.getElementById("bookingSuccessCard");
    if(!card||reduced.matches)return;
    const icon=card.querySelector(".clinic-success-mark");
    if(icon){icon.classList.remove("is-drawing");void icon.offsetWidth;icon.classList.add("is-drawing");}
    const meta=document.getElementById("bookingSuccessMeta");
    if(meta)animate(meta,[{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],420,110);
  }
  function initFunctionalMotion(){
    const form=document.getElementById("bookAppointmentForm");
    if(form){
      const resetBooking=()=>{bookingConfirmed=false;updateBooking();};
      form.addEventListener("input",resetBooking);
      form.addEventListener("change",resetBooking);
      const bookView=document.getElementById("patientBookSubView");
      if(bookView)bookView.addEventListener("click",e=>{if(e.target.closest("[data-select-dept], [data-slot-value]"))resetBooking();});
      updateBooking();
      const success=document.getElementById("bookingSuccessCard");
      if(success&&"MutationObserver" in window)new MutationObserver(updateBooking).observe(success,{attributes:true,attributeFilter:["class"]});
    }
    // Use actual selection state, never add a fake selected slot.
    const specialistGrid=document.getElementById("specialistCardsGrid");
    if(specialistGrid)specialistGrid.addEventListener("click",e=>{
      const target=e.target.closest("[data-select-dept]");
      if(!target)return;
      const dept=target.dataset.selectDept;
      requestAnimationFrame(()=>{
        const selected=Array.from(specialistGrid.querySelectorAll(".specialist-card.selected")).find(el=>el.dataset.selectDept===dept);
        if(selected)animate(selected.querySelector(".clinic-selection-tick")||selected,[{opacity:.55,scale:".8"},{opacity:1,scale:"1"}],230);
      });
    });
    const how=document.querySelector(".care-how-grid");
    if(how){
      how.classList.add("clinic-how-motion");
      if("IntersectionObserver" in window){
        const observer=new IntersectionObserver(entries=>{
          if(entries.some(entry=>entry.isIntersecting)){how.classList.add("is-seen");observer.disconnect();}
        },{threshold:.15});
        observer.observe(how);
      }else how.classList.add("is-seen");
    }
    const refresh=document.getElementById("refreshBtn");
    const timeline=document.getElementById("liveQueueTimelineList")||document.getElementById("qsLiveQueueTimeline");
    if(refresh&&timeline&&"MutationObserver" in window){
      const syncBusy=()=>{const busy=refresh.getAttribute("aria-busy")==="true";if(busy)timeline.setAttribute("aria-busy","true");else timeline.removeAttribute("aria-busy");};
      new MutationObserver(syncBusy).observe(refresh,{attributes:true,attributeFilter:["aria-busy"]});
      syncBusy();
    }
    const alert=document.getElementById("inlineTurnAlert");
    if(alert&&"MutationObserver" in window){
      let prev=alert.classList.contains("visible")?(alert.classList.contains("calling")?"calling":"approaching"):"hidden";
      new MutationObserver(()=>{
        const next=alert.classList.contains("visible")?(alert.classList.contains("calling")?"calling":"approaching"):"hidden";
        if(next===prev)return;prev=next;
        if(next!=="hidden")animate(alert,[{opacity:.7,transform:"translateY(-5px)",clipPath:"inset(0 0 10% 0)"},{opacity:1,transform:"translateY(0)",clipPath:"inset(0)"}],260);
      }).observe(alert,{attributes:true,attributeFilter:["class"]});
    }
    // A small calendar illustration is purely decorative; actual empty text stays.
    const emptyContainers=["dashboardRecentHistoryList","myAppointmentsList","historyAppointmentsList","patientHistoryTableBody"];
    function decorateEmpty(root){
      root.querySelectorAll(".appointments-empty-box, .table-empty-cell").forEach(el=>{
        if(el.querySelector(".clinic-empty-art"))return;
        const icon=document.createElement("span");icon.className="clinic-empty-art";icon.setAttribute("aria-hidden","true");
        icon.innerHTML='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="12" width="30" height="27" rx="6"/><path d="M16 8v8m16-8v8M9 21h30m-19 8h8"/></svg>';
        el.prepend(icon);
      });
    }
    emptyContainers.forEach(id=>{
      const root=document.getElementById(id);if(!root)return;
      decorateEmpty(root);
      if("MutationObserver" in window)new MutationObserver(()=>decorateEmpty(root)).observe(root,{childList:true,subtree:true});
    });
  }
  window.ClinicMotion={renderRows,updateBooking,bookingSuccess};

  function init() {
    const cards = Array.from(document.querySelectorAll(cardSelector));
    cards.forEach(el => el.classList.add("clinic-motion-card"));
    const heroes = Array.from(document.querySelectorAll(heroSelector));
    initEditorialDetails(heroes);
    initSlidingTabIndicators();
    initFunctionalMotion();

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
          const factor = hero.matches(".bento-hero-lookup, .queue-hero-editorial") ? .10 : .17;
          hero.style.setProperty("--orbit-x", ((x - 50) * factor).toFixed(1) + "px");
          hero.style.setProperty("--orbit-y", ((y - 50) * factor).toFixed(1) + "px");
        });
      }, { passive: true });
      hero.addEventListener("pointerleave", () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        hero.style.removeProperty("--motion-x");
        hero.style.removeProperty("--motion-y");
        hero.style.removeProperty("--orbit-x");
        hero.style.removeProperty("--orbit-y");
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
        hero.style.removeProperty("--orbit-x");
        hero.style.removeProperty("--orbit-y");
        });
      }
    };
    if (reduced.addEventListener) reduced.addEventListener("change", onMotionChange);
    else if (reduced.addListener) reduced.addListener(onMotionChange);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
