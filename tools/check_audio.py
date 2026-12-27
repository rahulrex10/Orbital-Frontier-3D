"""Stress the production combat mix without sending sound to speakers."""
from pathlib import Path

from playwright.sync_api import sync_playwright

module = Path(__file__).resolve().parents[1] / 'game/src/audio.js'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page()
    page.add_script_tag(content=module.read_text().replace('export ', '') +
                        '\nwindow.GameAudio=GameAudio;')
    result = page.evaluate("""async () => {
      const rate=48000;
      window.AudioContext=function(){return new OfflineAudioContext(1,rate*2,rate)};
      const audio=new GameAudio();
      audio.setVolume(1);
      audio.setEffects(1);
      audio.init();
      const sounds=['shoot','hit','heavyFire','melee','slam','explosion','jet','dash'];
      for(let i=1;i<=22;i++){
        audio.ctx.suspend(i*.065).then(()=>{
          if(i===12)audio.setEffects(0);
          if(i===17)audio.setEffects(1);
          if(i===21)audio.setMuted(true);
          for(const name of sounds)audio.sfx(name);
          audio.ctx.resume();
        });
      }
      const data=(await audio.ctx.startRendering()).getChannelData(0);
      const peak=samples=>samples.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
      const rms=Math.sqrt(data.reduce((a,x)=>a+x*x,0)/data.length);
      return {peak:peak(data),rms,fxOff:peak(data.slice(rate,rate*1.1)),
              muted:peak(data.slice(rate*1.65))};
    }""")
    print(result)
    assert .01 < result['peak'] < .711 and .001 < result['rms'] < .35
    assert max(result['fxOff'], result['muted']) < .0001
    browser.close()
