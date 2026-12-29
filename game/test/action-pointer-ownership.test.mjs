import test from 'node:test';
import assert from 'node:assert/strict';
const path=process.env.INPUT_BASELINE==='1'?'./input-v035-baseline.mjs':'../src/input.js';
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
test('delayed cancel/lost capture from old action cannot cancel fresh action after blur or hidden',()=>{for(const boundary of ['blur','hidden'])for(const event of ['pointercancel','lostpointercapture','pointerup']){const q=setup(),{input,heavy,fire,start,end,dispatch,win,doc}=q;start(heavy,11);start(fire,21);assert(input.heavyHeld&&input.firing);if(boundary==='blur')dispatch(win,'blur');else{doc.hidden=true;dispatch(doc,'visibilitychange');doc.hidden=false;dispatch(doc,'visibilitychange');}assert(!input.heavyHeld&&!input.firing);start(heavy,12);start(fire,22);end(heavy,11,event);end(fire,21,event);assert(input.heavyHeld,'old release cancelled new heavy input');assert(input.firing);assert(heavy.classes.has('active'));assert(fire.classes.has('active'));end(heavy,12,event);end(fire,22,event);assert(!input.heavyHeld);assert(!heavy.classes.has('active'));assert(!fire.classes.has('active'));input.postUpdate();assert(!input.firing);}});
test('two simultaneous pointers on same action preserve state until last real release, even with duplicate stale loss',()=>{const q=setup(),{input,heavy,fire,start,end}=q;start(heavy,1);start(heavy,2);start(fire,3);start(fire,4);input.postUpdate();end(heavy,1);end(fire,3);end(heavy,1,'lostpointercapture');assert(input.heavyHeld&&input.firing);assert(heavy.classes.has('active')&&fire.classes.has('active'));end(heavy,2,'pointercancel');end(fire,4,'lostpointercapture');assert(!input.heavyHeld&&!input.firing);assert(!heavy.classes.has('active')&&!fire.classes.has('active'));});
test('keyboard heavy hold is independent of touch; gamepad remains separate and native polling retained',()=>{const q=setup(),{input,heavy,start,end,dispatch,win}=q;dispatch(win,'keydown',{code:'KeyF',repeat:false});start(heavy,1);end(heavy,1);assert(input.heavyHeld);start(heavy,2);dispatch(win,'keyup',{code:'KeyF'});assert(input.heavyHeld);end(heavy,2);assert(!input.heavyHeld);const gp={connected:true,id:'test',axes:[0,0,0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===4}))};globalThis.navigator.getGamepads=()=>[gp];input.poll(.016);assert(!input.heavyHeld&&input.padHeavy);start(heavy,3);end(heavy,3);assert(input.padHeavy);});
test('generic clearHeld drops action ownership/capture but preserves pending quick-tap edges; revoked capture safe',()=>{const q=setup(),{input,fire,heavy,dash,start,end}=q;start(fire,1);start(heavy,2);start(dash,3);heavy.releasePointerCapture=()=>{throw Error('already revoked')};input.clearHeld();assert(!fire.capture.has(1));assert(!dash.capture.has(3));assert(!input.heavyHeld&&!heavy.classes.has('active'));assert(input.pressed.has('fire')&&input.pressed.has('dash'));input.postUpdate();assert(!input.firing);start(heavy,4);end(heavy,2,'lostpointercapture');assert(input.heavyHeld);end(heavy,4);assert(!input.heavyHeld);});
