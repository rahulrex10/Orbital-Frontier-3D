import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {PREVIEW_FLAGS,resolvePreviewSearch,PROTOTYPES,enabledRuntimeFlag} from '../src/prototypeRegistry.js';import {MISSIONS} from '../src/story.js';
import {canStartDockTrial,recordDockSourcePhase} from '../src/dockingRuntime.js';import {useM02Canyon} from '../src/m02Canyon.js';import {useM02Glider} from '../src/m02GliderMode.js';import {variantGate} from '../src/missionVariantRuntime.js';import {m04PreludeGate} from '../src/m04Prelude.js';import {canStartAnomalyTrial,m05PhaseReceipt} from '../src/anomalyRuntime.js';import {shelterGate,shelterReceipt} from '../src/shelterDamRuntime.js';import {canStartFinalEncounter,recordFinalSourcePhase} from '../src/finalEncounterRuntime.js';import {m08Gate,recordM08Phase} from '../src/loyaltyRuntime.js';import {useM09Observatory,M09_SOURCE_EVIDENCE} from '../src/m09Observatory.js';import {workshopGate,homecomingReceipt} from '../src/roverWorkshopRuntime.js';import {m11Gate,m11Receipt} from '../src/masswrightRuntime.js';import {carGate} from '../src/gravCarRuntime.js';import {onfootGate} from '../src/onfootRuntime.js';import {canStartPostFinale,recordM18Receipt} from '../src/finalePostRuntime.js';
const combined=resolvePreviewSearch('?shatteredOrbitPreview=1'),token=41;
test('only explicit preview enables all 21 reviewed runtime flags; default, debug, and diagnostic observer are not changed',()=>{assert.equal(resolvePreviewSearch(''),'');assert.equal(resolvePreviewSearch('?debug=1'),'?debug=1');assert.equal(resolvePreviewSearch('?shatteredOrbitPreview=0'),'?shatteredOrbitPreview=0');const actual=Object.keys(PROTOTYPES).filter(k=>PROTOTYPES[k].mode==='runtime-opt-in'&&PROTOTYPES[k].preset!==false&&k!=='missionLab');assert.deepEqual([...PREVIEW_FLAGS].sort(),actual.sort());for(const k of PREVIEW_FLAGS){assert(enabledRuntimeFlag(k,combined),k);assert(!enabledRuntimeFlag(k,''),k);}assert(!enabledRuntimeFlag('missionLab',combined));assert(!new URLSearchParams(combined).has('debug'));assert.equal(resolvePreviewSearch(combined),combined);});
test('explicit per-flag overrides and unrelated input unchanged; nested M02 requires base flag',()=>{const q=resolvePreviewSearch('?shatteredOrbitPreview=1&m02Canyon=0&combatFeel=0&missionLab=1&foo=bar');assert(!enabledRuntimeFlag('m02Canyon',q));assert(!enabledRuntimeFlag('m02Glider',q));assert(!enabledRuntimeFlag('combatFeel',q));assert(enabledRuntimeFlag('missionLab',q));assert.equal(new URLSearchParams(q).get('foo'),'bar');assert(enabledRuntimeFlag('m04Prelude',q));});
function owners(q,mi,pi,ph){const phases=MISSIONS[mi].phases,prior=phases[0],docked=[0,1].reduce((r,i)=>recordDockSourcePhase(r,0,i),[]),fr=phases.reduce((r,_,i)=>recordFinalSourcePhase(r,mi,i),[]),br=phases.slice(0,2).reduce((r,p,i)=>recordM08Phase(r,mi,i,p,token),null),m18=phases.reduce((r,p,i)=>recordM18Receipt(r,mi,i,p,token),[]);
 return Object.entries({
  dock:canStartDockTrial(q,mi,pi,ph.type,{},docked),
  canyon:useM02Canyon(q,mi,pi,ph.type,{mode:'m02GliderV002'}),
  glider:useM02Glider(q,mi,pi,ph.type,{mode:'m02GliderV002'}),
  route:variantGate(q,mi,pi,ph,token,false),
  m04:m04PreludeGate(q,mi,pi,ph,token,false),
  anomaly:canStartAnomalyTrial(q,mi,pi,ph.type,ph.mode,{},m05PhaseReceipt(mi,0,{id:'ch05_timestamp',flag:'broadcast_raw'})),
  shelter:shelterGate(q,mi,pi,ph,token,shelterReceipt(mi,0,prior,token),false),
  post:canStartFinalEncounter(q,mi,pi,{M07:{},M17:{}},fr),
  bike:m08Gate(q,mi,pi,ph,br,token),
  observatory:useM09Observatory(q,mi,pi,ph.type,{mode:'m09GroundProofV002'},M09_SOURCE_EVIDENCE),
  workshop:workshopGate(q,mi,pi,ph,token,homecomingReceipt(mi,0,prior,token),false),
  masswright:m11Gate(q,mi,pi,ph,token,m11Receipt(mi,0,prior,token),false),
  car:carGate(q,mi,pi,ph,token,false),
  onfoot:onfootGate(q,mi,pi,ph,token,false),
  finale:canStartPostFinale(q,mi,pi,token,m18)
 }).filter(([,v])=>v).map(([k])=>k);}
