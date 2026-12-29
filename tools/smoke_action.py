"""Exercise the built WebGL action game on a fresh Chromium touch profile."""
import subprocess
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root/'build'/'action-smoke'
out.mkdir(parents=True, exist_ok=True)
handler = partial(SimpleHTTPRequestHandler, directory=str(root/'game'/'dist'))
server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
Thread(target=server.serve_forever, daemon=True).start()

import os, shutil
_chrome = os.environ.get('CHROMIUM') or shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(**({'executable_path': _chrome} if _chrome else {}),
                                         args=['--enable-unsafe-swiftshader'])
    portrait='--portrait' in sys.argv
    size={'width':390,'height':844} if portrait else {'width':860,'height':430}
    page = browser.new_page(viewport=size, has_touch=True)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text)
            if msg.type=='error' or '[safeStep]' in msg.text else None)
    page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
    page.add_init_script('''let q=[], ms=0;
        window.pad=null;
        Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
        window.buttons=(id,...held)=>{
          window.pad=id?{connected:true,id,axes:[0,0,0,0],
            buttons:Array.from({length:16},(_,i)=>({pressed:held.includes(i)}))}:null;
          const render=renderer.render;
          renderer.render=()=>{};
          try{step();}finally{renderer.render=render;}
        };
        window.requestAnimationFrame=cb=>q.push(cb);
        window.step=(count=1)=>{
          if(!ms)ms=performance.now();
          for(let i=0;i<count;i++){
            ms+=50;
            for(const cb of q.splice(0))cb(ms);
          }
        };''')
    relay='--relay' in sys.argv
    if relay:
        # This in-memory entry starts directly after the convoy. Keep the
        # shipped bundle and the player's real campaign progression untouched.
        fixture=b"""
          import {MISSIONS} from './game/src/story.js';
          import './game/src/game.js';
          const sun=MISSIONS[2];
          sun.phases.shift();
          sun.choice.phaseIdx=sun.disruption.phaseIdx=0;
        """
        bundle=subprocess.check_output([root/'node_modules/.bin/esbuild','--bundle','--format=esm'],
                                       input=fixture,cwd=root)
        page.route('**/bundle.js',lambda route:route.fulfill(body=bundle,content_type='application/javascript'))
        page.add_init_script("""localStorage.setItem('orbital-frontier-shattered-orbit-v1',
            JSON.stringify({started:true,unlocked:3}))""")
    page.goto(f'http://127.0.0.1:{server.server_port}/?debug=1')
    page.wait_for_function("!document.querySelector('#titleScreen').classList.contains('hidden')",
                           polling=250, timeout=120000)
    def snap(name, count=1):
        # Headless software rendering is costly. Simulate intermediate frames
        # at 50 ms, then submit the sampled frame through the actual renderer.
        page.evaluate('''n=>{
            const render=renderer.render;
            renderer.render=()=>{};
            try{step(n-1);}finally{renderer.render=render;}
            step();
        }''', count)
        stats = page.evaluate('renderer.info.render')
        assert stats['triangles']>0, stats
        print(name,stats,flush=True)
        page.screenshot(path=str(out/(name+'.jpg')),quality=93)
        assert not errors, errors
    def tap(selector):
        box=page.locator('#'+selector).bounding_box()
        assert box, selector
        page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    def check():
        collisions=page.evaluate("""()=>{
          const elems=['#bottomLeft','#stickBase','#topLeft','#topRight','#btnPauseTouch','#objArrowWrap','#crosshair',...Array.from(document.querySelectorAll('#touchBtns .tbtn'),b=>'#touchBtns .'+b.classList[1])];
          if(document.querySelector('#targetWrap:not(.hidden)'))elems.push('#targetWrap','#choiceHud');
          const boxes=elems.map(s=>document.querySelector(s).getBoundingClientRect());
          const hits=[];
          for(const [i,b] of boxes.entries()){
            if(!b.width||!b.height)continue;
            if(b.left<0||b.bottom>innerHeight||b.right>innerWidth||b.top<0)hits.push([elems[i],'clipped']);
            for(const [j,a] of boxes.slice(0,i).entries()){
              if(a.width&&a.height&&a.left<b.right&&a.right>b.left&&a.bottom>b.top&&a.top<b.bottom)hits.push([elems[i],elems[j]]);
            }
          }
          return hits;
        }""")
        print('collisions',collisions,flush=True)
        assert not collisions
    if relay:
        tap('btnSettings')
        assert page.locator('#setAutoFire').inner_text()=='OFF'
        page.evaluate("document.getElementById('setAutoFire').click()")
        assert page.locator('#setAutoFire').inner_text()=='ON'
        page.evaluate("document.querySelector('#btnSettingsBack').click()")
        tap('btnContinue')
        tap('btnSkipCut')
        snap('sunstone',3)
        assert 'RELAY' in page.locator('#targetName').inner_text()
        tap('touchBtns .jump')
        tap('touchBtns .aim')
        snap('hover',30)
        assert page.evaluate('combatStatus().flight && Math.abs(combatStatus().altitude-4)<.1')
        assert page.evaluate('Math.abs(camera.fov-76)<.1 && combatStatus().energy>=84')
        assert page.locator('#touchBtns .jump span').inner_text()=='LAND'
        for w,h in [(320,568),(390,844),(640,320),(860,430)]:
            page.set_viewport_size({'width':w,'height':h})
            check()
        tap('touchBtns .jump')
        snap('touchdown',20)
        assert page.evaluate('combatStatus().grounded && !combatStatus().flight')
        assert page.locator('#touchBtns .jump span').inner_text()=='JET'
    elif portrait:
        snap('portrait-title',2)
        tap('btnSettings')
        page.locator('#avatarFile').set_input_files(root/'assets/characters/Verrin-Draco.glb')
        page.wait_for_function("!document.getElementById('avatarStatus').textContent.includes('Reading')",polling=250,timeout=60000)
        label=page.locator('#avatarStatus').text_content()
        print(label,flush=True)
        assert '20 matched clips' in label,label
        page.evaluate("document.querySelector('#btnSettingsBack').click()")
        snap('imported',14)
        tap('btnContinue')
        tap('btnSkipCut')
        snap('custom-pilot',5)
        for w,h in [(320,568),(360,740),(412,915),(390,844)]:
            page.set_viewport_size({'width':w,'height':h})
            check()
        tap('btnPauseTouch')
        assert page.locator('#btnResume').is_visible()
        tap('btnPauseSettings')
        assert page.locator('#setHelmet').is_disabled()
        tap('resetAvatar')
        assert page.locator('#avatarStatus').text_content()=='Verrin'
        tap('btnSettingsBack')
        tap('btnResume')
        snap('portrait',3)
        tap('touchBtns .aim')
        snap('portrait-aim',10)
        assert not page.locator('#setHelmet').is_disabled()
    else:
        snap('start')
        tap('btnSettings')
        page.evaluate('''()=>{
          document.getElementById('setClaw').click();
          document.getElementById('setGyro').click();
        }''')
        assert page.locator('#setGyro').inner_text()=='ADS ONLY'
        assert page.locator('#setClaw').inner_text()=='ON'
        tap('btnSettingsBack')
        tap('btnShop')
        snap('shop')
        tap('btnShopBack')
        tap('btnCrossing')
        tap('flightModeGrid .fCard:first-child')
        snap('flight')
        assert 'M/S' in page.locator('#routeCount').inner_text()
        page.keyboard.press('p')
        page.evaluate('step()')
        tap('btnQuitTitle')
        tap('btnContinue')
        snap('dialogue')
        tap('btnSkipCut')
        snap('arena')
        assert 'hostiles' in page.locator('#objSub').inner_text()
        assert page.locator('#touchBtns .heavy span').text_content()=='PULSE'
        def weapon(label):
            assert page.locator('#touchBtns .swap span').text_content()==label
            assert page.evaluate("scene.getObjectByName('Offhand').visible") == (label=='DUAL')
        weapon('PISTOL')
        tap('touchBtns .swap')
        tap('touchBtns .aim')
        snap('dual',8)
        assert 51.9<=page.evaluate('camera.fov')<=52.1
        weapon('DUAL')
        tap('touchBtns .aim')
        tap('touchBtns .swap')
        snap('sword',5)
        weapon('SWORD')
        assert page.locator('#touchBtns .fire span').text_content()=='SLASH'
        page.evaluate("buttons('DualSense',10)")
        weapon('PISTOL')
        assert page.locator('body').get_attribute('data-device')=='ps'
        page.evaluate("buttons('Xbox',3,7)")
        weapon('DUAL')
        assert page.locator('body').get_attribute('data-device')=='xbox'
        page.evaluate("buttons('Xbox',14);buttons('Xbox',9)")
        weapon('PISTOL')
        assert page.locator('#btnResume').is_visible()
        page.evaluate("buttons('Xbox');buttons('Xbox',9);buttons(null)")
        assert not page.locator('#btnResume').is_visible()
        assert page.locator('#touchUI .claw').is_visible()
        cdp=page.context.new_cdp_session(page)
        for event,points in [('touchStart',[{'x':135,'y':338}]),
                             ('touchMove',[{'x':140,'y':229}]),('touchEnd',[])]:
            cdp.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
        assert page.locator('#stickBase').evaluate("b=>b.classList.contains('boost')")
        page.touchscreen.tap(135,338)
        assert not page.locator('#stickBase').evaluate("b=>b.classList.contains('boost')")
        page.keyboard.down('w')
        snap('run',6)
        page.keyboard.up('w')
        for i in range(3):
            page.keyboard.press('e')
            snap('sabre'+str(i),4 if i==0 else 8)
        page.keyboard.press('Space')
        page.keyboard.press('q')
        page.mouse.down()
        snap('jet',12)
        assert page.locator('#enText').inner_text() != '100'
        page.mouse.up()
        assert page.evaluate('combatStatus().flight')
        page.keyboard.down('f')
        snap('charge',12)
        page.keyboard.up('f')
        snap('pulse',3)
        page.keyboard.press('Space')
        snap('land',16)
        assert page.evaluate('combatStatus().grounded')
    browser.close()
server.shutdown()
