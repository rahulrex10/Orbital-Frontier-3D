// Explicit after npm run build:game. HTTP + actual compiled game module at
// all native wrapper queries, deterministic mock null WebGL only (not device).
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createServer} from 'node:http';import {fileURLToPath,pathToFileURL} from 'node:url';import {join,extname} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';
import {runStartup} from '../startup-panel.mjs';
const root=fileURLToPath(new URL('../dist/',import.meta.url)),main=await fs.readFile(new URL('../../mobile/app/src/main/kotlin/io/orbital/frontier/MainActivity.kt',import.meta.url),'utf8');
const rule=main.match(/private val entry = "https:\/\/\$host\/index\.html" \+ when \{\s*BuildConfig\.QA_SESSION -> ([\s\S]*?)\s*BuildConfig\.FLAVOR == "preview" -> "([^"]*)"\s*BuildConfig\.DEBUG -> "([^"]*)"\s*else -> "([^"]*)"\s*\}/);assert(rule);
const entries={qa:[...rule[1].matchAll(/"([^"]*)"/g)].map(r=>r[1]).join(''),preview:rule[2],debug:rule[3],release:rule[4]};
const sha=b=>createHash('sha256').update(b).digest('hex');
test('HTTP actual ordinary compiled mobile entries; QA zero save reads, debug/release real same save read, no lab shipped',async()=>{
 const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(!['/index.html','/bundle.js','/frontier.glb','/frontier-opt.glb','/lab/lab-manifest.json'].includes(path))throw Error('not found');const data=await fs.readFile(join(root,path));const type=extname(path)==='.js'?'application/javascript':extname(path)==='.html'?'text/html':'application/octet-stream';res.writeHead(200,{'Content-Type':type}).end(data);}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,tmp=await fs.mkdtemp(join(tmpdir(),'so-android-entry-'));
 const original=JSON.stringify({started:true,unlocked:3,credits:123}),report={};
 try{
  assert.equal((await fetch(base+'/lab/lab-manifest.json')).status,404,'ordinary Android bundle must not ship dev-only lab');
  const raw=await fs.readFile(join(root,'bundle.js')),hash=sha(raw);
  for(const [variant,search] of Object.entries(entries)){
   const resp=await fetch(base+'/index.html'+search);assert.equal(resp.status,200);assert.match(resp.headers.get('content-type'),/text\/html/);const html=await resp.text();assert.match(html,/startup\.mjs/);
   const r=await fetch(base+'/bundle.js');assert.equal(r.status,200);const received=Buffer.from(await r.arrayBuffer());assert.equal(sha(received),hash);
   const file=join(tmp,variant+'.mjs');await fs.writeFile(file,received);
   const nodes=new Map();for(const id of ['loading','loadProgress','startupError','startupErrorTitle','startupErrorMessage','startupErrorNext','btnStartupRetry']){let c=new Set(id==='startupError'?['hidden']:[]);nodes.set(id,{classList:{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x)},dataset:{},setAttribute(k,v){this[k]=v;},focus(){this.focused=true;},textContent:''});}
   let contexts=0,writes=0,frames=0;const reads=[];const canvas={style:{},addEventListener(){},removeEventListener(){},setAttribute(){},getContext(){contexts++;return null;}};
   globalThis.location={search,reload(){}};globalThis.window={addEventListener(){},document:null,location:globalThis.location};
   globalThis.document={getElementById:id=>id==='world'?canvas:nodes.get(id),createElementNS(){return canvas;},createElement(){return canvas;}};window.document=document;
   globalThis.localStorage={getItem(k){reads.push(k);return original;},setItem(){writes++;throw Error('unexpected write');}};
   globalThis.matchMedia=()=>({matches:false});globalThis.requestAnimationFrame=()=>{frames++;};
   const errors=[],ok=await runStartup({document,log:(...x)=>errors.push(x),loadModule:()=>import(pathToFileURL(file).href)});
   assert.equal(ok,false);assert(contexts>0);assert.match(errors[0][1].message,/Error creating WebGL context/);assert.equal(nodes.get('startupError').dataset.startupFailure,'graphics');assert.equal(writes,0);assert.equal(frames,0);
   assert.deepEqual(reads,variant==='qa'?[]:['orbital-frontier-shattered-orbit-v1']);report[variant]={reads,writes,frames,contexts,query:search,bundleSHA256:hash};
  }
  console.log(JSON.stringify({scope:'actual compiled HTTP + null WebGL failure harness; no Android or real browser rendering',report},null,2));
 }finally{await fs.rm(tmp,{recursive:true,force:true});await new Promise(r=>server.close(r));}
});
