import test from 'node:test';
import assert from 'node:assert/strict';
const path=process.env.INPUT_BASELINE==='1'?'../../baseline/input.js':'../src/input.js';
const {Input}=await import(path);
function setup(){
 const listeners=new Map();
 const node=(dataset={})=>{
  const classes=new Set(),capture=new Set(),n={dataset,style:{},offsetWidth:100,offsetParent:{},capture,classes,
   addEventListener(k,fn){const m=listeners.get(n)??new Map();listeners.set(n,m);const list=m.get(k)??[];list.push(fn);m.set(k,list)},
   setPointerCapture(id){capture.add(id)},hasPointerCapture(id){return capture.has(id)},
   releasePointerCapture(id){capture.delete(id);dispatch(n,'lostpointercapture',{pointerId:id})},
   removeAttribute(k){if(k==='style')n.style={};},getBoundingClientRect(){return{bottom:12}},removeEventListener(){},
   classList:{add(...xs){xs.forEach(x=>classes.add(x))},remove(...xs){xs.forEach(x=>classes.delete(x))},toggle(x,b){const on=b===undefined?!classes.has(x):!!b;on?classes.add(x):classes.delete(x);return on;}}};
  return n;
 };
 function dispatch(n,type,p={}){const e={pointerType:'touch',pointerId:0,clientX:100,clientY:100,timeStamp:100,preventDefault(){},...p};for(const fn of listeners.get(n)?.get(type)??[])fn(e);return e;}
 const win=node(),doc=node(),canvas=node(),base=node(),knob=node(),field=node(),fire=node({btn:'fire'}),aim=node({btn:'aim'}),heavy=node({btn:'heavy'}),dash=node({btn:'dash'});
 win.ontouchstart=true;doc.body={dataset:{}};doc.hidden=false;
 doc.getElementById=id=>({stickBase:base,stickKnob:knob,moveZone:field,bottomLeft:node(),padHints:node()})[id];
 doc.querySelectorAll=()=>[fire,aim,heavy,dash];
 Object.defineProperties(globalThis,{window:{value:win,writable:true,configurable:true},document:{value:doc,writable:true,configurable:true},navigator:{value:{getGamepads:()=>[]},writable:true,configurable:true},innerHeight:{value:740,writable:true,configurable:true}});
 const input=new Input(canvas);
 const start=(n,id,x=100,y=100)=>dispatch(n,'pointerdown',{pointerId:id,clientX:x,clientY:y});
 const move=(n,id,x=145,y=110)=>dispatch(n,'pointermove',{pointerId:id,clientX:x,clientY:y,timeStamp:116});
 const end=(n,id,type='pointerup')=>dispatch(n,type,{pointerId:id});
 return{input,win,doc,canvas,base,field,fire,aim,heavy,dash,start,move,end,dispatch};
}
test('focus loss must discard stale canvas-look gesture even if the browser never sends cancel',()=>{
 const x=setup(),{input,canvas,start,move,dispatch,win}=x;
 start(canvas,11);move(canvas,11);assert.ok(input.lookDX>0);
 dispatch(win,'blur');
 // The old pointer is no longer valid for gameplay. No pointercancel or pointerup was delivered.
 move(canvas,11,180,130);const stale=input.lookDX;
 input.postUpdate();start(canvas,12);move(canvas,12);
 assert.ok(Math.abs(stale)<1e-12,'stale lost-focus pointer changed camera look: '+stale);
 assert.ok(input.lookDX>0,'fresh look gesture is blocked by departed pointer');
 assert.equal(canvas.capture.has(11),false,'old capture must be relinquished');
});
test('screen-transition clearHeld must release abandoned look capture and allow fresh touch',()=>{
 const {input,canvas,start,move}=setup();start(canvas,21);move(canvas,21);input.clearHeld();
 start(canvas,22);move(canvas,22);assert.ok(input.lookDX>0,'new touch ignored after screen transition');
 assert.equal(canvas.capture.has(21),false);
});
test('window blur clears pending action edges and stick/aim/heavy/fire held inputs',()=>{
 const {input,win,field,fire,aim,heavy,dash,start,move,dispatch}=setup();
 start(field,1,100,100);move(field,1,100,1);start(fire,2);start(aim,3);start(heavy,4);start(dash,5);input.poll(.016);
 assert.ok(input.firing&&input.aim&&input.heavyHeld&&input.pressed.has('dash')&&input.moveY>0);
 dispatch(win,'blur');
 assert.equal(input.pressed.size,0,'blur leaves stale action edges');assert.equal(input.firing,false);assert.equal(input.aim,false);assert.equal(input.heavyHeld,false);assert.equal(input.moveY,0);
});
test('hidden document without window blur clears both pending action edges and active look',()=>{
 const {input,doc,canvas,fire,start,move,dispatch}=setup();start(canvas,1);move(canvas,1);start(fire,2);
 doc.hidden=true;dispatch(doc,'visibilitychange');
 assert.equal(input.pressed.size,0,'hidden event left pending action');assert.equal(input.firing,false);assert.equal(input.lookDX,0);
 doc.hidden=false;dispatch(doc,'visibilitychange');start(canvas,3);move(canvas,3);assert.ok(input.lookDX>0);
});
test('ordinary pointer end/cancel/lostcapture still releases only matching look pointer',()=>{
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  const {input,canvas,start,move,end}=setup();start(canvas,7);move(canvas,7);assert.ok(input.lookDX>0);
  input.postUpdate();end(canvas,9,type);move(canvas,7,165);assert.ok(input.lookDX>0,'unrelated pointer ended active drag');
  input.postUpdate();end(canvas,7,type);move(canvas,7,175);assert.equal(input.lookDX,0);
  start(canvas,8);move(canvas,8);assert.ok(input.lookDX>0);
 }
});
test('normal tap and stick cruise are unchanged; generic clearHeld still preserves pending one-frame edge contract',()=>{
 const {input,field,fire,start,move,end}=setup();start(fire,2);end(fire,2);assert.ok(input.firing,'quick tap edge must be visible until postUpdate');
 input.clearHeld();assert.ok(input.pressed.has('fire'),'generic transition retains pre-existing edge contract');input.postUpdate();assert.equal(input.firing,false);
 start(field,1,100,100);move(field,1,100,1);end(field,1);input.poll(.016);assert.equal(input.cruise,true);assert.equal(input.moveY,1);
 start(field,3);input.poll(.016);assert.equal(input.cruise,false);assert.equal(input.moveY,0);end(field,3,'pointercancel');
});
test('revoked pointer capture cannot prevent camera reset or fresh gesture',()=>{
 const {input,win,canvas,start,move,dispatch}=setup();
 start(canvas,1);move(canvas,1);
 canvas.releasePointerCapture=()=>{throw new Error('browser revoked capture')};
 assert.doesNotThrow(()=>dispatch(win,'blur'));input.postUpdate();
 move(canvas,1,175);assert.equal(input.lookDX,0);
 start(canvas,2);move(canvas,2);assert.ok(input.lookDX>0);
});
test('visible visibilitychange notification does not unexpectedly drop an active gesture',()=>{
 const {input,doc,canvas,start,move,dispatch}=setup();start(canvas,1);move(canvas,1);
 input.postUpdate();doc.hidden=false;dispatch(doc,'visibilitychange');move(canvas,1,165);
 assert.ok(input.lookDX>0);
});
test('ground look swipe integrates true displacement across event segmentation and independent joystick/action pointers',()=>{
 const run=parts=>{const f=setup(),{input,canvas,field,fire,start,move,end}=f;input.groundOrbit=true;start(canvas,9);start(field,2,30,700);move(field,2,50,675);start(fire,3);let dx=0,dy=0;for(let i=1;i<=parts;i++){move(canvas,9,100+120*i/parts,100+40*i/parts);dx+=input.lookDX;dy+=input.lookDY;input.postUpdate();}assert(input.stickActive);assert(input.firing);end(canvas,9,'pointercancel');move(canvas,9,300);assert.equal(input.lookDX,0);return [dx,dy];};
 const a=run(1);for(const n of [2,4,8,16]){const b=run(n);assert(Math.abs(a[0]-b[0])<1e-9);assert(Math.abs(a[1]-b[1])<1e-9);}
});

