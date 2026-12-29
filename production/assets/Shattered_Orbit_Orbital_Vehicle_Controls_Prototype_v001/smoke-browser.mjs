import {createServer} from 'node:http';import {readFile,writeFile,mkdir} from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const req=createRequire(import.meta.url);let playwright;try{playwright=req(process.env.PLAYWRIGHT_PATH||'playwright');}catch(e){playwright=req('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');}
const base=new URL('./',import.meta.url).pathname,out=path.join(base,'qa');await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary'};
const server=createServer(async(request,res)=>{try{const r=(new URL(request.url,'http://localhost')).pathname,file=path.resolve(base,'.'+(r==='/'?'/index.html':r));if(!file.startsWith(base)){res.writeHead(403);res.end();return}const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);}catch(e){res.writeHead(404);res.end('not found')}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await playwright.chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});const errors=[],fails=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))fails.push(r.url());});
try{
 await page.goto('http://127.0.0.1:'+server.address().port,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__vehicleSmoke?.ready||window.__vehicleSmoke?.error,{},{timeout:60000});assert(!await page.evaluate(()=>window.__vehicleSmoke.error));
 const result={status:'pass',browser:'Chromium headless WebGL/SwiftShader',assets:[]};
 const before=await page.evaluate(()=>__vehicleSmoke.snapshot());await page.keyboard.down('KeyW');await page.waitForTimeout(1300);await page.keyboard.up('KeyW');
 const after=await page.evaluate(()=>__vehicleSmoke.snapshot());assert(after.progress>before.progress+.05);assert.equal(await page.evaluate(()=>__vehicleSmoke.input().throttle),0);
 result.keyboard={before:before.progress,after:after.progress};
 // DOM pointer-down and cancellation exercise the separate pointer capture/release path.
 await page.evaluate(()=>{const b=document.querySelector('[data-action=throttle]');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:23}));});
 assert.equal(await page.evaluate(()=>__vehicleSmoke.input().throttle),1);
 await page.evaluate(()=>document.querySelector('[data-action=throttle]').dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:23})));
 assert.equal(await page.evaluate(()=>__vehicleSmoke.input().throttle),0);result.pointerRelease='pass';
 await page.locator('#pause').click();const pa=await page.evaluate(()=>__vehicleSmoke.snapshot());await page.waitForTimeout(450);const pb=await page.evaluate(()=>__vehicleSmoke.snapshot());assert.equal(pa.progress,pb.progress);await page.locator('#pause').click();
 for(const mode of ['bike','car','rover']){
  await page.evaluate(mode=>__vehicleSmoke.select(mode),mode);await page.waitForFunction(()=>__vehicleSmoke.ready);await page.evaluate(()=>__vehicleSmoke.hold(true));
  const samples=await page.evaluate(()=>[30,60].map(fps=>{__vehicleSmoke.reset();return __vehicleSmoke.advance(3,fps,{throttle:1,steer:.04});}));
  assert(Math.abs(samples[0].progress-samples[1].progress)<1e-7);const stats=await page.evaluate(()=>__vehicleSmoke.stats());assert.equal(stats.revision,'180');assert(stats.pivots.spin.length>=2&&stats.renderCalls>0);
  await page.screenshot({path:path.join(out,mode+'_webgl.png')});
  const rec=await page.evaluate(()=>{__vehicleSmoke.recover();return __vehicleSmoke.advance(1,60,{});});
  assert.equal(rec.recoveries,1);assert.equal(rec.state,'running');assert.equal(rec.speed,0);
  result.assets.push({mode,stats,samples,recovery:rec});
 }
 await page.setViewportSize({width:844,height:390});await page.evaluate(()=>{__vehicleSmoke.reset();__vehicleSmoke.advance(1,60,{throttle:1});});await page.screenshot({path:path.join(out,'mobile_landscape_webgl.png')});
 assert.equal(errors.length,0,errors.join('\n'));assert.equal(fails.length,0,JSON.stringify(fails));result.pageErrors=errors;result.failedRequests=fails;result.scope='Standalone desktop headless WebGL + mobile-sized viewport, not Android device FPS or actual game integration';
 await writeFile(path.join(out,'browser_smoke.json'),JSON.stringify(result,null,2)+'\n');console.log('PASS actual GLBs, pivots, keyboard, pointer cancel, pause, 30/60fps, recovery, landscape preview');
}catch(e){console.log('FAILED',e.stack,errors,fails);await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});process.exitCode=1;}
finally{await browser.close();server.close();}
