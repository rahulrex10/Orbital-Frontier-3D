import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const rule=s=>{const re=new RegExp('(?:^|\\n)\\s*'+s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&')+'\\s*\\{([^}]+)\\}','g');const all=[...css.matchAll(re)];assert(all.length,'missing selector: '+s);return Object.fromEntries(all.at(-1)[1].split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf(':');return[x.slice(0,i).trim(),x.slice(i+1).trim()]}));};
const px=s=>{assert.match(s,/^\d+px$/);return +s.slice(0,-2);};
const number=s=>+s.match(/\+\s*(\d+)px/)[1];
// Source/layout arithmetic, not a browser render: exact common panel/pause
// declarations fix horizontal separation even if long dialogue increases height.
test('shared trial panel and pause reserve a real safe-area gutter independent of content height',()=>{
 const p=rule('body.inDockTrial #dockTrialHUD'),b=rule('body.inDockTrial #hud #btnPauseTouch');
 assert.equal(p.left,'var(--sa-left)');assert.equal(p.top,'var(--sa-top)');assert.equal(p.width,'auto');assert.equal(p.transform,'none');assert.equal(p['margin-inline'],'auto');assert.match(p.right,/^calc\(var\(--sa-right\) \+ \d+px\)$/);
 assert.equal(b.right,'var(--sa-right)');assert.equal(b.top,'var(--sa-top)');assert.equal(b['pointer-events'],'auto');
 const w=px(b.width),h=px(b.height),reserve=number(p.right),cap=px(p['max-width']);assert(w>=44&&h>=44);assert(reserve-w>=12);assert(css.lastIndexOf('body.inDockTrial #dockTrialHUD')>css.lastIndexOf('\n.inM05Pursuit #dockTrialHUD'));
 for(const [vw,vh,l,r,t] of [[720,405,16,16,16],[667,375,16,16,16],[844,390,47,47,0],[568,320,16,16,16],[360,800,16,16,16],[320,568,16,16,16],[390,844,16,16,47],[1280,720,16,16,16]]){
  const left=Math.max(l,16),right=Math.max(r,16),top=Math.max(t,16),available=vw-left-right-reserve;
  for(const width of [Math.min(available,cap),Math.min(available,600)]){
   const x=left+(available-width)/2,x2=x+width,px1=vw-right-w;
   assert(width>0&&x>=left&&px1-x2>=12-1e-9&&px1+w<=vw-right&&top+h<=vh,[vw,vh,x,x2,px1]);
  }
 }
});
test('all reported owners share exact optional panel and body-class contract; M08/M09 retain their established special layout',()=>{
 for(const name of ['Optional Crystal Grand Prix grav-car approach','Optional M10 physical rover evacuation','M10 airborne evacuation corridor','Optional M05 archive evidence route','M05 physical market witness pursuit','Optional M14 upper catwalk and lower stairs','Optional mirror beacon approach']){
  const i=src.indexOf(name);assert(i>=0,name);const section=src.slice(Math.max(0,i-350),i+4200);assert.match(section,/panel.id='dockTrialHUD'/,name);assert.match(section,/classList.add\('inDockTrial'\)/,name);
 }
 for(const owner of ['inM08Hoverbike','inM09Quiet']){const p=rule('body.'+owner+' #dockTrialHUD'),b=rule('body.'+owner+' #hud #btnPauseTouch');assert.equal(number(p.right),56);assert.equal(px(b.width),44);assert.equal(px(b.height),44);}
 const p=rule('body.inDockTrial.inM05Pursuit #dockTrialHUD');assert.equal(p['max-width'],'600px');
});
test('native ground/flight and cinematic ownership are not changed by optional layout selectors',()=>{
 assert.match(html,/id="hud" class="hidden"/);assert.match(html,/button id="btnPauseTouch" data-btn="pauseBtn"/);
 assert.match(src,/\$\('btnPauseTouch'\)\.addEventListener\('pointerdown', \(e\) => \{ e.preventDefault\(\); audio.init\(\); openPause\(\); \}\)/);
 assert.match(src,/show\(\$\('btnPauseTouch'\), touchOn\);/);assert.match(src,/const touchOn = input.isTouch && inGame;/);
 assert.match(css,/\.inDockTrial #hud > :not\(#btnPauseTouch\)\{display:none!important\}/);
 const native=rule('#btnPauseTouch');assert.equal(native.width,'44px');assert.equal(native.height,'44px');assert.equal(native['pointer-events'],'auto');
 assert.match(css,/\.inFlight #hud > :not\(#btnPauseTouch\)/);assert.match(css,/#pauseMenu, #deadScreen, #resultScreen/);assert.match(css,/#btnSkipCut/);

});

test('Compact Dock Three reserves room for both roll controls beside the alignment panel',()=>{
 const panel=rule('body.inDockThree #dockTrialHUD');
 const buttons=rule('.inDockThree #touchBtns');
 const columns=buttons['grid-template-columns'].match(/^repeat\(2,clamp\((\d+)px,([\d.]+)vw,(\d+)px\)\)$/);
 assert.ok(columns);
 for(const width of [432,480,540,568]){
  const w=Math.max(+columns[1],Math.min(+columns[3],+columns[2]*width/100));
  assert.ok(number(panel.right)>=2*w+px(buttons.gap)+12);
 }
});