test('Dock Three releases negative roll on last finger and never latches cruise',()=>{
 const {input,doc,aim,field,start,move,end}=setup();
 doc.body.dataset.dockStep='approach';
 start(aim,41);start(aim,42);assert.equal(input.aim,true);
 end(aim,41);assert.equal(input.aim,true);
 end(aim,42,'pointercancel');assert.equal(input.aim,false);
 start(aim,43);end(aim,43,'lostpointercapture');assert.equal(input.aim,false);
 start(field,44);move(field,44,100,-50);end(field,44);assert.equal(input.cruise,false);
 delete doc.body.dataset.dockStep;
 start(aim,45);end(aim,45);assert.equal(input.aim,true);
 start(aim,46);end(aim,46);assert.equal(input.aim,false);
});

test('block captures a fast keyboard tap and gamepad skills use discrete presses',()=>{
 const {input,win,dispatch}=setup();
 dispatch(win,'keydown',{code:'KeyB'});
 dispatch(win,'keyup',{code:'KeyB'});
 assert.ok(input.pressed.has('block'));
 assert.equal(input.keys.has('KeyB'),false);
 input.postUpdate();
 const buttons=Array.from({length:16},()=>({pressed:false}));
 navigator.getGamepads=()=>[{connected:true,id:'Xbox',axes:[0,0,0,0],buttons}];
 buttons[2].pressed=true;buttons[12].pressed=true;
 input.poll(.016);
 assert.equal(input.padBlock,true);
 assert.deepEqual([...input.pressed],['block','cycleSkill']);
 input.postUpdate();input.poll(.016);
 assert.equal(input.pressed.size,0);assert.equal(input.padBlock,true);
 buttons[2].pressed=buttons[12].pressed=false;buttons[13].pressed=true;
 input.poll(.016);
 assert.equal(input.padBlock,false);assert.deepEqual([...input.pressed],['castSkill']);
 input.postUpdate();input.poll(.016);assert.equal(input.pressed.size,0);
});

test('leaving combat drops held Block and pending refit edges until a fresh press',()=>{
 const {input,win,dispatch}=setup();
 for(const code of ['KeyB','KeyG','KeyV'])dispatch(win,'keydown',{code});
 assert.ok(input.keys.has('KeyB'));
 input.clearHeld();
 assert.equal(input.keys.has('KeyB'),false);
 for(const k of ['block','cycleSkill','castSkill'])assert.equal(input.pressed.has(k),false);
 dispatch(win,'keyup',{code:'KeyB'});dispatch(win,'keydown',{code:'KeyB'});
 assert.ok(input.keys.has('KeyB')&&input.pressed.has('block'));
});
test('holding gamepad Block through a menu cannot start charging on resume',()=>{
 const {input}=setup();
 const button={pressed:true};
 input.gamepad=()=>({axes:[0,0,0,0],buttons:[{},{},button]});
 input.padDevice=()=>{};
 input.poll(1/60);assert.ok(input.padBlock);
 input.clearHeld();input.postUpdate();input.poll(1/60);
 assert.equal(input.padBlock,false);
 button.pressed=false;input.poll(1/60);
 button.pressed=true;input.poll(1/60);assert.ok(input.padBlock&&input.pressed.has('block'));
});
