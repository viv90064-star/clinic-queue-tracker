/* Homepage-only procedural 3D scene with a static fallback and native carousel. */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const stage = document.getElementById("clinicSceneStage");
  const home = document.getElementById("publicHomeSection");
  const toggle = document.getElementById("clinicSceneToggle");
  const grid = document.querySelector(".care-doctor-grid");
  const controls = document.getElementById("careCarouselControls");
  let startScene = false;

  function initCarousel() {
    if (!grid || !controls) return;
    const cards = Array.from(grid.querySelectorAll(".care-doctor"));
    if (cards.length < 2) return;
    const prev = document.getElementById("careDoctorPrev");
    const next = document.getElementById("careDoctorNext");
    const count = document.getElementById("careDoctorCount");
    let active = 0, frame = 0, drag = null, suppressClick = false;
    let releaseTimer = 0;
    grid.classList.add("is-carousel");
    controls.hidden = false;
    function paint(index) {
      active = index;
      cards.forEach((card,i) => card.classList.toggle("is-featured", i === active));
      prev.disabled = active === 0;
      next.disabled = active === cards.length - 1;
      const label = String(active+1) + " / " + cards.length;
      if (count.textContent !== label) count.textContent = label;
    }
    // Use layout coordinates rather than the tilted visual rectangle.
    function cardCenter(card) { return card.offsetLeft + card.offsetWidth/2; }
    function nearest() {
      const center=grid.scrollLeft+grid.clientWidth/2;
      let best=Infinity, selected=active;
      cards.forEach((card,i)=>{const d=Math.abs(cardCenter(card)-center);if(d<best){best=d;selected=i;}});
      return selected;
    }
    function move(index, animate) {
      index = Math.max(0, Math.min(cards.length-1,index));
      paint(index);
      if(!grid.clientWidth)return;
      grid.scrollTo({left:cardCenter(cards[index])-grid.clientWidth/2,behavior:animate&&!reduced.matches?"smooth":"auto"});
    }
    function sync() {
      frame=0;
      if(grid.clientWidth)paint(nearest());
    }
    grid.addEventListener("scroll",()=>{if(!frame)frame=requestAnimationFrame(sync);},{passive:true});
    prev.addEventListener("click",()=>move(active-1,true));
    next.addEventListener("click",()=>move(active+1,true));
    grid.addEventListener("keydown",e=>{
      if(e.target!==grid)return;
      if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(active+(e.key==="ArrowRight"?1:-1),true);}
      if(e.key==="Home"||e.key==="End"){e.preventDefault();move(e.key==="Home"?0:cards.length-1,true);}
    });
    grid.tabIndex=0;
    grid.setAttribute("aria-label","Doctor profiles, drag, swipe, or use arrow keys to browse");
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    const interactive="a,button,summary,input,select,textarea,[contenteditable]";
    function reset(card){
      card.classList.remove("is-tracking");
      card.style.removeProperty("--doctor-tilt-x");
      card.style.removeProperty("--doctor-tilt-y");
      card.style.removeProperty("--doctor-spot-x");
      card.style.removeProperty("--doctor-spot-y");
    }
    cards.forEach(card=>{
      let pointerFrame=0, pending=null;
      function clear(){
        if(pointerFrame)cancelAnimationFrame(pointerFrame);
        pointerFrame=0;pending=null;reset(card);
      }
      card.addEventListener("pointermove",e=>{
        if(e.pointerType!=="mouse"||!fine.matches||reduced.matches||drag?.moved||e.target.closest(interactive)||card.matches(":focus-within")){clear();return;}
        pending={x:e.clientX,y:e.clientY};
        if(pointerFrame)return;
        pointerFrame=requestAnimationFrame(()=>{
          pointerFrame=0;if(!pending)return;
          const r=card.getBoundingClientRect();
          if(!r.width||!r.height)return;
          const x=clamp((pending.x-r.left)/r.width,0,1);
          const y=clamp((pending.y-r.top)/r.height,0,1);
          card.classList.add("is-tracking");
          card.style.setProperty("--doctor-tilt-x",((.5-y)*8).toFixed(2)+"deg");
          card.style.setProperty("--doctor-tilt-y",((x-.5)*8).toFixed(2)+"deg");
          card.style.setProperty("--doctor-spot-x",(x*100).toFixed(1)+"%");
          card.style.setProperty("--doctor-spot-y",(y*100).toFixed(1)+"%");
        });
      },{passive:true});
      card.addEventListener("pointerleave",clear,{passive:true});
      card.addEventListener("focusin",clear);
      const cta=card.querySelector(".care-doctor-cta");
      if(cta){
        const resetArrow=()=>{cta.style.removeProperty("--doctor-arrow-x");cta.style.removeProperty("--doctor-arrow-y");};
        cta.addEventListener("pointermove",e=>{
          if(reduced.matches||!fine.matches||e.pointerType!=="mouse")return;
          const r=cta.getBoundingClientRect();
          cta.style.setProperty("--doctor-arrow-x",clamp((e.clientX-r.left-r.width/2)*.035,-3,3).toFixed(1)+"px");
          cta.style.setProperty("--doctor-arrow-y",clamp((e.clientY-r.top-r.height/2)*.12,-3,3).toFixed(1)+"px");
        },{passive:true});
        cta.addEventListener("pointerleave",resetArrow);
        cta.addEventListener("blur",resetArrow);
      }
      const profile=card.querySelector("details");
      if(profile)profile.addEventListener("toggle",()=>{
        if(profile.open)cards.forEach(other=>{if(other!==card){const detail=other.querySelector("details");if(detail)detail.open=false;}});
      });
    });
    // Touch uses the browser's own swipe scrolling. Desktop drag starts only
    // from noninteractive content, and never turns a drag into a booking click.
    grid.addEventListener("pointerdown",e=>{
      if(e.pointerType!=="mouse"||e.button!==0||!fine.matches||e.target.closest(interactive))return;
      if(grid.scrollWidth<=grid.clientWidth)return;
      drag={id:e.pointerId,startX:e.clientX,startLeft:grid.scrollLeft,moved:false};
    });
    grid.addEventListener("pointermove",e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!(e.buttons&1)){finish(e);return;}
      const dx=e.clientX-drag.startX;
      if(!drag.moved&&Math.abs(dx)<7)return;
      if(!drag.moved){
        drag.moved=true;grid.classList.add("is-dragging");cards.forEach(reset);
        try{grid.setPointerCapture(e.pointerId);}catch(err){}
      }
      e.preventDefault();grid.scrollLeft=drag.startLeft-dx;
    },{passive:false});
    function finish(e){
      if(!drag||drag.id!==e.pointerId)return;
      const moved=drag.moved;
      drag=null;
      if(grid.hasPointerCapture(e.pointerId))grid.releasePointerCapture(e.pointerId);
      if(!moved)return;
      const target=nearest();
      grid.classList.remove("is-dragging");
      suppressClick=true;
      clearTimeout(releaseTimer);
      releaseTimer=setTimeout(()=>{suppressClick=false;},0);
      move(target,true);
    }
    grid.addEventListener("pointerup",finish);
    grid.addEventListener("pointercancel",finish);
    grid.addEventListener("lostpointercapture",finish);
    grid.addEventListener("pointerleave",e=>{if(drag&&!drag.moved)finish(e);});
    grid.addEventListener("click",e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false;}},true);
    if(reduced.addEventListener)reduced.addEventListener("change",()=>{if(reduced.matches)cards.forEach(reset);});
    paint(0);
    if("ResizeObserver" in window)new ResizeObserver(()=>{if(grid.clientWidth&&!drag?.moved)move(active,false);}).observe(grid);
  }

  async function loadScene() {
    if(startScene||!stage||!home||!home.classList.contains("active-view"))return;
    startScene=true;
    // A procedural model avoids downloading large meshes. If WebGL or the CDN
    // is unavailable, the static clinic illustration remains fully usable.
    let T,renderer;
    try {
      T=await import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js");
      renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"low-power"});
    } catch(err) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.domElement.className="clinic-scene-canvas";
    renderer.domElement.setAttribute("aria-hidden","true");
    stage.insertBefore(renderer.domElement,stage.firstChild.nextSibling);
    const scene=new T.Scene();
    const camera=new T.OrthographicCamera(-6,6,5,-5,.1,60);
    camera.position.set(9.5,8.5,10.5);camera.lookAt(0,1,0);
    const root=new T.Group();scene.add(root);
    const palette={ivory:0xF7F8F4,white:0xFFFFFF,sage:0xDCECE8,teal:0x205B63,honey:0xE8BD82,slate:0x19343B,skin:0xC98F69,wood:0xB69A78,gray:0xA5B4B0};
    const mats={}; Object.keys(palette).forEach(k=>mats[k]=new T.MeshStandardMaterial({color:palette[k],roughness:.8,metalness:0}));
    function box(parent,w,h,d,x,y,z,k){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mats[k]);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
    function sphere(parent,r,x,y,z,k,sx=1,sy=1,sz=1){const mesh=new T.Mesh(new T.SphereGeometry(r,16,12),mats[k]);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;}
    function person(x,z,coat,skin="skin"){
      const p=new T.Group();p.position.set(x,.16,z);root.add(p);
      box(p,.19,.44,.23,-.13,.24,0,"slate");box(p,.19,.44,.23,.13,.24,0,"slate");
      box(p,.23,.10,.35,-.13,.07,.05,"slate");box(p,.23,.10,.35,.13,.07,.05,"slate");
      sphere(p,.38,0,.78,0,coat,.8,1.05,.55);
      sphere(p,.26,0,1.32,0,skin,.9,1, .95);
      sphere(p,.25,0,1.43,-.025,"slate",1,.62,1);
      sphere(p,.045,-.085,1.33,.225,"slate");sphere(p,.045,.085,1.33,.225,"slate");
      const arm=new T.Group();arm.position.set(.31,.99,0);p.add(arm);
      box(arm,.16,.4,.18,0,-.14,0,coat);sphere(arm,.10,0,-.38,0,skin);
      const left=new T.Group();left.position.set(-.31,.99,0);p.add(left);left.rotation.z=-.12;
      box(left,.16,.39,.18,0,-.15,0,coat);sphere(left,.10,0,-.39,0,skin);
      if(coat==="white"){box(p,.13,.05,.018,.10,.91,.21,"teal");}
      return {p,arm};
    }
    // Platform and two low back walls, with a clear cutaway front.
    box(root,7.8,.28,6.1,0,0,0,"teal");
    box(root,7.65,.10,5.95,0,.18,0,"ivory");
    box(root,7.6,1.65,.16,0,1.0,-2.91,"sage");
    box(root,.16,1.65,5.85,-3.73,1.0,0,"white");
    // Window panels, framed by sage trim.
    box(root,.04,.87,1.65,-3.63,1.12,-1.35,"teal");
    box(root,.055,.73,1.49,-3.59,1.12,-1.35,"sage");
    box(root,.065,.73,.045,-3.54,1.12,-1.35,"white");
    box(root,.065,.045,1.49,-3.54,1.12,-1.35,"white");
    // Reception desk, laptop, and a little medical cross.
    box(root,2.05,.85,.92,-1.95,.65,.65,"teal");
    box(root,2.17,.12,1.06,-1.95,1.12,.65,"white");
    box(root,.51,.04,.31,-1.75,1.21,.43,"slate");
    const laptop=box(root,.51,.34,.045,-1.75,1.38,.29,"slate");laptop.rotation.x=-.18;
    box(root,.33,.10,.025,-1.95,.68,1.13,"white");
    box(root,.10,.33,.025,-1.95,.68,1.13,"white");
    const nurse=person(-2.05,-.43,"teal");
    nurse.p.rotation.y=.15;
    const doctor=person(.25,-1.75,"white");
    doctor.p.rotation.y=.15;doctor.arm.rotation.z=2.25;
    // Waiting chairs with back rests, seat cushions and four legs.
    function chair(x,z){
      box(root,.68,.14,.69,x,.54,z,"honey");
      box(root,.68,.65,.13,x,.86,z-.31,"honey");
      [-.25,.25].forEach(dx=>[-.25,.25].forEach(dz=>box(root,.075,.32,.075,x+dx,.35,z+dz,"wood")));
    }
    chair(.3,1.95);chair(1.28,1.95);chair(2.26,1.95);
    const visitor=person(2.28,.85,"honey");visitor.p.rotation.y=-.65;
    // Consultation table, examination couch and privacy partition.
    box(root,1.2,.55,.82,2.24,.48,-1.76,"sage");
    box(root,1.32,.18,.92,2.24,.86,-1.76,"white");
    box(root,.44,.16,.75,2.70,1.01,-1.76,"sage");
    box(root,.12,1.27,1.56,1.0,.82,-2.0,"sage");
    box(root,.16,.07,1.56,1.0,1.49,-2.0,"teal");
    // Clinic sign and small planter, with no fabricated queue information.
    box(root,.78,.5,.035,-.25,1.2,-2.81,"teal");
    box(root,.36,.11,.045,-.25,1.2,-2.78,"white");box(root,.11,.36,.045,-.25,1.2,-2.78,"white");
    box(root,.43,.40,.43,3.15,.37,.15,"wood");
    sphere(root,.32,3.15,.78,.15,"teal",.75,1.3,.75);
    sphere(root,.24,3.01,.69,.20,"teal",1.1,.75,.8);
    // A real queue display reads the same live label as the rest of the page.
    const boardCanvas=document.createElement("canvas");boardCanvas.width=512;boardCanvas.height=256;
    const boardCtx=boardCanvas.getContext("2d");
    const boardTexture=new T.CanvasTexture(boardCanvas);boardTexture.colorSpace=T.SRGBColorSpace;
    const board=new T.Mesh(new T.PlaneGeometry(1.48,.74),new T.MeshBasicMaterial({map:boardTexture}));
    board.position.set(2.22,1.25,-2.80);root.add(board);
    const queue=document.getElementById("landingQueueValue");
    let themeDark=false;
    const hemi=new T.HemisphereLight(0xffffff,0x9ab7ad,2.2);scene.add(hemi);
    const key=new T.DirectionalLight(0xffffff,3.0);key.position.set(4,9,6);scene.add(key);
    const fill=new T.DirectionalLight(0xcbe9e5,.8);fill.position.set(-6,4,-2);scene.add(fill);
    let visible=false,paused=false,raf=0,last=0,deadline=0,px=0,py=0,scrollLean=0;
    let viewWidth=0,viewHeight=0;
    function render(){if(viewWidth>0&&viewHeight>0&&visible&&!document.hidden)renderer.render(scene,camera);}
    function boardUpdate(){
      if(!boardCtx)return;
      boardCtx.fillStyle="#19343B";boardCtx.fillRect(0,0,512,256);
      boardCtx.fillStyle="#DCECE8";boardCtx.font="600 36px sans-serif";boardCtx.textAlign="center";
      boardCtx.fillText("CLINIC QUEUE",256,66);
      const raw=queue?queue.textContent:"";
      const token=(raw.match(/#\s*([0-9]+)/)||[])[1];
      boardCtx.font="bold 92px sans-serif";boardCtx.fillStyle=themeDark?"#E8BD82":"#FFFFFF";boardCtx.fillText(token?"#"+token:"—",256,177);
      boardTexture.needsUpdate=true;render();
    }
    function applyTheme(){
      themeDark=document.documentElement.dataset.theme==="dark";
      // Use the same graphite and sage tones as the interface, while
      // retaining the doctor's coat and skin tones for legibility.
      mats.ivory.color.setHex(themeDark?0x363D3E:palette.ivory);
      mats.white.color.setHex(themeDark?0xDCECE8:palette.white);
      mats.sage.color.setHex(themeDark?0x526B65:palette.sage);
      mats.teal.color.setHex(themeDark?0x558D82:palette.teal);
      mats.honey.color.setHex(themeDark?0xC9A370:palette.honey);
      mats.wood.color.setHex(themeDark?0x8D765C:palette.wood);
      hemi.intensity=themeDark?1.65:2.2;
      key.intensity=themeDark?2.05:3.0;
      fill.intensity=themeDark?.65:.8;
      boardUpdate();
      render();
    }
    function resize(){
      const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
      viewWidth=w;viewHeight=h;renderer.setSize(w,h,false);
      const aspect=w/h,half=Math.max(4.5,5.5/aspect);
      camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
      camera.updateProjectionMatrix();render();
    }
    function animate(now){
      raf=0;
      if(!visible||paused||reduced.matches||document.hidden)return;
      if(now-last>=30){
        const dt=last?Math.min((now-last)/1000,.06):.03;last=now;
        const follow=1-Math.exp(-dt*7);
        root.rotation.y+=(px*.15+scrollLean*.08-root.rotation.y)*follow;
        root.rotation.x+=(py*.035-root.rotation.x)*follow;
        const t=Math.max(0,(deadline-now)/1000);
        doctor.arm.rotation.z=2.25+(t>0?Math.sin(now*.007)*.34:0);
        render();
      }
      if(now<deadline||Math.abs(root.rotation.y-px*.15-scrollLean*.08)>.002||Math.abs(root.rotation.x-py*.035)>.002)raf=requestAnimationFrame(animate);
      else {doctor.arm.rotation.z=2.25;render();last=0;}
    }
    function wake(ms=750){
      if(!visible||paused||reduced.matches||document.hidden)return;
      deadline=Math.max(deadline,performance.now()+ms);
      if(!raf)raf=requestAnimationFrame(animate);
    }
    function stop(){
      if(raf)cancelAnimationFrame(raf);raf=0;last=0;deadline=0;
      root.rotation.set(0,0,0);doctor.arm.rotation.z=2.25;render();
    }
    function setVisible(next){
      const was=visible;visible=next;
      if(visible){resize();boardUpdate();render();if(!was)wake(2100);}
      else stop();
    }
    if("IntersectionObserver" in window)new IntersectionObserver(e=>setVisible(e[0].isIntersecting&&home.classList.contains("active-view")),{threshold:.03}).observe(stage);
    else setVisible(true);
    if("ResizeObserver" in window)new ResizeObserver(resize).observe(stage);
    else window.addEventListener("resize",resize,{passive:true});
    stage.addEventListener("pointermove",e=>{
      if(!fine.matches||e.pointerType!=="mouse"||paused||reduced.matches)return;
      const r=stage.getBoundingClientRect();
      px=(e.clientX-r.left)/r.width*2-1;py=(e.clientY-r.top)/r.height*2-1;wake(600);
    },{passive:true});
    stage.addEventListener("pointerleave",()=>{px=0;py=0;wake(700);},{passive:true});
    let scrollFrame=0;
    window.addEventListener("scroll",()=>{
      if(scrollFrame||!visible||reduced.matches||paused)return;
      scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;const r=stage.getBoundingClientRect();scrollLean=Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight));wake(400);});
    },{passive:true});
    toggle.hidden=reduced.matches;
    toggle.addEventListener("click",()=>{paused=!paused;toggle.setAttribute("aria-pressed",String(paused));toggle.textContent=paused?"Resume motion":"Pause motion";if(paused)stop();else wake(1800);});
    const motionChange=()=>{toggle.hidden=reduced.matches;if(reduced.matches)stop();else if(!paused)wake(1000);};
    if(reduced.addEventListener)reduced.addEventListener("change",motionChange);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(visible){render();wake(500);}});
    if("MutationObserver" in window){
      if(queue)new MutationObserver(boardUpdate).observe(queue,{childList:true,subtree:true,characterData:true});
      new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
      new MutationObserver(()=>{if(!home.classList.contains("active-view"))setVisible(false);}).observe(home,{attributes:true,attributeFilter:["class"]});
    }
    renderer.domElement.addEventListener("webglcontextlost",e=>{e.preventDefault();stop();stage.classList.remove("is-ready");toggle.hidden=true;});
    applyTheme();resize();boardUpdate();
    stage.classList.add("is-ready");
  }

  function init(){
    initCarousel();
    if(!stage||!home)return;
    if("IntersectionObserver" in window){
      const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting&&home.classList.contains("active-view")){observer.disconnect();loadScene().catch(()=>stage.classList.remove("is-ready"));}},{rootMargin:"100px"});
      observer.observe(stage);
    }else loadScene().catch(()=>stage.classList.remove("is-ready"));
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
