import {portraitCutsceneShot} from './portraitCutscene.js';

// Cast positions are feet in world space. Keep both reverses on the +Z
// side of the eyeline. A transmission cuts to Verrin listening.
export function dialogueShot({aspect,hero,guest,speaker,index,last,time,reduced}) {
  const radio = /\bRADIO\b/i.test(speaker);
  const two = !!guest && index === 0 && !radio;
  const other = !!guest && !radio && !speaker.startsWith('VERRIN');
  const side = other ? -1 : 1;
  const focus = other ? guest.position : hero;
  const scale = (two || other) ? guest.scale.y : 1;
  const tight = !two && (index % 2 === 1 || last);
  const t = reduced ? 0 : time;
  if (aspect < 1) {
    return portraitCutsceneShot({aspect,two,focusX:focus.x,focusZ:hero.z,baseY:hero.y,
      heroX:hero.x,guestX:guest?.position.x ?? hero.x,guestScale:scale,side,tight,t});
  }

  const u = Math.min(1, Math.max(0, t / 2.6));
  const push = u*u*(3-2*u);
  if (two) {
    const x = (hero.x + guest.position.x) / 2;
    const y = hero.y + 1.25 + .7*(scale-1);
    // Pull back on square tablets so the outside shoulders stay visible.
    const distance = Math.max(2.85, 3.7/aspect) + .2*(1-push);
    return {fov:46, position:[x,y+.18,hero.z+distance],target:[x,y,hero.z]};
  }
  // Leave space ahead of the speaker. Dolly along a fixed bearing so that
  // the face stays clear of both the upper matte and the subtitle panel.
  const yaw = side * (tight ? .53 : .62);
  const distance = scale * ((tight ? 2.27 : 2.42) - .14*push);
  const lead = guest ? side*scale*Math.min(.29, .155*aspect) : 0;
  const x = focus.x + lead, y = focus.y + scale*(tight ? 1.49 : 1.42);
  return {fov:tight ? 34 : 41,
    position:[x + Math.sin(yaw)*distance,y+.12*scale,focus.z + Math.cos(yaw)*distance],
    target:[x,y,focus.z]};
}
