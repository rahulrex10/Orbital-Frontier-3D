import {touchOrbitDelta} from './groundOrbit.js';
import {shapeStickInput} from './controlContext.js';
// Unified input: keyboard + pointer-lock mouse + gamepad + touch.
const fin = (v, fb = 0) => (typeof v === 'number' && Number.isFinite(v)) ? v : fb;
// Game polls each frame: input.poll(dt) -> reads axes/flags -> input.postUpdate() clears edges.
export function stick(x,y,power=1){
  x=fin(x);y=fin(y);
  const d=Math.hypot(x,y);
  if(d<=.12)return [0,0];
  const r=(Math.min(1,d)-.12)/.88;
  return [x,y].map(v=>Math.sign(v)*Math.pow(Math.abs(v/d)*r,power));
}
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.lookDX = 0; this.lookDY = 0;
    this.fireHeld = false; this.aimHeld = false; this.heavyHeld = false;
    this._heavyKeyHeld = false; this._heavyTouchIds = new Set();
    this.moveX = 0; this.moveY = 0; // strafe right+, forward+
    this.ctrlCtx = 'combat';
    this.sensitivity = 1; this.invertY = false;
    this.locked = false;
    this.isTouch = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
    this.padPrev = [];
    this.padFire = false; this.padAim = false; this.padHeavy = false;
    this._stick = { x: 0, y: 0, id: null };
    this._touchBtns = {};
    this.flick=0;
    this.setDevice(this.isTouch?'touch':'keyboard');
    this._bindKeys(); this._bindMouse(); this._bindTouch();
  }
  _bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab') e.preventDefault();
      if (!e.repeat) {
        this.setDevice('keyboard');this.cruise=false;
        this.keys.add(e.code);
        if(e.code==='KeyR')this.pressed.add('swap');
        if(e.code==='KeyB')this.pressed.add('block');
        if(e.code==='KeyV')this.pressed.add('castSkill');
        if(e.code==='KeyG')this.pressed.add('cycleSkill');
        if(/^Digit[123]$/.test(e.code))this.pressed.add(e.code);
        if (e.code === 'Space') { this.pressed.add('jump'); e.preventDefault(); }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.pressed.add('dash');
        if (e.code === 'KeyE') this.pressed.add('melee');
        if (e.code === 'KeyF') { this._heavyKeyHeld = true; this.heavyHeld = true; }
        if (e.code === 'KeyQ' || e.code === 'Tab') this.pressed.add('lock');
        if (e.code === 'Escape' || e.code === 'KeyP') this.pressed.add('pause');
        if (e.code === 'KeyM') this.pressed.add('mute');
        if (e.code === 'Enter' || e.code === 'KeyF2') this.pressed.add('confirm');
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyF') { this._heavyKeyHeld = false; this.heavyHeld = this._heavyTouchIds.size > 0; }
    });
    // A suspended tab may never deliver pointerup/pointercancel. Drop pending
    // edges as well as held controls only at a real focus-loss boundary.
    const cancelFocusInput = () => {
      this.clearHeld();
      this.keys.clear(); this.pressed.clear();
      this.moveX = this.moveY = 0;
      this.padBlock = this.padFire = this.padAim = this.padHeavy = this.padSprint = this.stickFlick = false;
    };
    window.addEventListener('blur', cancelFocusInput);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelFocusInput();
    });
  }
  _bindMouse() {
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (!this.locked) { this.fireHeld = false; this.aimHeld = false; }
    });
    window.addEventListener('mousemove', (e) => {
      const mx = fin(e.movementX), my = fin(e.movementY); // some touch browsers report undefined
      if (this.locked) {
        this.lookDX += mx * 0.0022 * this.sensitivity;
        this.lookDY += my * 0.0022 * this.sensitivity * (this.invertY ? -1 : 1);
      } else if (this._dragLook) {
        this.lookDX += mx * 0.0035 * this.sensitivity;
        this.lookDY += my * 0.0035 * this.sensitivity * (this.invertY ? -1 : 1);
      }
    });
    this.canvas.addEventListener('mousedown', (e) => {
      if(!this.isTouch)this.setDevice('keyboard');
      if (e.button === 0) { this.pressed.add('fire');this.fireHeld = true; if (!this.locked && !this.isTouch) this._dragLook = true; }
      if (e.button === 2) { this.aimHeld = true; this._dragLook = true; }
      if (e.button === 1) { this.pressed.add('lock'); e.preventDefault(); }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) { this.fireHeld = false; this._dragLook = false; }
      if (e.button === 2) { this.aimHeld = false; this._dragLook = false; }
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  setDevice(kind){
    if(this.device===kind)return;
    this.device=kind;
    document.body.dataset.device=kind;
    const ps=kind==='ps';
    const labels=ps?['R2','L2','R1','L1','×','○','△','R3']:['RT','LT','RB','LB','A','B','Y','R3'];
    const actions=['Fire','Aim','Cut','Pulse','Jet','Dash','Swap','Lock'];
    document.getElementById('padHints').textContent=actions.map((a,i)=>labels[i]+' '+a).join('   ·   ');
  }
  _bindTouch(){
    const base=document.getElementById('stickBase'),knob=document.getElementById('stickKnob');
    const field=document.getElementById('moveZone');
    const st=this._stick;
    const resetStick=()=>{
      st.id=null;st.x=st.y=0;
      base.removeAttribute('style');knob.removeAttribute('style');
      base.classList.remove('boost');
    };
    this.resetStick=resetStick;
    field.addEventListener('pointerdown',e=>{
      if(st.id!==null)return;
      this.setDevice('touch');
      field.setPointerCapture(e.pointerId);
      st.id=e.pointerId;
      const radius=base.offsetWidth*.5;
      const status=document.getElementById('bottomLeft').getBoundingClientRect();
      st.cx=e.clientX;
      st.cy=e.clientY;
      // Clamp only the drawing. A thumb landing near the status strip
      // must still start at zero input instead of tripping sprint.
      base.style.left=Math.max(radius,st.cx)+'px';
      base.style.top=Math.min(innerHeight-radius,Math.max(st.cy,status.bottom+radius+6))+'px';
      base.style.transform='translate(-50%,-50%)';
      e.preventDefault();
    });
    field.addEventListener('pointermove',e=>{
      if(st.id!==e.pointerId)return;
      const r=base.offsetWidth*.415;
      let x=(e.clientX-st.cx)/r,y=(e.clientY-st.cy)/r;
      const d=Math.max(1,Math.hypot(x,y));
      this.sprint=!document.body.dataset.dockStep&&y<-(this.sprint?.96:1.23)&&Math.abs(x)<-y;
      base.classList.toggle('boost',this.sprint);
      const [sx,sy]=shapeStickInput(this.ctrlCtx,x/d,y/d);
      st.x=sx;st.y=sy;
      knob.style.transform='translate(calc(-50% + '+(st.x*r)+'px),calc(-50% + '+(st.y*r)+'px))';
    });
    const end=e=>{
      if(e.pointerId!==st.id)return;
      // Release beyond the chevron to latch. Touch the stick again to stop.
      this.cruise=this.sprint&&!document.body.dataset.dockStep;
      this.sprint=false;
      resetStick();
      base.classList.toggle('boost',this.cruise);
    };
    field.addEventListener('pointerdown',()=>{this.cruise=false;base.classList.remove('boost');});
    field.addEventListener('pointerup',end);
    for(const evt of ['pointercancel','lostpointercapture'])field.addEventListener(evt,e=>{
      if(st.id===e.pointerId){this.sprint=this.cruise=false;resetStick();}
    });
    const fireIds=new Set();
    this.fireIds=fireIds;
    const actionPointers=new Map();
    this.resetTouchActions=()=>{
      // Invalidate ownership before releasing: lostpointercapture may dispatch synchronously.
      const captures=[];
      for(const [el,ids] of actionPointers){for(const id of ids)captures.push([el,id]);ids.clear();el.classList.remove('active');}
      fireIds.clear();this._heavyTouchIds.clear();
      for(const [el,id] of captures)try{if(el.hasPointerCapture?.(id))el.releasePointerCapture(id);}catch(_){/* already revoked */}
    };
    for(const el of document.querySelectorAll('#touchUI [data-btn]')){
      const name=el.dataset.btn,ids=new Set();actionPointers.set(el,ids);
      el.addEventListener('pointerdown',e=>{
        if(ids.has(e.pointerId))return;
        this.setDevice('touch');e.preventDefault();
        el.setPointerCapture(e.pointerId);ids.add(e.pointerId);el.classList.add('active');
        if(name==='fire'){fireIds.add(e.pointerId);this.pressed.add('fire');}
        else if(name==='aim'){
          // Both roll directions are momentary. Ordinary combat keeps toggle aim.
          this._touchBtns.aim=!!document.body.dataset.dockStep||!this._touchBtns.aim;
          el.classList.toggle('toggled',this._touchBtns.aim);
        }else if(name==='heavy'){this._heavyTouchIds.add(e.pointerId);this.heavyHeld=true;}
        else {
          this.pressed.add(name);
        }
      });
      const up=e=>{
        if(!ids.delete(e.pointerId))return; // stale release must not clear a newer pointer
        el.classList.toggle('active',ids.size>0);
        if(name==='aim'&&!!document.body.dataset.dockStep&&!ids.size){
          this._touchBtns.aim=false;
          el.classList.remove('toggled');
        }
        if(name==='fire')fireIds.delete(e.pointerId);
        if(name==='heavy'){this._heavyTouchIds.delete(e.pointerId);this.heavyHeld=this._heavyKeyHeld||this._heavyTouchIds.size>0;}
      };
      for(const evt of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(evt,up);
    }
    let drag=null;
    this.resetTouchLook=()=>{
      const id=drag?.id;
      drag=null; // clear before release: lostpointercapture can arrive immediately
      if(id!=null)try{
        if(this.canvas.hasPointerCapture?.(id))this.canvas.releasePointerCapture(id);
      }catch(_){/* pointer already ended or browser revoked its capture */}
    };
    this.canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='touch'||drag||field.offsetParent===null)return;
      this.setDevice('touch');
      this.canvas.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,start:e.clientX,flicked:false};
    });
    this.canvas.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=fin(e.clientX-drag.x),dy=fin(e.clientY-drag.y);
      const dtMs=Math.max(8,e.timeStamp-drag.time);
      const speed=Math.hypot(dx,dy)/dtMs;
      // For ground look, integrate displacement, independent of event batching.
      // Preserve the original swipe acceleration for flight and unrelated modes.
      if(this.groundOrbit){
        const [rx,ry]=touchOrbitDelta(dx,dy,this.sensitivity,this.invertY);
        this.lookDX+=rx;this.lookDY+=ry;
      }else{
        const gain=(.0032+.0036*Math.min(1,speed/2.2))*this.sensitivity;
        const smooth=.65;
        drag.vx=(drag.vx||0)*(1-smooth)+dx*gain*smooth;
        drag.vy=(drag.vy||0)*(1-smooth)+dy*gain*smooth;
        this.lookDX+=Math.max(-.22,Math.min(.22,drag.vx));
        this.lookDY+=Math.max(-.18,Math.min(.18,drag.vy))*(this.invertY?-1:1);
      }
      if(!drag.flicked&&Math.abs(e.clientX-drag.start)>46&&Math.abs(dx)>Math.abs(dy)*1.3&&speed>.9){
        this.flick=Math.sign(dx);drag.flicked=true;
      }
      Object.assign(drag,{x:e.clientX,y:e.clientY,time:e.timeStamp});
    });
    for(const evt of ['pointerup','pointercancel','lostpointercapture'])this.canvas.addEventListener(evt,e=>{
      if(drag?.id===e.pointerId)drag=null;
    });
    this.motion=e=>{
      const v=e.rotationRate;
      if(!v||!this.gyro||this.device!=='touch'||(this.gyro===1&&!this.aim)||field.offsetParent===null)return;
      const angle=(screen.orientation?.angle??window.orientation??0)*Math.PI/180;
      const dt=Math.min(.05,(e.interval||16)/1000);
      const rate=n=>Math.abs(n)>.65?n*dt*Math.PI/180*this.sensitivity:0;
      this.lookDX-=rate(v.gamma*Math.cos(angle)+v.beta*Math.sin(angle));
      this.lookDY-=rate(v.beta*Math.cos(angle)-v.gamma*Math.sin(angle))*(this.invertY?-1:1);
    };
  }
  async enableGyro(mode,request=false){
    window.removeEventListener('devicemotion',this.motion);
    this.gyro=0;
    if(!mode)return true;
    const api=window.DeviceMotionEvent;
    if(!api)return false;
    if(api.requestPermission){
      if(!request)return false;
      try{if(await api.requestPermission()!=='granted')return false;}catch{return false;}
    }
    this.gyro=mode;
    window.addEventListener('devicemotion',this.motion);
    return true;
  }
  clearSkillControls(){
    // A held key will send repeat events only. Wait for a fresh keydown.
    this.keys.delete('KeyB');
    for(const edge of ['block','castSkill','cycleSkill'])this.pressed.delete(edge);
    if(this.padBlock)this.waitForBlockUp=true;
    this.padBlock=false;
  }
  clearHeld(){
    this.clearSkillControls();
    this.resetStick();this.resetTouchLook();this._dragLook=false;this.cruise=this.sprint=false;
    this.resetTouchActions();this._heavyKeyHeld=false;
    this.fireHeld=this.heavyHeld=this.aimHeld=false;
    this._touchBtns={};
    document.querySelectorAll('.tbtn').forEach(b=>b.classList.remove('toggled','active'));
    this.lookDX=this.lookDY=this.flick=0;
  }
  get firing(){return this.fireHeld||this.padFire||this.fireIds.size>0||this.pressed.has('fire');}
  requestLock() {
    if (this.isTouch) return;
    try { const p = this.canvas.requestPointerLock && this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* drag-look fallback */ }
  }
  exitLock() { if (document.pointerLockElement) document.exitPointerLock(); }
  get aim() { return this.aimHeld || this.padAim || !!this._touchBtns.aim; }
  get stickActive() { return Math.abs(this._stick.x) > 0.12 || Math.abs(this._stick.y) > 0.12; }
  gamepad(){
    try{
      const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);
      if(!pad&&(this.device==='ps'||this.device==='xbox')){
        this.setDevice(this.isTouch?'touch':'keyboard');
        this.padPrev=[];
      }
      return pad;
    }catch{return null;}
  }
  padDevice(gp){
    const sony=/054c|dualshock|dualsense|playstation|^wireless controller/i.test(gp.id);
    this.setDevice(sony?'ps':'xbox');
  }
  menu(cinematic){
    const gp=this.gamepad();
    if(!gp)return;
    const down=gp.buttons.map(b=>b.pressed);
    const tap=i=>down[i]&&!this.padPrev[i];
    const x=Math.abs(gp.axes[0])>.65?Math.sign(gp.axes[0]):0;
    const y=Math.abs(gp.axes[1])>.65?Math.sign(gp.axes[1]):0;
    const dx=tap(14)?-1:tap(15)?1:this.menuX?0:x;
    const dy=tap(12)?-1:tap(13)?1:this.menuY?0:y;
    this.menuX=x;this.menuY=y;
    const confirm=tap(0),back=tap(1),start=tap(9);
    this.padPrev=down;
    if(!confirm&&!back&&!start&&!dx&&!dy)return;
    this.padDevice(gp);
    if(cinematic){
      if(start||back)document.getElementById('btnSkipCut').click();
      else if(confirm)this.pressed.add('confirm');
      return;
    }
    const list=Array.from(document.querySelectorAll('button:not(:disabled),input[type=range]'))
      .filter(b=>b.offsetParent!==null&&!b.closest('#hud,#touchUI,#cutscene'));
    if(!list.length)return;
    if(back||start){
      const el=list.find(b=>/Back$|^btn(Resume|DeadQuit|ResTitle)$/.test(b.id));
      el?.click();return;
    }
    const index=list.indexOf(document.activeElement);
    const active=list[Math.max(0,index)];
    if(dx&&active.type==='range'){
      active.value=Number(active.value)+dx*5;
      active.dispatchEvent(new Event('input'));
    }else if(confirm)active.click();
    else list[(index<0?0:(index+(dy||dx)+list.length)%list.length)].focus();
  }
  poll(dt) {
    let x = 0, y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1;
    // (Q = lock-on, E = melee; camera rotation is mouse / right-stick / touch drag)
    // stick
    const sx = fin(this._stick.x), sy = -fin(this._stick.y);
    if (sx * sx + sy * sy > 0.01) { x = sx; y = sy; }
    // gamepad
    const gp=this.gamepad();
    if(gp){
      const [gx,gy]=stick(gp.axes[0],gp.axes[1]);
      const [rx,ry]=stick(gp.axes[2],gp.axes[3],2.1);
      this.padSprint=gy<-.94;
      if(gx||gy){x=gx;y=-gy;}
      const B=i=>!!gp.buttons[i]?.pressed;
      if(gx||gy||rx||ry||gp.buttons.some(b=>b.pressed)){
        this.padDevice(gp);
        this.cruise=false;
      }
      this.lookDX+=rx*dt*4*this.sensitivity;
      this.lookDY+=ry*dt*3*this.sensitivity*(this.invertY?-1:1);
      if(Math.abs(rx)>.72&&!this.stickFlick){this.flick=Math.sign(rx);this.stickFlick=true;}
      if(Math.abs(rx)<.3)this.stickFlick=false;
      for(const [i,name] of [[0,'jump'],[1,'dash'],[2,'block'],[12,'cycleSkill'],[13,'castSkill'],[3,'swap'],[5,'melee'],[9,'pause'],[10,'swap'],[11,'lock'],[14,'prev'],[15,'swap']]){
        if(B(i)&&!this.padPrev[i])this.pressed.add(name);
        this.padPrev[i]=B(i);
      }
      if(!B(2))this.waitForBlockUp=false;
      if(this.waitForBlockUp)this.pressed.delete('block');
      this.padBlock=B(2)&&!this.waitForBlockUp;this.padFire=B(7);this.padAim=B(6);this.padHeavy=B(4);
    }else{
      this.padBlock=this.padSprint=this.padFire=this.padHeavy=this.padAim=this.stickFlick=false;
      this.padPrev=[];
    }
    if(this.cruise&&this._stick.id===null){x=0;y=1;}
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    this.moveX = x; this.moveY = y;
    // keyboard camera arrows alt: Left/Right already strafe; use Z/X? skip.
  }
  postUpdate() {
    this.flick=0;this.pressed.clear();
    this.lookDX = 0; this.lookDY = 0;
  }
}
