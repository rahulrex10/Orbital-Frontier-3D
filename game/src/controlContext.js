// Dynamic environment-aware joystick and touch control profiles.
// Adapts stick mode, deadzone, steering curve, visual theme, and button labels
// cleanly across combat, racing, flight, free-roam exploration, side missions,
// and survivor rescue. Pure JS (safe in Node tests without DOM).

export const CONTROL_CONTEXTS = Object.freeze({
  combat: Object.freeze({
    id: 'combat',
    stickMode: 'move',
    stickLabel: 'MOVE',
    deadzone: 0.08,
    steerBias: 1.0,
    accent: '#ff645c',
    buttons: Object.freeze({
      fire: 'FIRE', aim: 'AIM', jump: 'JET', dash: 'DASH',
      lock: 'LOCK', melee: 'CUT', heavy: 'PULSE', swap: 'SWAP',
    }),
  }),
  racing: Object.freeze({
    id: 'racing',
    stickMode: 'steer',
    stickLabel: 'STEER',
    deadzone: 0.05,
    steerBias: 1.25,
    accent: '#00e5ff',
    buttons: Object.freeze({
      fire: 'BOOST', aim: 'BRAKE', jump: 'AIR', dash: 'DRIFT',
      lock: 'CAM', melee: 'RESET', heavy: 'REAR', swap: 'EXIT',
    }),
  }),
  flight: Object.freeze({
    id: 'flight',
    stickMode: 'pitch',
    stickLabel: 'FLIGHT',
    deadzone: 0.07,
    steerBias: 1.0,
    accent: '#6ed8ff',
    buttons: Object.freeze({
      fire: 'FIRE', aim: 'ROLL', jump: 'CLIMB', dash: 'BOOST',
      lock: 'LOCK', melee: 'MISSILE', heavy: 'PULSE', swap: 'VIEW',
    }),
  }),
  explore: Object.freeze({
    id: 'explore',
    stickMode: 'walk',
    stickLabel: 'ROAM',
    deadzone: 0.09,
    steerBias: 1.0,
    accent: '#49f2d8',
    buttons: Object.freeze({
      fire: 'SCAN', aim: 'AIM', jump: 'JET', dash: 'BOOST',
      lock: 'PING', melee: 'USE', heavy: 'HORN', swap: 'SWAP',
    }),
  }),
  side: Object.freeze({
    id: 'side',
    stickMode: 'carry',
    stickLabel: 'CARGO',
    deadzone: 0.08,
    steerBias: 1.0,
    accent: '#ffd166',
    buttons: Object.freeze({
      fire: 'SCAN', aim: 'AIM', jump: 'JET', dash: 'SPRINT',
      lock: 'ROUTE', melee: 'DROP', heavy: 'HORN', swap: 'ABANDON',
    }),
  }),
  rescue: Object.freeze({
    id: 'rescue',
    stickMode: 'guide',
    stickLabel: 'GUIDE',
    deadzone: 0.09,
    steerBias: 1.0,
    accent: '#5ce68a',
    buttons: Object.freeze({
      fire: 'PING', aim: 'AIM', jump: 'JET', dash: 'SPRINT',
      lock: 'LOCK', melee: 'ESCORT', heavy: 'PULSE', swap: 'MARK',
    }),
  }),
});

export function getControlContext(id) {
  return CONTROL_CONTEXTS[id] || CONTROL_CONTEXTS.combat;
}

// Determine active environment control context from runtime state without throwing.
export function resolveControlContext({
  gridZone = null,
  inFlight = false,
  inCarOrBike = false,
  exploring = false,
  inRescue = false,
  phaseType = null,
} = {}) {
  if (gridZone === 'race') return CONTROL_CONTEXTS.racing;
  if (gridZone === 'side') return CONTROL_CONTEXTS.side;
  if (gridZone === 'combat') return CONTROL_CONTEXTS.combat;
  if (gridZone === 'explore') return CONTROL_CONTEXTS.explore;
  if (inCarOrBike) return CONTROL_CONTEXTS.racing;
  if (inFlight || phaseType === 'crossing') return CONTROL_CONTEXTS.flight;
  if (inRescue || phaseType === 'rescue') return CONTROL_CONTEXTS.rescue;
  if (exploring) return CONTROL_CONTEXTS.explore;
  return CONTROL_CONTEXTS.combat;
}

// Apply radial deadzone and optional racing steering curve.
// Always returns finite [x, y] clamped within unit circle.
export function shapeStickInput(ctxId, rawX, rawY) {
  const ctx = typeof ctxId === 'string' ? getControlContext(ctxId) : (ctxId || CONTROL_CONTEXTS.combat);
  const x0 = Number.isFinite(rawX) ? rawX : 0;
  const y0 = Number.isFinite(rawY) ? rawY : 0;
  const mag = Math.hypot(x0, y0);
  if (mag <= ctx.deadzone) return [0, 0];
  const scaled = Math.min(1, (mag - ctx.deadzone) / (1 - ctx.deadzone));
  let nx = (x0 / mag) * scaled;
  let ny = (y0 / mag) * scaled;
  if (ctx.stickMode === 'steer') {
    // Racing stick: gentle X precision near center + soften tiny vertical drift.
    nx = Math.sign(nx) * Math.pow(Math.abs(nx), 1 / ctx.steerBias);
    if (Math.abs(ny) < 0.14 && Math.abs(nx) > 0.25) ny = 0;
  }
  const m2 = Math.hypot(nx, ny);
  if (m2 > 1) { nx /= m2; ny /= m2; }
  return [nx, ny];
}

// Apply control context visuals to DOM only when context ID changes (zero frame churn).
let _lastAppliedCtx = null;
export function applyControlContextDom(ctxOrId, doc = globalThis.document, { updateButtons = false } = {}) {
  if (!doc?.body) return false;
  const ctx = typeof ctxOrId === 'string' ? getControlContext(ctxOrId) : (ctxOrId || CONTROL_CONTEXTS.combat);
  if (_lastAppliedCtx === ctx.id && doc.body.dataset.ctrlCtx === ctx.id) return false;
  _lastAppliedCtx = ctx.id;
  doc.body.dataset.ctrlCtx = ctx.id;
  doc.body.style?.setProperty?.('--ctrl-accent', ctx.accent);
  const stick = doc.getElementById?.('stickBase');
  if (stick) {
    stick.dataset.stickMode = ctx.stickMode;
    stick.dataset.stickLabel = ctx.stickLabel;
    stick.setAttribute?.('aria-label', `${ctx.stickLabel} joystick`);
  }
  if (updateButtons) {
    for (const [role, label] of Object.entries(ctx.buttons)) {
      if (role === 'lock') continue; // preserve lock-state accessibility contract
      const list = doc.querySelectorAll?.(`#touchUI button[data-btn="${role}"]`) || [];
      for (const el of list) {
        const sp = el.querySelector?.('span');
        if (sp) sp.textContent = label;
        el.setAttribute?.('aria-label', label);
      }
    }
  }
  return true;
}

export function resetControlContextCache() {
  _lastAppliedCtx = null;
}
