import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import vm from 'node:vm';
import {createGraphicsRenderer,loadRequiredAssets,showStartupFailure,runStartup} from '../startup-panel.mjs';
function fixture(){
 const nodes=new Map(),calls={reload:0,log:0,focus:0},ids=['loading','loadProgress','startupError','startupErrorTitle','startupErrorMessage','startupErrorNext','btnStartupRetry'];
 for(const id of ids){const c=new Set(id==='startupError'?['hidden']:[]);nodes.set(id,{classList:{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x)},dataset:{},attrs:{},listeners:new Map(),addEventListener(type,cb){this.listeners.set(type,cb)},setAttribute(k,v){this.attrs[k]=v;},focus(){calls.focus++},textContent:'',onclick:null});}
 return {nodes,calls,document:{getElementById:id=>nodes.get(id)},reload:()=>calls.reload++,log:()=>calls.log++};
}
test('actual constructor failure stops module setup, shows accessible WebGL message and reload only',async()=>{
 const v=fixture();let after=0;const err=Error('Error creating WebGL context.');
 const ok=await runStartup({...v,loadModule:async()=>{createGraphicsRenderer(()=>{throw err;});after++;}});
 assert.equal(ok,false);assert.equal(after,0);assert.equal(v.nodes.get('startupError').dataset.startupFailure,'graphics');assert.match(v.nodes.get('startupErrorMessage').textContent,/WebGL may be disabled, unsupported/);assert.equal(v.nodes.get('loading').attrs['aria-busy'],'false');assert(v.nodes.get('loadProgress').classList.contains('hidden'));assert(!v.nodes.get('startupError').classList.contains('hidden'));assert.equal(v.calls.focus,1);assert.equal(v.calls.log,1);v.nodes.get('btnStartupRetry').onclick();assert.equal(v.calls.reload,1);
});
test('successful graphics construction and module import return normally and leave loading/presentation untouched',async()=>{
 const v=fixture(),fake={id:'original renderer'},seen=[];const ok=await runStartup({...v,loadModule:async()=>{seen.push(createGraphicsRenderer(()=>fake));}});
 assert.equal(ok,true);assert.deepEqual(seen,[fake]);assert(v.nodes.get('startupError').classList.contains('hidden'));assert(!v.nodes.get('loadProgress').classList.contains('hidden'));assert.equal(v.calls.log,0);assert.equal(v.calls.reload,0);
});
test('required asset/network rejection distinct from generic module failure; never put arbitrary error text in DOM',async()=>{
 const v=fixture();let rejected;try{await loadRequiredAssets(()=>Promise.reject(Error('asset token <unsafe>')));}catch(e){rejected=e;}
 assert.equal(rejected.startupStage,'assets');assert(showStartupFailure(rejected,v));assert.match(v.nodes.get('startupErrorTitle').textContent,/Game files/);assert(!v.nodes.get('startupErrorMessage').textContent.includes('token'));assert(!showStartupFailure(Error('other'),v));assert.equal(v.nodes.get('startupError').dataset.startupFailure,'assets');
 let stopped=0,prevented=0;for(const type of ['keydown','keyup','pointerdown'])v.nodes.get('startupError').listeners.get(type)({stopPropagation(){stopped++},preventDefault(){prevented++}});assert.equal(stopped,3);assert.equal(prevented,0);
 const w=fixture();assert.equal(await runStartup({...w,loadModule:()=>Promise.reject(Error('Failed to fetch module'))}),false);assert.equal(w.nodes.get('startupError').dataset.startupFailure,'startup');assert.equal(w.calls.reload,0);
 assert.deepEqual(await loadRequiredAssets(()=>Promise.resolve([1,2,3])),[1,2,3]);
});
test('actual host uses constructor guard before gameplay/audio input, tagged required assets, same native save path; bootstrap dynamic import and accessible DOM',async()=>{
 const game=await fs.readFile(new URL('../src/game.js',import.meta.url),'utf8'),html=await fs.readFile(new URL('../index.html',import.meta.url),'utf8'),bootstrap=await fs.readFile(new URL('../startup.mjs',import.meta.url),'utf8'),style=await fs.readFile(new URL('../style.css',import.meta.url),'utf8'),build=await fs.readFile(new URL('../../tools/build-game.mjs',import.meta.url),'utf8');
 const line=game.match(/const renderer = createGraphicsRenderer\(\(\) => new T\.WebGLRenderer\(\{[^\n]+\}\)\);/)?.[0];assert(line);assert(game.indexOf(line)<game.indexOf('const input = new Input(canvas)'));assert(game.includes("await loadRequiredAssets(() => Promise.all(['wayfinder.glb','foundry.glb','vanguard.glb'].map(url=>makeLoader().loadAsync(url))))"));assert(game.includes('boot().catch(e => { showStartupFailure(e); });'));assert(game.includes("localStorage.setItem(SAVE_KEY, JSON.stringify(save))"));
 let invoked=0;const canvas={id:'canvas'},ctx={createGraphicsRenderer,T:{WebGLRenderer:class{constructor(opts){invoked++;assert.equal(opts.canvas,canvas);assert.equal(opts.antialias,true);assert.equal(opts.powerPreference,'high-performance');}}},canvas,matchMedia:()=>({matches:false})};vm.createContext(ctx);vm.runInContext(line,ctx);assert.equal(invoked,1);
 assert(html.includes('role="alert" aria-labelledby="startupErrorTitle"'));assert(html.includes('id="startupErrorTitle" tabindex="-1"'));assert(html.includes('id="btnStartupRetry" type="button"'));assert(html.includes('src="startup.mjs"'));assert(bootstrap.includes("loadModule:()=>import('./bundle.js')"));assert(style.includes('#btnStartupRetry:focus-visible'));assert(build.includes("['startup.mjs','startup-panel.mjs']"));
 const panel=await fs.readFile(new URL('../startup-panel.mjs',import.meta.url),'utf8');assert(!/localStorage|sessionStorage|IndexedDB|location\.replace|location\.assign/.test(panel));assert(panel.includes("location.reload()"));
});