test('actual source gate matrix over 18 missions/49 source phases: no competing ownership, canyon+glider intentional nested extension only',()=>{const seen=new Set();let phases=0,active=0;for(let mi=0;mi<MISSIONS.length;mi++)for(let pi=0;pi<MISSIONS[mi].phases.length;pi++){phases++;const ph=MISSIONS[mi].phases[pi],v=owners(combined,mi,pi,ph);assert.deepEqual(owners('',mi,pi,ph),[]);if(v.length){active++;seen.add(mi);}if(v.length>1)assert.deepEqual([mi,pi,v],[1,2,['canyon','glider']]);}assert.equal(phases,49);assert.equal(active,18);assert.equal(seen.size,18);});
test('actual game uses expanded query consistently for all runtime gates, no URL mutation or save conversion; stock wave early return remains',async()=>{const game=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');assert.match(game,/const previewSearch = resolvePreviewSearch\(location.search\)/);
  // All raw query reads outside profile resolution must be debug probes.
  const queries=game.split('\n').filter(line=>line.includes('location.search'));
  assert.equal(queries.filter(line=>line.includes('resolvePreviewSearch(location.search)')).length,1);
  const probes=queries.filter(line=>!line.includes('resolvePreviewSearch(location.search)'));
  assert.equal(probes.length,4);
  for(const line of probes)assert.match(line,/^\s*if\s*\(new URLSearchParams\(location\.search\)\.has\('debug'\)\)/);
  assert.match(game,/m04PreludeGate\(previewSearch/);assert.match(game,/if\(m04Trial\)\{tickM04Trial\(dt\);input.postUpdate\(\);return;\}/);assert.match(game,/if\(run.finished\|\|finalEncounter\|\|m04Trial\|\|onfootTrial\|\|shelterTrial\?\.physical\|\|workshopTrial\?\.physical\|\|m02TerraceTrial\|\|m07DistributionTrial\|\|bikeTrial\?\.hoverbike\)return;/);assert(!game.includes('location.search ='));assert(!game.includes('history.replaceState'));});
test('actual game uses shared optional budget only for existing optional preloads, required source assets remain ordinary loaders',async()=>{const game=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8');assert.match(game,/const boundedOptionalLoad = createOptionalBootLoader\(previewSearch\)/);const boot=game.slice(game.indexOf('async function boot()'));
  const loader=boot.slice(boot.indexOf('const loadPack ='),boot.indexOf('let gltf ='));
  assert.match(loader,/await makeLoader\(\)\.loadAsync\(url\)/);
  assert.doesNotMatch(loader,/boundedOptionalLoad/);
  assert.match(boot,/let gltf = await loadPack\('frontier-opt.glb'\);\s*if \(!gltf\) gltf = await loadPack\('frontier.glb'\);/);
  assert.match(boot,/const requireCast=qaMissionSelect\|\|productionCampaignEnabled\(previewSearch\)/);
  assert.match(boot,/requireCast\s*\? await loadRequiredAssets\(\(\) => Promise\.all/);
  assert.match(boot,/Promise\.all\(\['wayfinder.glb','foundry.glb','vanguard.glb'\]\.map\(url=>makeLoader\(\)\.loadAsync\(url\)\)\)/);assert.match(boot,/let selectedPilot=pilot\s*;/);assert.match(boot,/selection\?\.gltf\?\?pilot/);});
