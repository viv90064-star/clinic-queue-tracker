/* Homepage-only procedural 3D scene with a static fallback and native carousel. */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const stage = document.getElementById("clinicSceneStage");
  const home = document.getElementById("publicHomeSection");

  const grid = document.querySelector(".care-doctor-grid");
  const controls = document.getElementById("careCarouselControls");
  let startScene = false;
  const journeyStops = [
    { title:"Book your appointment", description:"Choose a specialist and a suitable time before visiting the clinic.", label:"Reception", target:[-1.4,.75,.45], visitor:[-1.9,1.65], zone:[-1.9,.65], zoom:1.10 },
    { title:"Track your turn", description:"Check your queue position and estimated waiting time after signing in.", label:"Waiting area", target:[1.28,.87,1.95], visitor:[1.28,2.04], zone:[1.28,1.95], zoom:1.19 },
    { title:"Meet your doctor", description:"Head to the consultation room when the clinic calls your token.", label:"Consultation", target:[.2,1.0,-1.12], visitor:[.1,-.47], zone:[.25,-1.25], zoom:1.25 }
  ];
  const journeyButtons = Array.from(document.querySelectorAll("[data-journey-stop]"));
  let journeyIndex=0, onJourneyChange=null;
  function selectJourney(index, announce=true){
    if(!Number.isInteger(index)||index<0||index>=journeyStops.length)return;
    const changed=journeyIndex!==index;
    journeyIndex=index;
    const item=journeyStops[index];
    journeyButtons.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===index)));
    const title=document.getElementById("clinicJourneyTitle"), description=document.getElementById("clinicJourneyDescription"), count=document.getElementById("clinicJourneyCount");
    if(title&&title.textContent!==item.title)title.textContent=item.title;
    if(description&&description.textContent!==item.description)description.textContent=item.description;
    if(count)count.textContent=String(index+1).padStart(2,"0")+" / 03";
    const action=document.getElementById("clinicJourneyAction");
    if(action){action.hidden=index===2;action.href=index===0?"?tab=patient&intent=book":"?tab=patient&intent=track";action.textContent=index===0?"Book appointment →":"Track your token →";}
    if(onJourneyChange)onJourneyChange(index,!changed);
  }
  function initJourney(){
    journeyButtons.forEach((button,i)=>button.addEventListener("click",()=>selectJourney(i)));
  }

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
      renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
    } catch(err) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    renderer.domElement.className="clinic-scene-canvas";
    renderer.domElement.setAttribute("aria-hidden","true");
    stage.insertBefore(renderer.domElement,stage.firstChild.nextSibling);
    const scene=new T.Scene();
    const camera=new T.OrthographicCamera(-6,6,5,-5,.1,60);
    camera.position.set(9.5,8.5,10.5);camera.lookAt(0,1,0);
    const root=new T.Group();scene.add(root);
    const palette={ivory:0xF7F8F4,white:0xFFFFFF,sage:0xDCECE8,teal:0x205B63,honey:0xE8BD82,slate:0x19343B,skin:0xC98F69,wood:0xB69A78,gray:0xA5B4B0,glass:0xB8DDE0,leaf:0x4D8271,trim:0xCABDA6,screen:0x7EC5C3};
    const mats={}; Object.keys(palette).forEach(k=>mats[k]=new T.MeshStandardMaterial({color:palette[k],roughness:.8,metalness:0}));
    function box(parent,w,h,d,x,y,z,k){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mats[k]);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
    function sphere(parent,r,x,y,z,k,sx=1,sy=1,sz=1){const mesh=new T.Mesh(new T.SphereGeometry(r,16,12),mats[k]);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;}
    // Rounded furniture is bevelled procedurally; no model downloads.
    const roundedCache=new Map();
    function rounded(parent,w,h,d,x,y,z,k,r=.055){
      r=Math.min(r,w*.24,h*.24,d*.24);
      const id=[w,h,d,r].join(":");
      if(!roundedCache.has(id)){
        const shape=new T.Shape(),a=w/2-r,b=h/2-r;
        shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a,b);shape.closePath();
        const depth=d-2*r;
        const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,steps:1,curveSegments:2});
        geometry.translate(0,0,-depth/2);
        // Normalized planar UVs keep the wood grain consistent on the desk face.
        const pos=geometry.attributes.position,uv=geometry.attributes.uv;
        for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/w+.5,pos.getY(i)/h+.5);
        uv.needsUpdate=true;roundedCache.set(id,geometry);
      }
      const mesh=new T.Mesh(roundedCache.get(id),mats[k]);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
    const woodCanvas=document.createElement("canvas");woodCanvas.width=256;woodCanvas.height=128;
    const woodCtx=woodCanvas.getContext("2d");
    if(woodCtx){
      woodCtx.fillStyle="#eee6d7";woodCtx.fillRect(0,0,256,128);
      for(let y=0;y<128;y+=2){
        woodCtx.strokeStyle="rgba(115,82,50,"+(0.025+.035*(1+Math.sin(y*.71))/2)+")";
        woodCtx.beginPath();for(let x=0;x<=256;x+=8){const v=y+1.8*Math.sin(x*.032+y*.09)+.8*Math.sin(x*.11+y);if(x===0)woodCtx.moveTo(x,v);else woodCtx.lineTo(x,v);}woodCtx.stroke();
      }
      const grain=new T.CanvasTexture(woodCanvas);grain.colorSpace=T.SRGBColorSpace;grain.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());mats.wood.map=grain;mats.wood.needsUpdate=true;
    }
    const objectHits=[];
    function pickable(mesh,index){mesh.userData.clinicArea=index;objectHits.push(mesh);return mesh;}
    // Soft floor contact shadows, shared by all objects.
    mats.glass.transparent=true;mats.glass.opacity=.32;mats.glass.depthWrite=false;
    mats.screen.emissive.setHex(0x327B78);mats.screen.emissiveIntensity=.42;
    const shadowCanvas=document.createElement("canvas");shadowCanvas.width=shadowCanvas.height=64;
    const shadowCtx=shadowCanvas.getContext("2d");
    const grad=shadowCtx.createRadialGradient(32,32,1,32,32,31);
    grad.addColorStop(0,"rgba(20,42,43,.32)");grad.addColorStop(.55,"rgba(20,42,43,.14)");grad.addColorStop(1,"rgba(20,42,43,0)");
    shadowCtx.fillStyle=grad;shadowCtx.fillRect(0,0,64,64);
    const shadowTexture=new T.CanvasTexture(shadowCanvas);
    const shadowMaterial=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    function contactShadow(x,z,w,d){
      const mesh=new T.Mesh(new T.PlaneGeometry(w,d),shadowMaterial);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.237,z);root.add(mesh);return mesh;
    }
    function cylinder(parent,r1,r2,h,x,y,z,k){
      const mesh=new T.Mesh(new T.CylinderGeometry(r1,r2,h,18),mats[k]);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
    function person(x,z,coat,skin="skin"){
      const p=new T.Group();p.position.set(x,.16,z);root.add(p);
      const legs=[-.13,.13].map(x=>{
        const leg=new T.Group();leg.position.set(x,.51,0);p.add(leg);
        box(leg,.19,.22,.23,0,-.105,0,"slate");
        const knee=new T.Group();knee.position.y=-.21;leg.add(knee);
        box(knee,.17,.25,.20,0,-.125,0,"slate");
        box(knee,.23,.10,.35,0,-.25,.05,"slate");
        leg.userData.knee=knee;
        return leg;
      });
      const torso=sphere(p,.38,0,.78,0,coat,.8,1.05,.55);
      const head=new T.Group();head.position.y=1.32;p.add(head);
      sphere(head,.26,0,0,0,skin,.9,1,.95);
      sphere(head,.25,0,.11,-.025,"slate",1,.62,1);
      const eyes=[-.085,.085].map(x=>sphere(head,.034,x,.01,.225,"slate",1,1,.65));
      sphere(head,.039,0,-.035,.238,skin,.8,.85,.9);
      const smile=new T.Mesh(new T.TorusGeometry(.065,.009,6,14,Math.PI),mats.slate);smile.rotation.z=Math.PI;smile.position.set(0,-.09,.218);head.add(smile);
      // Articulated upper arm, elbow and forearm for readable greeting gestures.
      function makeArm(side){
        const shoulder=new T.Group();shoulder.position.set(side*.31,.99,0);p.add(shoulder);
        shoulder.rotation.z=side*.12;
        box(shoulder,.16,.23,.18,0,-.105,0,coat);
        const elbow=new T.Group();elbow.position.y=-.21;shoulder.add(elbow);
        box(elbow,.15,.18,.17,0,-.085,0,coat);
        sphere(elbow,.10,0,-.21,0,skin);
        shoulder.userData.elbow=elbow;
        return shoulder;
      }
      const arm=makeArm(1),left=makeArm(-1);
      if(coat==="white"){box(p,.13,.05,.018,.10,.91,.21,"teal");}
      return {p,arm,left,legs,head,eyes,torso,shadow:contactShadow(x,z,.92,.8)};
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
    // Architectural trim, tile seams and wall art, all procedural.
    box(root,7.4,.095,.08,0,.30,-2.79,"trim");
    box(root,.08,.095,5.6,-3.61,.30,0,"trim");
    for(let x=-3.1;x<3.6;x+=.78)box(root,.014,.004,5.7,x,.231,0,"trim");
    for(let z=-2.4;z<2.9;z+=.78)box(root,7.4,.004,.014,0,.231,z,"trim");
    for(const x of [-2.8,-1.7]){
      box(root,.7,.55,.055,x,1.33,-2.80,"wood");
      box(root,.59,.44,.06,x,1.33,-2.76,"white");
      box(root,.32,.045,.02,x,1.40,-2.72,"teal");
      box(root,.26,.025,.02,x,1.29,-2.72,"sage");
    }
    // Reception desk, laptop, and a little medical cross.
    pickable(rounded(root,2.05,.85,.92,-1.95,.65,.65,"teal",.11),0);
    pickable(rounded(root,2.17,.12,1.06,-1.95,1.12,.65,"white",.04),0);
    // Keyboard close to the receptionist, screen facing the receptionist.
    const keyboard=pickable(rounded(root,.55,.035,.28,-2.05,1.202,.27,"slate",.012),0);
    for(let row=0;row<3;row++)for(let col=0;col<9;col++)box(root,.041,.008,.045,-2.25+col*.05,1.224,.18+row*.065,"gray");
    const laptop=pickable(rounded(root,.56,.35,.05,-2.05,1.39,.48,"slate",.018),0);laptop.rotation.x=.15;
    contactShadow(-1.95,.65,2.65,1.55);
    pickable(rounded(root,1.7,.62,.035,-1.95,.66,1.105,"wood",.008),0);
    for(let i=0;i<12;i++)box(root,.025,.58,.028,-2.72+i*.14,.66,1.143,"trim");
    const display=pickable(box(root,.47,.27,.012,-2.05,1.39,.447,"screen"),0);display.rotation.x=.15;
    box(root,.24,.035,.30,-2.65,1.20,.72,"sage");
    box(root,.24,.035,.30,-2.65,1.235,.72,"white");
    box(root,.33,.10,.025,-1.95,.68,1.17,"white");
    box(root,.10,.33,.025,-1.95,.68,1.17,"white");
    const nurse=person(-2.05,-.22,"teal");
    nurse.p.rotation.y=.15;
    const doctor=person(.25,-1.75,"white");
    doctor.p.rotation.y=-.10;doctor.arm.rotation.z=.16;
    // A clipboard is parented to the doctor's forearm so it never floats.
    const clipboard=new T.Group();doctor.left.userData.elbow.add(clipboard);
    clipboard.position.set(0,-.19,.10);clipboard.rotation.x=-.20;
    rounded(clipboard,.30,.38,.035,0,0,0,"wood",.012);
    box(clipboard,.25,.32,.008,0,0,.022,"white");
    box(clipboard,.12,.035,.017,0,.155,.027,"gray");
    for(let i=0;i<4;i++)box(clipboard,.17,.008,.008,0,.08-i*.055,.031,"teal");
    clipboard.visible=false;
    // Waiting chairs with back rests, seat cushions and four legs.
    function chair(x,z){
      contactShadow(x,z,.95,.95);
      pickable(rounded(root,.68,.10,.69,x,.43,z,"wood",.025),1);
      pickable(rounded(root,.68,.13,.68,x,.50,z,"honey",.055),1);
      pickable(rounded(root,.68,.62,.15,x,.79,z-.31,"honey",.055),1);
      [-.25,.25].forEach(dx=>[-.25,.25].forEach(dz=>box(root,.075,.18,.075,x+dx,.32,z+dz,"wood")));
    }
    chair(.3,1.95);chair(1.28,1.95);chair(2.26,1.95);
    const visitor=person(-1.9,1.65,"honey");visitor.p.rotation.y=Math.PI;
    visitor.p.position.y=.23;
    const rings=journeyStops.map(item=>{
      const material=new T.MeshBasicMaterial({color:0x205B63,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
      const ring=new T.Mesh(new T.RingGeometry(.72,.80,48),material);
      ring.rotation.x=-Math.PI/2;ring.position.set(item.zone[0],.242,item.zone[1]);root.add(ring);return ring;
    });
    const floorHits=journeyStops.map(item=>{
      const hit=new T.Mesh(new T.CircleGeometry(1.15,32),new T.MeshBasicMaterial({visible:false,side:T.DoubleSide}));
      hit.rotation.x=-Math.PI/2;hit.position.set(item.zone[0],.245,item.zone[1]);root.add(hit);return hit;
    });
    // Consultation table, examination couch and privacy partition.
    pickable(rounded(root,1.2,.55,.82,2.24,.48,-1.76,"sage",.07),2);
    pickable(rounded(root,1.32,.18,.92,2.24,.86,-1.76,"white",.06),2);
    pickable(rounded(root,.44,.16,.75,2.70,1.01,-1.76,"sage",.055),2);
    // Patient-side monitor on a small stand outside the walking aisle.
    cylinder(root,.13,.16,.06,2.87,.27,-2.43,"gray");
    cylinder(root,.035,.035,.85,2.87,.72,-2.43,"gray");
    pickable(rounded(root,.48,.32,.085,2.87,1.20,-2.43,"slate",.025),2);
    pickable(box(root,.40,.24,.015,2.87,1.20,-2.38,"screen"),2);
    for(let i=0;i<3;i++)box(root,.08,.014,.018,2.74+i*.10,1.20,-2.365,"white");
    box(root,.12,1.27,1.56,1.0,.82,-2.0,"sage");
    box(root,.16,.07,1.56,1.0,1.49,-2.0,"teal");
    contactShadow(2.24,-1.76,1.65,1.25);
    // Frosted privacy glass, framed at the top; keep the walking aisle open.
    box(root,.045,.42,1.48,1.0,1.71,-2.0,"glass");
    box(root,.07,.055,1.50,1.0,1.94,-2.0,"teal");
    // Medical trolley and supplies, away from the patient's walking route.
    pickable(rounded(root,.58,.08,.45,3.10,.74,-1.45,"white",.022),2);
    box(root,.58,.08,.45,3.10,.35,-1.45,"sage");
    for(const dx of [-.23,.23])for(const dz of [-.17,.17]){
      box(root,.055,.43,.055,3.10+dx,.50,-1.45+dz,"gray");
      sphere(root,.06,3.10+dx,.26,-1.45+dz,"slate");
    }
    cylinder(root,.075,.075,.18,2.96,.87,-1.45,"teal");
    box(root,.18,.07,.20,3.24,.82,-1.45,"white");
    // Clinic sign and small planter, with no fabricated queue information.
    box(root,.78,.5,.035,-.25,1.2,-2.81,"teal");
    box(root,.36,.11,.045,-.25,1.2,-2.78,"white");box(root,.11,.36,.045,-.25,1.2,-2.78,"white");
    box(root,.43,.40,.43,3.15,.37,.15,"wood");
    contactShadow(3.15,.15,.9,.9);
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      const leaf=sphere(root,.22,3.15+Math.sin(a)*.16,.72+(i%3)*.08,.15+Math.cos(a)*.16,"leaf",.55,1.65,.35);
      leaf.rotation.z=Math.sin(a)*.6;leaf.rotation.x=Math.cos(a)*.6;
    }
    cylinder(root,.15,.11,.27,-3.15,.37,1.88,"wood");
    for(let i=0;i<5;i++)sphere(root,.13,-3.15+Math.sin(i*1.7)*.10,.63+i%2*.07,1.88+Math.cos(i*1.7)*.10,"leaf",.7,1.4,.7);
    // A decorative clinic sign, without public queue information.
    const boardCanvas=document.createElement("canvas");boardCanvas.width=512;boardCanvas.height=256;
    const boardCtx=boardCanvas.getContext("2d");
    const boardTexture=new T.CanvasTexture(boardCanvas);boardTexture.colorSpace=T.SRGBColorSpace;
    const board=new T.Mesh(new T.PlaneGeometry(1.48,.74),new T.MeshBasicMaterial({map:boardTexture}));
    board.position.set(2.22,1.25,-2.80);root.add(board);
    // Soft screen and interior lighting without real-time shadow maps.
    const lamp=new T.PointLight(0xFFD7A0,0,5,2);lamp.position.set(1.65,2.4,-1.7);scene.add(lamp);
    const receptionLamp=new T.PointLight(0xFFE0AB,0,4,2);receptionLamp.position.set(-2.1,2.4,.3);scene.add(receptionLamp);
    let themeDark=false;
    const hemi=new T.HemisphereLight(0xffffff,0x9ab7ad,2.2);scene.add(hemi);
    const key=new T.DirectionalLight(0xffffff,3.0);key.position.set(4,9,6);scene.add(key);
    const fill=new T.DirectionalLight(0xcbe9e5,.8);fill.position.set(-6,4,-2);scene.add(fill);
    let visible=false,raf=0,last=0,deadline=0,px=0,py=0,scrollLean=0;
    let viewWidth=0,viewHeight=0,roomHover=-1;
    const look=new T.Vector3(0,1,0), cameraOffset=new T.Vector3(9.5,7.5,10.5), desiredOffset=new T.Vector3(9.5,7.5,10.5);
    const desiredLook=new T.Vector3(...journeyStops[journeyIndex].target);
    let zoom=1,desiredZoom=journeyStops[journeyIndex].zoom,transition=null,greetStart=0,seatAmount=0,pendingPointer=null;
    const GREET_MS=3200, WELCOME_MS=2800, STAND_Y=.23, SEAT_Y=.14, FRONT_Z=2.67;
    let welcomeStart=0,welcomeDone=false;
    let exploring=false,orbitYaw=0,orbitPitch=0,exploreZoom=1,targetYaw=0,targetPitch=0,targetExploreZoom=1;
    let drag=null,hadDrag=false;
    const exploreBtn=document.getElementById("clinicExploreBtn"),toolsBar=document.getElementById("clinicExploreControls");
    const hotspots=Array.from(stage.querySelectorAll("[data-clinic-hotspot]"));
    const anchors=[new T.Vector3(-1.95,1.55,.65),new T.Vector3(1.28,1.35,1.95),new T.Vector3(.25,1.95,-1.75)];
    const projected=new T.Vector3(),orbitVector=new T.Vector3(),spherical=new T.Spherical();
    const hotspotText=["Book an appointment at reception","Track your token in the waiting area","Meet your doctor in consultation"];
    const hint=document.getElementById("clinicObjectHint");
    let idleStart=0,idleUntil=0;
    function startIdle(now=performance.now()){
      idleStart=now;idleUntil=now+2800;wake(2850);
    }
    function resetIdle(){
      idleStart=idleUntil=0;clipboard.visible=false;
      [nurse,doctor,visitor].forEach(p=>{p.torso.scale.set(.8,1.05,.55);p.head.rotation.x=0;p.eyes.forEach(e=>e.scale.y=1);});
    }
    const welcomeLabel=document.getElementById('clinicWelcomeLabel');
    let lightingTarget={hemi:2.2,key:3,fill:.8},lightTransition=null;
    const ease=t=>t*t*(3-2*t);
    const lerp=(a,b,t)=>a+(b-a)*t;
    function updateView(){
      orbitVector.copy(cameraOffset);
      spherical.setFromVector3(orbitVector);spherical.theta+=orbitYaw;
      spherical.phi=T.MathUtils.clamp(spherical.phi+orbitPitch,.50,1.32);
      orbitVector.setFromSpherical(spherical);
      camera.position.copy(look).add(orbitVector);
      camera.lookAt(look);
      camera.zoom=zoom*exploreZoom;
      camera.updateProjectionMatrix();
    }
    function updateRings(){
      rings.forEach((ring,i)=>{
        ring.material.color.setHex(themeDark?0x8FC9BE:0x205B63);
        ring.material.opacity=i===journeyIndex?.75:i===roomHover?.40:.06;
      });
    }
    function turnToward(current,target,t){return current+Math.atan2(Math.sin(target-current),Math.cos(target-current))*t;}
    function facePerson(from,to){return Math.atan2(to.position.x-from.position.x,to.position.z-from.position.z);}
    function facing(index){
      if(index===1)return 0;
      const destination=journeyStops[index].visitor;
      const partner=index===0?nurse:doctor;
      return Math.atan2(partner.p.position.x-destination[0],partner.p.position.z-destination[1]);
    }
    function setSeat(amount,stride=0){
      seatAmount=amount;
      visitor.legs.forEach((leg,i)=>{
        const swing=stride*(i===0?1:-1);
        leg.rotation.x=-1.17*amount+swing*(1-amount);
        leg.userData.knee.rotation.x=1.17*amount+Math.max(0,-swing)*.45*(1-amount);
      });
      visitor.p.position.y=lerp(STAND_Y,SEAT_Y,amount)+Math.abs(stride)*.035*(1-amount);
      visitor.p.rotation.x=.055*amount;
      visitor.arm.rotation.x=-.33*amount-stride*.55*(1-amount);
      visitor.left.rotation.x=-.30*amount+stride*.55*(1-amount);
    }
    function restArms(){
      [nurse,doctor,visitor].forEach(person=>{
        person.arm.rotation.z=.12;person.left.rotation.z=-.12;
        person.arm.userData.elbow.rotation.set(0,0,0);
        person.left.userData.elbow.rotation.set(0,0,0);
      });
      nurse.arm.rotation.x=0;nurse.left.rotation.x=0;doctor.arm.rotation.x=0;doctor.left.rotation.x=0;
      resetIdle();
      nurse.p.rotation.y=journeyIndex===0?facePerson(nurse.p,visitor.p):.15;
      doctor.p.rotation.y=journeyIndex===2?facePerson(doctor.p,visitor.p):-.10;
      // Keep the seated pose intact when the animation settles.
      setSeat(seatAmount);
    }
    function greetingArm(arm,side,progress){
      const t=Math.max(0,Math.min(1,progress));
      const lift=ease(Math.min(1,t/.23))*ease(Math.min(1,(1-t)/.25));
      arm.rotation.z=side*(.12+1.16*lift);
      arm.rotation.x=-.22*lift;
      arm.userData.elbow.rotation.z=side*(.96+.30*Math.sin(t*Math.PI*8))*lift;
    }
    function snapJourney(){
      const item=journeyStops[journeyIndex];
      look.copy(desiredLook);cameraOffset.copy(desiredOffset);zoom=desiredZoom;
      visitor.p.position.set(item.visitor[0],STAND_Y,item.visitor[1]);
      visitor.p.rotation.y=facing(journeyIndex);
      transition=null;setSeat(journeyIndex===1?1:0);restArms();updateView();updateRings();
    }
    function beginGreeting(){
      greetStart=performance.now();
      wake(GREET_MS+100);
    }
    function beginWelcome(){
      welcomeDone=true;
      if(reduced.matches)return;
      welcomeStart=performance.now();greetStart=0;
      if(welcomeLabel)welcomeLabel.classList.add('is-greeting');
      wake(WELCOME_MS+150);
    }
    function finishWelcome(){
      welcomeStart=0;
      if(welcomeLabel)welcomeLabel.classList.remove('is-greeting');
    }
    function goToJourney(index,replay=false){
      finishWelcome();
      if(exploring){targetYaw=0;targetPitch=0;targetExploreZoom=1;}
      const item=journeyStops[index];
      desiredLook.set(...item.target);desiredZoom=item.zoom;
      desiredOffset.set(index===2?6.8:9.5,index===2?6.4:7.5,index===2?12:10.5);
      if(reduced.matches||!visible||document.hidden){snapJourney();render();return;}
      if(replay){if(!transition){if(index!==1)beginGreeting();else startIdle();}return;}
      resetIdle();
      const from=visitor.p.position.clone(), initialSeat=seatAmount;
      const standPoint=new T.Vector3(from.x,STAND_Y,from.z);
      const leavingChair=initialSeat>.01;
      if(leavingChair)standPoint.z=FRONT_Z;
      const to=new T.Vector3(item.visitor[0],STAND_Y,index===1?FRONT_Z:item.visitor[1]);
      // Route around the chair row via the clear aisle.
      const path=[standPoint];
      if(standPoint.z>2.22){
        path.push(new T.Vector3(-.48,STAND_Y,FRONT_Z),new T.Vector3(-.48,STAND_Y,1.30));
      }else if(Math.abs(standPoint.x-to.x)>.8){
        path.push(new T.Vector3(standPoint.x,STAND_Y,1.30));
      }
      if(index===1){
        path.push(new T.Vector3(-.48,STAND_Y,1.30),new T.Vector3(-.48,STAND_Y,FRONT_Z));
      }else if(Math.abs(standPoint.x-to.x)>.8||standPoint.z>2.22){
        path.push(new T.Vector3(to.x,STAND_Y,1.30));
      }
      path.push(to);
      const points=path.filter((p,i)=>i===0||p.distanceTo(path[i-1])>.025);
      if(points.length<2)points.push(to.clone().add(new T.Vector3(.001,0,0)));
      const curve=new T.CatmullRomCurve3(points,false,"centripetal");
      const rise=leavingChair?560:0, walk=Math.max(850,Math.min(3200,curve.getLength()*430)), settle=index===1?720:380;
      transition={start:performance.now(),fromLook:look.clone(),fromZoom:zoom,fromOffset:cameraOffset.clone(),from,fromAngle:visitor.p.rotation.y,initialSeat,standPoint,to,curve,distance:curve.getLength(),rise,walk,settle,duration:rise+walk+settle,settleAngle:null};
      greetStart=0;updateRings();wake(transition.duration+GREET_MS+150);
    }
    onJourneyChange=goToJourney;
    const raycaster=new T.Raycaster(),pointer=new T.Vector2();
    function roomAt(e){
      const r=stage.getBoundingClientRect();if(!r.width||!r.height)return -1;
      pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
      scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      raycaster.setFromCamera(pointer,camera);
      const object=raycaster.intersectObjects(objectHits,false)[0];
      if(object)return object.object.userData.clinicArea;
      const hits=raycaster.intersectObjects(floorHits,false);
      return hits.length?floorHits.indexOf(hits[0].object):-1;
    }
    function render(){
      if(!viewWidth||!viewHeight||!visible||document.hidden)return;
      visitor.shadow.position.x=visitor.p.position.x;visitor.shadow.position.z=visitor.p.position.z;
      renderer.render(scene,camera);
      hotspots.forEach((button,i)=>{
        if(!exploring&&roomHover!==i&&document.activeElement!==button){button.hidden=true;return;}
        projected.copy(anchors[i]);root.localToWorld(projected);projected.project(camera);
        const x=(projected.x*.5+.5)*viewWidth,y=(-projected.y*.5+.5)*viewHeight;
        button.hidden=projected.z>1||x<35||x>viewWidth-35||y<48||y>viewHeight-35;
        if(!button.hidden){button.style.left=x+"px";button.style.top=y+"px";}
        button.setAttribute("aria-pressed",String(i===journeyIndex));
        button.classList.toggle("is-object-hovered",roomHover===i);
      });
    }
    function syncObjectHint(){if(hint){hint.hidden=roomHover<0;hint.textContent=roomHover<0?"":hotspotText[roomHover];}}
    function cameraChange(){
      if(reduced.matches){orbitYaw=targetYaw;orbitPitch=targetPitch;exploreZoom=targetExploreZoom;updateView();render();}
      else wake(850);
    }
    function resetCamera(){targetYaw=0;targetPitch=0;targetExploreZoom=1;cameraChange();}
    function setExplore(next){
      exploring=next;stage.classList.toggle("is-exploring",next);
      if(exploreBtn){exploreBtn.setAttribute("aria-pressed",String(next));exploreBtn.querySelector("span:last-child").textContent=next?"Exit explore":"Explore in 3D";}
      if(toolsBar)toolsBar.hidden=!next;
      if(!next){drag=null;resetCamera();}else {render();wake(3500);}
    }
    function boardUpdate(){
      if(!boardCtx)return;
      boardCtx.fillStyle="#19343B";boardCtx.fillRect(0,0,512,256);
      boardCtx.fillStyle="#DCECE8";boardCtx.font="600 36px sans-serif";boardCtx.textAlign="center";
      boardCtx.fillText("CLINIC CARE",256,72);
      boardCtx.fillStyle=themeDark?"#8FC9BE":"#DCECE8";
      boardCtx.beginPath();boardCtx.roundRect(228,100,56,110,8);boardCtx.roundRect(201,127,110,56,8);boardCtx.fill();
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
      mats.trim.color.setHex(themeDark?0x50605B:palette.trim);
      lamp.intensity=themeDark?4.5:0;receptionLamp.intensity=themeDark?3:0;
      mats.screen.emissiveIntensity=themeDark?1.1:.42;
      shadowMaterial.opacity=themeDark?.66:1;
      lightingTarget={hemi:themeDark?1.65:2.2,key:themeDark?2.05:3.0,fill:themeDark?.65:.8};
      if(!visible||reduced.matches){hemi.intensity=lightingTarget.hemi;key.intensity=lightingTarget.key;fill.intensity=lightingTarget.fill;lightTransition=null;}
      else {lightTransition={start:performance.now(),hemi:hemi.intensity,key:key.intensity,fill:fill.intensity};wake(500);}
      updateRings();boardUpdate();render();
    }
    function resize(){
      const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
      viewWidth=w;viewHeight=h;renderer.setSize(w,h,false);
      const aspect=w/h,half=Math.max(4.5,5.5/aspect);
      camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;
      updateView();render();
    }
    function animate(now){
      raf=0;
      if(!visible||reduced.matches||document.hidden)return;
      // Use the display refresh rate, rather than discarding every other frame.
      const dt=last?Math.min((now-last)/1000,.05):1/60;last=now;
      const follow=1-Math.exp(-dt*7);
      root.rotation.y+=((exploring?0:px*.055+scrollLean*.035)-root.rotation.y)*follow;
      root.rotation.x+=((exploring?0:py*.016)-root.rotation.x)*follow;
      orbitYaw+=(targetYaw-orbitYaw)*follow;orbitPitch+=(targetPitch-orbitPitch)*follow;
      exploreZoom+=(targetExploreZoom-exploreZoom)*follow;
      if(pendingPointer){
        const hover=roomAt(pendingPointer);pendingPointer=null;
        if(hover!==roomHover){roomHover=hover;stage.classList.toggle("is-room-hovered",hover>=0);syncObjectHint();updateRings();}
      }
      if(lightTransition){
        const t=ease(Math.min(1,(now-lightTransition.start)/420));
        hemi.intensity=lerp(lightTransition.hemi,lightingTarget.hemi,t);
        key.intensity=lerp(lightTransition.key,lightingTarget.key,t);
        fill.intensity=lerp(lightTransition.fill,lightingTarget.fill,t);
        if(t>=1)lightTransition=null;
      }
      if(transition){
        const tr=transition, elapsed=Math.max(0,now-tr.start);
        const cameraT=ease(Math.min(1,elapsed/1250));
        look.copy(tr.fromLook).lerp(desiredLook,cameraT);
        cameraOffset.copy(tr.fromOffset).lerp(desiredOffset,cameraT);
        zoom=lerp(tr.fromZoom,desiredZoom,cameraT);updateView();
        if(elapsed<tr.rise){
          const t=ease(elapsed/tr.rise);
          visitor.p.position.copy(tr.from).lerp(tr.standPoint,t);
          visitor.p.rotation.y=turnToward(tr.fromAngle,0,t);setSeat(tr.initialSeat*(1-t));
        }else if(elapsed<tr.rise+tr.walk){
          const t=(elapsed-tr.rise)/tr.walk, progress=ease(t);
          visitor.p.position.copy(tr.curve.getPointAt(progress));
          const tangent=tr.curve.getTangentAt(Math.min(.999,progress));
          if(tangent.lengthSq()>.001)visitor.p.rotation.y=turnToward(visitor.p.rotation.y,Math.atan2(tangent.x,tangent.z),1-Math.exp(-dt*12));
          const stride=Math.sin(progress*tr.distance*10)*.31*Math.min(1,t*7,(1-t)*7);
          setSeat(0,stride);
        }else{
          const t=ease(Math.min(1,(elapsed-tr.rise-tr.walk)/tr.settle));
          if(tr.settleAngle===null)tr.settleAngle=visitor.p.rotation.y;
          const item=journeyStops[journeyIndex];
          visitor.p.position.set(lerp(tr.to.x,item.visitor[0],t),STAND_Y,lerp(tr.to.z,item.visitor[1],t));
          visitor.p.rotation.y=turnToward(tr.settleAngle,facing(journeyIndex),t);
          setSeat(journeyIndex===1?t:0);
          if(t>=1){
            transition=null;look.copy(desiredLook);cameraOffset.copy(desiredOffset);zoom=desiredZoom;updateView();
            visitor.p.rotation.y=facing(journeyIndex);setSeat(journeyIndex===1?1:0);
            if(journeyIndex!==1){greetStart=now;deadline=Math.max(deadline,now+GREET_MS+100);}else startIdle(now);
          }
        }
      }
      // Staff greet first, and the yellow patient clearly returns the wave.
      // Left arm is on the camera-facing side of the patient at both desks.
      const elapsedGreeting=greetStart?now-greetStart:GREET_MS;
      const staffT=Math.max(0,Math.min(1,elapsedGreeting/2550));
      const patientT=Math.max(0,Math.min(1,(elapsedGreeting-420)/2600));
      const greetingActive=!!greetStart&&!transition&&elapsedGreeting<GREET_MS;
      if(greetStart&&!greetingActive&&!transition){greetStart=0;startIdle(now);}
      if(!transition){
        setSeat(journeyIndex===1?1:0);
        if(journeyIndex!==1)visitor.p.rotation.y=turnToward(visitor.p.rotation.y,facing(journeyIndex),follow);
      }
      [nurse,doctor,visitor].forEach(person=>{
        person.arm.rotation.z=.12;person.left.rotation.z=-.12;
        person.arm.userData.elbow.rotation.set(0,0,0);person.left.userData.elbow.rotation.set(0,0,0);
      });
      nurse.arm.rotation.x=0;nurse.left.rotation.x=0;doctor.arm.rotation.x=0;doctor.left.rotation.x=0;clipboard.visible=false;
      if(greetingActive&&journeyIndex!==1){
        greetingArm(journeyIndex===0?nurse.arm:doctor.arm,1,staffT);
        greetingArm(visitor.left,-1,patientT);
      }
      doctor.p.rotation.y=turnToward(doctor.p.rotation.y,journeyIndex===2&&!transition?facePerson(doctor.p,visitor.p):-.10,follow);
      // One short welcome for the arriving website visitor, separate from
      // the patient's reception and consultation gestures.
      if(welcomeStart&&!transition&&journeyIndex===0){
        const t=Math.min(1,Math.max(0,(now-welcomeStart)/WELCOME_MS));
        const facingWeight=ease(Math.min(1,t/.18))*ease(Math.min(1,(1-t)/.22));
        root.updateMatrixWorld(true);
        const localCamera=root.worldToLocal(camera.position.clone());
        const viewerAngle=Math.atan2(localCamera.x-nurse.p.position.x,localCamera.z-nurse.p.position.z);
        nurse.p.rotation.y=turnToward(facePerson(nurse.p,visitor.p),viewerAngle,facingWeight);
        greetingArm(nurse.arm,1,t);
        if(t>=1){
          finishWelcome();
          // After the homepage welcome, show the reception exchange as well.
          greetStart=now;deadline=Math.max(deadline,now+GREET_MS+100);
        }
      }else{
        nurse.p.rotation.y=turnToward(nurse.p.rotation.y,journeyIndex===0&&!transition?facePerson(nurse.p,visitor.p):.15,follow);
      }
      // Short, eased action sequences. No permanent render loop.
      const idle=!transition&&!greetingActive&&!welcomeStart&&now<idleUntil;
      const idleT=idle?Math.max(0,(now-idleStart)/(idleUntil-idleStart)):0;
      const weight=idle?ease(Math.min(1,idleT/.17))*ease(Math.min(1,(1-idleT)/.22)):0;
      [nurse,doctor,visitor].forEach((person,i)=>{
        const phase=(now/1000+i*.77)%3.1;
        const blink=phase>2.94?Math.max(.13,Math.abs(phase-3.02)/.08):1;
        person.eyes.forEach(eye=>eye.scale.y=blink);
        const breath=idle?Math.sin((now-idleStart)*.003+i)*.014*weight:0;
        person.torso.scale.set(.8*(1+breath),1.05*(1+breath*.5),.55*(1+breath));
        person.head.rotation.x=idle?Math.sin(now*.002+i)*.025*weight:0;
      });
      if(idle){
        // Receptionist's articulated forearms reach toward the keyboard.
        nurse.p.rotation.y=turnToward(nurse.p.rotation.y,0,weight*.18);
        nurse.head.rotation.x=.15*weight;
        [nurse.arm,nurse.left].forEach((arm,i)=>{
          arm.rotation.z=(i===0?-.08:.08)*weight;
          arm.rotation.x=(-1.22+.07*Math.sin(now*.018+i*2))*weight;
          arm.userData.elbow.rotation.x=(-.36+.08*Math.sin(now*.019+i*2))*weight;
        });
        // Doctor looks down at the clipboard, then nods to the visitor.
        if(journeyIndex===2){
          clipboard.visible=weight>.18;
          doctor.left.rotation.x=-.83*weight;doctor.left.rotation.z=-.18;
          doctor.left.userData.elbow.rotation.x=-.95*weight;
          doctor.head.rotation.x=(.16+.06*Math.sin(idleT*Math.PI*4))*weight;
          visitor.head.rotation.x=(.04+.09*Math.sin(idleT*Math.PI*3))*weight;
        }else if(journeyIndex===1)visitor.head.rotation.y=.08*Math.sin(idleT*Math.PI*2)*weight;
      }else visitor.head.rotation.y=0;
      updateView();render();
      const cameraMoving=Math.abs(targetYaw-orbitYaw)+Math.abs(targetPitch-orbitPitch)+Math.abs(targetExploreZoom-exploreZoom)>.002;
      if(now<deadline||transition||lightTransition||pendingPointer||cameraMoving||Math.abs(root.rotation.y-(exploring?0:px*.055+scrollLean*.035))>.001||Math.abs(root.rotation.x-(exploring?0:py*.016))>.001)raf=requestAnimationFrame(animate);
      else {restArms();[nurse,doctor,visitor].forEach(person=>{person.head.rotation.x=0;person.eyes.forEach(eye=>eye.scale.y=1);});render();last=0;}
    }
    function wake(ms=750){
      if(!visible||reduced.matches||document.hidden)return;
      deadline=Math.max(deadline,performance.now()+ms);
      if(!raf)raf=requestAnimationFrame(animate);
    }
    function stop(){
      if(raf)cancelAnimationFrame(raf);raf=0;last=0;deadline=0;
      root.rotation.set(0,0,0);pendingPointer=null;greetStart=0;finishWelcome();snapJourney();
      hemi.intensity=lightingTarget.hemi;key.intensity=lightingTarget.key;fill.intensity=lightingTarget.fill;lightTransition=null;render();
    }
    function setVisible(next){
      const was=visible;visible=next;
      if(visible){resize();boardUpdate();render();if(!was){if(!welcomeDone&&journeyIndex===0)beginWelcome();else if(journeyIndex!==1)beginGreeting();else startIdle();}}
      else stop();
    }
    if("IntersectionObserver" in window)new IntersectionObserver(e=>setVisible(e[0].isIntersecting&&home.classList.contains("active-view")),{threshold:.03}).observe(stage);
    else setVisible(true);
    if("ResizeObserver" in window)new ResizeObserver(resize).observe(stage);
    else window.addEventListener("resize",resize,{passive:true});
    stage.addEventListener("pointermove",e=>{
      if(!fine.matches||e.pointerType!=="mouse")return;
      if(e.target!==renderer.domElement)return;
      if(reduced.matches){roomHover=roomAt(e);stage.classList.toggle("is-room-hovered",roomHover>=0);syncObjectHint();updateRings();render();return;}
      const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
      pendingPointer={clientX:e.clientX,clientY:e.clientY};
      px=(e.clientX-r.left)/r.width*2-1;py=(e.clientY-r.top)/r.height*2-1;wake(600);
    },{passive:true});
    stage.addEventListener("pointerleave",()=>{px=0;py=0;pendingPointer=null;roomHover=-1;stage.classList.remove("is-room-hovered");syncObjectHint();updateRings();render();wake(700);},{passive:true});
    let pointerStart=null;
    const canvas=renderer.domElement;
    canvas.addEventListener("pointerdown",e=>{
      if(e.button!==0)return;
      pointerStart={x:e.clientX,y:e.clientY};hadDrag=false;
      if(exploring){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}
    });
    canvas.addEventListener("pointermove",e=>{
      if(!drag||drag.id!==e.pointerId||!exploring)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
      if(pointerStart&&Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>5)hadDrag=true;
      if(!hadDrag)return;
      targetYaw=T.MathUtils.clamp(targetYaw-dx*.006,-.72,.72);
      targetPitch=T.MathUtils.clamp(targetPitch+dy*.004,-.25,.25);cameraChange();
    });
    const endDrag=()=>{drag=null;};
    canvas.addEventListener("pointerup",endDrag);
    canvas.addEventListener("lostpointercapture",endDrag);
    canvas.addEventListener("pointercancel",()=>{drag=null;pointerStart=null;});
    canvas.addEventListener("click",e=>{
      if(!stage.classList.contains("is-ready")||!pointerStart)return;
      const moved=Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y);pointerStart=null;
      if(hadDrag||moved>9)return;const index=roomAt(e);if(index>=0)selectJourney(index);
    });
    canvas.addEventListener("wheel",e=>{
      if(!exploring)return;e.preventDefault();targetExploreZoom=T.MathUtils.clamp(targetExploreZoom-e.deltaY*.001,.8,1.5);cameraChange();
    },{passive:false});
    if(exploreBtn)exploreBtn.addEventListener("click",()=>setExplore(!exploring));
    if(toolsBar)toolsBar.addEventListener("click",e=>{
      const action=e.target.closest("[data-clinic-camera]")?.dataset.clinicCamera;if(!action)return;
      if(action==="reset")resetCamera();
      else if(action==="left"){targetYaw=T.MathUtils.clamp(targetYaw+.22,-.72,.72);cameraChange();}
      else if(action==="right"){targetYaw=T.MathUtils.clamp(targetYaw-.22,-.72,.72);cameraChange();}
      else {targetExploreZoom=T.MathUtils.clamp(targetExploreZoom+(action==="in"?.15:-.15),.8,1.5);cameraChange();}
    });
    hotspots.forEach((button,i)=>{
      button.addEventListener("click",()=>selectJourney(i));
      button.addEventListener("pointerenter",()=>{roomHover=i;syncObjectHint();updateRings();render();});
      button.addEventListener("focus",()=>{roomHover=i;syncObjectHint();updateRings();render();});
    });
    let scrollFrame=0;
    window.addEventListener("scroll",()=>{
      if(scrollFrame||!visible||reduced.matches)return;
      scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;const r=stage.getBoundingClientRect();scrollLean=Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight));wake(400);});
    },{passive:true});
    const motionChange=()=>{if(reduced.matches)stop();else wake(1000);};
    if(reduced.addEventListener)reduced.addEventListener("change",motionChange);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else if(visible){render();wake(500);}});
    if("MutationObserver" in window){

      new MutationObserver(applyTheme).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
      new MutationObserver(()=>{if(!home.classList.contains("active-view"))setVisible(false);}).observe(home,{attributes:true,attributeFilter:["class"]});
    }
    renderer.domElement.addEventListener("webglcontextlost",e=>{e.preventDefault();stop();setExplore(false);stage.classList.remove("is-ready");});
    snapJourney();applyTheme();resize();boardUpdate();
    stage.classList.add("is-ready");
  }

  function init(){
    initCarousel();
    initJourney();
    if(!stage||!home)return;
    if("IntersectionObserver" in window){
      const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting&&home.classList.contains("active-view")){observer.disconnect();loadScene().catch(()=>stage.classList.remove("is-ready"));}},{rootMargin:"100px"});
      observer.observe(stage);
    }else loadScene().catch(()=>stage.classList.remove("is-ready"));
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
