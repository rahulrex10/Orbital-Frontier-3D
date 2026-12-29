"""Exercise the built WebGL action game on a fresh Chromium touch profile."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out = root/'build'/'duel'
out.mkdir(parents=True, exist_ok=True)
handler = partial(SimpleHTTPRequestHandler, directory=str(root/'game'/'dist'))
server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
Thread(target=server.serve_forever, daemon=True).start()

import os, shutil
_chrome = os.environ.get('CHROMIUM') or shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(**({'executable_path': _chrome} if _chrome else {}),
                                         args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':960, 'height':540}, has_touch=True)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text)
            if msg.type=='error' or '[safeStep]' in msg.text else None)
    page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
    page.add_init_script('''let q=[], ms=0;
        window.pad=null; let seed=9;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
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
    page.goto(f'http://127.0.0.1:{server.server_port}/?debug=1')
    page.wait_for_function("!document.querySelector('#titleScreen').classList.contains('hidden')",
                           polling=250, timeout=120000)

    # Same opening encounter every run. No changes to stats, AI or damage.
    page.evaluate("buttons('Xbox',0);buttons('Xbox');buttons('Xbox',9);buttons('Xbox')")
    page.keyboard.down('w')
    paired=False
    for i in range(52):
        if i==8:
            page.keyboard.up('w')
        if i==9:
            page.keyboard.press('3')
        state=page.evaluate('''i=>{
            pad.buttons[7].pressed=i>=8 && i<42;
            step();
            return combatStatus();
        }''',i)
        assert not errors,errors
        print(i,state,flush=True)
        if 0.25<=state['finish']<0.36:
            paired=True
            assert 1.45<=state['targets'][0]['distance']<=1.85
        page.screenshot(path=str(out/f'{i:03}.jpg'),quality=94)
    assert paired and state['kills'] and state['finish']<0
    browser.close()
server.shutdown()
