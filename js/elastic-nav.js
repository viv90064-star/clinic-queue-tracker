/* ClinicQueue elastic navigation — SVG + a damped spring.
   The decorative rail does not change link positions, focus or navigation. */
(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const instances = new Map();
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function mount(host, horizontal) {
    if (instances.has(host)) return;
    const items = () => Array.from(host.querySelectorAll(horizontal ? ":scope > a" : ":scope > .sidebar-nav-item"));
    if (!items().length) return;
    host.classList.add("elastic-nav-host");
    const svg = document.createElementNS(NS,"svg");
    svg.classList.add("elastic-nav-rail", horizontal ? "horizontal" : "vertical");
    svg.setAttribute("aria-hidden","true");
    svg.setAttribute("focusable","false");
    svg.setAttribute("preserveAspectRatio","none");
    const base = document.createElementNS(NS,"path");
    const accent = document.createElementNS(NS,"path");
    base.setAttribute("class","elastic-nav-base");
    accent.setAttribute("class","elastic-nav-highlight");
    svg.append(base,accent);
    host.append(svg);

    let hovered = null, focused = null, center = 0, velocity = 0, bend = 0, bendVelocity = 0;
    let goal = 0, goalBend = 0, span = 16, length = 0, raf = 0, last = 0, initialized = false, selected = null;

    function current() {
      if (!horizontal) return items().find(el => el.classList.contains("active") || el.getAttribute("aria-current")==="page") || null;
      const links = items();
      const threshold = Math.min(180, window.innerHeight * .25);
      let active = null;
      links.forEach(link => {
        const section = document.getElementById(link.hash.slice(1));
        if (section && section.getBoundingClientRect().top <= threshold) active = link;
      });
      if (window.scrollY > 100 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) active = links.at(-1) || active;
      return active;
    }
    function coords(p, cross) { return horizontal ? p.toFixed(2)+" "+cross.toFixed(2) : cross.toFixed(2)+" "+p.toFixed(2); }
    function draw() {
      const track = horizontal ? 6 : 2;
      const direction = horizontal ? -1 : 1;
      const l = clamp(center-span,0,length), r = clamp(center+span,0,length);
      const mid = clamp(center,l,r), a = Math.max(0,mid-l), b = Math.max(0,r-mid);
      const peak = track + direction * bend;
      const wave = "M "+coords(l,track)+" C "+coords(l+a*.55,track)+" "+coords(mid-a*.45,peak)+" "+coords(mid,peak)+" C "+coords(mid+b*.45,peak)+" "+coords(r-b*.55,track)+" "+coords(r,track);
      base.setAttribute("d","M "+coords(0,track)+" L "+coords(l,track)+" C "+coords(l+a*.55,track)+" "+coords(mid-a*.45,peak)+" "+coords(mid,peak)+" C "+coords(mid+b*.45,peak)+" "+coords(r-b*.55,track)+" "+coords(r,track)+" L "+coords(length,track));
      accent.setAttribute("d",wave);
      accent.style.opacity = selected ? "1" : "0";
    }
    function tick(now) {
      raf=0;
      if (!host.isConnected || document.hidden) { last=0; return; }
      const dt=last?clamp((now-last)/1000,.001,.032):.016;
      last=now;
      // Separate springs for rail position and curvature, tuned for small overshoot.
      velocity += ((goal-center)*180-velocity*24)*dt;
      center += velocity*dt;
      bendVelocity += ((goalBend-bend)*220-bendVelocity*20)*dt;
      bend += bendVelocity*dt;
      if (Math.abs(goal-center)<.12 && Math.abs(velocity)<.8 && Math.abs(goalBend-bend)<.04 && Math.abs(bendVelocity)<.3) {
        center=goal; bend=goalBend; velocity=bendVelocity=0; last=0; draw(); return;
      }
      draw(); raf=requestAnimationFrame(tick);
    }
    function update() {
      const rect=host.getBoundingClientRect();
      length=horizontal?rect.width:rect.height;
      if (length<1) return;
      svg.setAttribute("viewBox",horizontal?"0 0 "+length+" 8":"0 0 11 "+length);
      const active=current();
      items().forEach(item=>{
        if(horizontal) {
          if(item===active)item.setAttribute("aria-current","location");
          else item.removeAttribute("aria-current");
        }
        item.classList.toggle("elastic-current",item===active);
      });
      selected=hovered&&host.contains(hovered)?hovered:focused&&host.contains(focused)?focused:active;
      if(selected){
        const item=selected.getBoundingClientRect();
        goal=horizontal?item.left-rect.left+item.width/2:item.top-rect.top+item.height/2;
        span=horizontal?Math.max(10,item.width*.43):Math.max(9,item.height*.39);
        goalBend=horizontal?4.5:7;
      }else{goal=length/2; goalBend=0;}
      if(!initialized||reduced.matches){center=goal; bend=reduced.matches?0:goalBend; velocity=bendVelocity=0; initialized=true; if(raf)cancelAnimationFrame(raf);raf=0;last=0;draw();}
      else if(!raf)raf=requestAnimationFrame(tick);
    }
    const targetFrom = el => el instanceof Element ? el.closest(horizontal?"a":".sidebar-nav-item") : null;
    const over=e=>{if(e.pointerType==="touch")return; const item=targetFrom(e.target);if(item&&host.contains(item)&&item!==hovered){hovered=item;update();}};
    const leave=()=>{hovered=null;update();};
    const focus=e=>{focused=targetFrom(e.target);update();};
    const blur=e=>{if(!host.contains(e.relatedTarget)){focused=null;update();}};
    host.addEventListener("pointerover",over);
    host.addEventListener("pointerleave",leave);
    host.addEventListener("focusin",focus);
    host.addEventListener("focusout",blur);
    let scrollFrame=0;
    const schedule=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;update();});};
    if(horizontal)window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule,{passive:true});
    const resize=typeof ResizeObserver==="function"?new ResizeObserver(schedule):null;
    if(resize)resize.observe(host);
    const motionChange=()=>update();
    if(reduced.addEventListener)reduced.addEventListener("change",motionChange);
    const onClick=()=>schedule();
    host.addEventListener("click",onClick);
    instances.set(host,{update:schedule,destroy(){
      if(raf)cancelAnimationFrame(raf);if(scrollFrame)cancelAnimationFrame(scrollFrame);
      if(resize)resize.disconnect();
      window.removeEventListener("scroll",schedule);window.removeEventListener("resize",schedule);
      if(reduced.removeEventListener)reduced.removeEventListener("change",motionChange);
      host.removeEventListener("pointerover",over);host.removeEventListener("pointerleave",leave);
      host.removeEventListener("focusin",focus);host.removeEventListener("focusout",blur);host.removeEventListener("click",onClick);
    }});
    update();
  }

  function sync() {
    for(const [host,instance] of instances)if(!host.isConnected){instance.destroy();instances.delete(host);}
    document.querySelectorAll(".sidebar-nav-list").forEach(host=>mount(host,false));
    document.querySelectorAll(".care-top-links").forEach(host=>mount(host,true));
    for(const instance of instances.values())instance.update();
  }
  function init(){
    sync();
    // The authenticated sidebar is re-rendered by the existing portal controller.
    const sidebar=document.getElementById("sidebarNavContainer");
    if(sidebar&&typeof MutationObserver==="function"){
      new MutationObserver(records=>{
        if(records.some(record=>Array.from(record.addedNodes).concat(Array.from(record.removedNodes)).some(node=>node.nodeType===1 && (node.matches(".sidebar-nav-list")||node.querySelector(".sidebar-nav-list")))))sync();
      }).observe(sidebar,{childList:true,subtree:true});
    }
    if(typeof MutationObserver==="function")new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
