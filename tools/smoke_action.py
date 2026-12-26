"""Exercise the built WebGL action game on a fresh Chromium touch profile."""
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

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium',
                                         args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':860, 'height':430}, has_touch=True)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text)
            if msg.type=='error' or '[safeStep]' in msg.text else None)
    page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
    page.add_init_script('''let q=[], ms=0;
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
    snap('start')
    tap('btnShop')
    snap('shop')
    tap('btnShopBack')
    tap('btnCrossing')
    snap('flight')
    assert 'KESTREL' in page.locator('#routeCount').inner_text()
    page.keyboard.press('p')
    page.evaluate('step()')
    tap('btnQuitTitle')
    tap('btnContinue')
    snap('dialogue')
    tap('btnSkipCut')
    snap('arena')
    assert 'hostiles' in page.locator('#objSub').inner_text()
    page.keyboard.down('w')
    snap('run',6)
    page.keyboard.up('w')
    for i in range(3):
        page.keyboard.press('e')
        snap('sabre'+str(i),4 if i==0 else 8)
    page.keyboard.down('Space')
    page.keyboard.press('q')
    page.mouse.down()
    snap('jet',12)
    assert page.locator('#enText').inner_text() != '100'
    page.mouse.up()
    page.keyboard.up('Space')
    page.keyboard.down('f')
    snap('charge',12)
    page.keyboard.up('f')
    snap('pulse',3)
    snap('land',16)
    browser.close()
server.shutdown()
