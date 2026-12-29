import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {updateTouchLockLabel,clearTouchLockLabel} from '../src/touchLockLabel.js';
function button(){const attrs=new Map(),span={textContent:'LOCK'};return {dataset:{},attrs,span,querySelector:()=>span,getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};}
const check=(b,state,text,pressed,label='Target lock')=>{assert.equal(b.dataset.lockState,state);assert.equal(b.span.textContent,text);assert.equal(b.getAttribute('aria-label'),label);assert.equal(b.getAttribute('aria-pressed'),pressed);}
test('ground button reflects existing state and accessible toggle, stable name, occluded label, release/death reset',()=>{const b=button();updateTouchLockLabel(b,'ground');check(b,'unlocked','LOCK','false');updateTouchLockLabel(b,'ground',true,false);check(b,'locked','LOCKED','true');updateTouchLockLabel(b,'ground',true,true);check(b,'blocked','BLOCKED','true');assert.match(b.getAttribute('aria-description'),/obscured/);updateTouchLockLabel(b,'ground',false,true);check(b,'unlocked','LOCK','false');assert.equal(b.getAttribute('aria-description'),null);});
test('flight action never claims locked state, exiting resets native ground label',()=>{const b=button();updateTouchLockLabel(b,'ground',true,true);updateTouchLockLabel(b,'flight',true,true);check(b,'flight','MSL TAP',null,'Missile tap');assert.equal(b.getAttribute('aria-description'),null);updateTouchLockLabel(b,'ground',false,false);check(b,'unlocked','LOCK','false');});
test('optional trial clears only native presentation and preserves its own labels',()=>{const b=button();updateTouchLockLabel(b,'ground',true,true);b.span.textContent='MARK A';b.setAttribute('aria-label','MARK A');clearTouchLockLabel(b);assert.equal(b.dataset.lockState,undefined);assert.equal(b.getAttribute('aria-pressed'),null);assert.equal(b.getAttribute('aria-description'),null);assert.equal(b.span.textContent,'MARK A');assert.equal(b.getAttribute('aria-label'),'MARK A');assert.doesNotThrow(()=>clearTouchLockLabel(null));});
test('native source hooks reflect existing ground target only, flight launch/exit and optional presentation',()=>{const s=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');assert.match(s,/function updateLock\(dt\)\s*\{\s*updateTouchLockLabel\([^;]+!!lockedTarget&&!lockedTarget.dead,hiddenFor>0\)/);assert.match(s,/classList.remove\('inFlight'\);\s*updateTouchLockLabel\([^;]+'ground',false,false\)/);assert.match(s,/classList.add\('inFlight'\);\s*updateTouchLockLabel\([^;]+'flight'\)/);assert.match(s,/inDockTrial'\)\)clearTouchLockLabel/);});
test('native lock touch target retains 44 CSS px even in smallest landscape scale and no rectangular overlap with neighboring native buttons',()=>{
 const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 const rule=selector=>[...css.matchAll(new RegExp('\\.tbtn\\.'+selector+' \\{([^}]+)\\}','g'))].map(m=>Object.fromEntries([...m[1].matchAll(/(right|bottom|width|height):(\-?\d+)(?:px)?(?=;|$)/g)].map(n=>[n[1],Number(n[2])])));
 const r=(k,i,base)=>({...base,...rule(k)[i]});
 for(const [i,width,scale,defaultSize] of [[0,244,.76,60],[1,172,1,50]]){
  const lock=r('lock',i,{width:defaultSize,height:defaultSize});
  assert.ok(lock.width*scale>=44&&lock.height*scale>=44);
  for(const k of ['fire','aim','jump','dash','melee','heavy','swap']){
   const a=r(k,i,{width:defaultSize,height:defaultSize});if(a.right===undefined||a.bottom===undefined)continue;
   const overlapX=Math.min(width-lock.right,width-a.right)-Math.max(width-lock.right-lock.width,width-a.right-a.width);
   const overlapY=Math.min(lock.bottom+lock.height,a.bottom+a.height)-Math.max(lock.bottom,a.bottom);
   assert.ok(overlapX<=0||overlapY<=0,`lock overlaps ${k} in ${i?'portrait':'landscape'}`);
  }
 }
 assert.match(css,/\.tbtn\.lock \{[^}]+border-radius:13px/);
});
test('native contextual worker assist, pulse sync and earlier dry inspection coexist and retire to stock lock',()=>{const b=button();updateTouchLockLabel(b,'ground',true,true);for(const [mode,text,label] of [['worker','ASSIST','Assist worker or confirm relay access'],['pulse','SYNC','Synchronize listening position'],['survey','INSPECT','Inspect dry conduit or confirm approach']]){updateTouchLockLabel(b,mode,true,true);check(b,mode,text,null,label);assert.equal(b.getAttribute('aria-description'),null);}updateTouchLockLabel(b,'ground');check(b,'unlocked','LOCK','false');});
