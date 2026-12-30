/* Runtime bridge for M16 'The Last Blank Spot' physical Last Gate (?m16LastGate=1, preset: false).
   Borrows the exact live stock arena without disposing it, restores exact source state and pickups
   before the native Hollow Choir encounter (phase 2), and safely abandons both worlds on quit/error. */
import { MISSIONS } from './story.js';
const sourceReceipts=new WeakSet();
import { M16_SOURCE_EVIDENCE, useM16LastGate } from './m16LastGate.js';

export function recordM16SourceCrossing(mi, pi, ph, token) {
  if (mi !== 15 || pi !== 0 || ph!==MISSIONS[15].phases[0] || ph?.type !== 'crossing' || ph.mode !== 'dogfight'
      || ph.label !== 'HOLLOW RIFT SCREEN' || !Number.isSafeInteger(token) || token<0) {
    return null;
  }
  const receipt=Object.freeze({ evidence: M16_SOURCE_EVIDENCE, token });
  sourceReceipts.add(receipt);return receipt;
}

export function canMountM16LastGate(search, mi, pi, ph, token, prepared, receipt, finished = false) {
  return !finished
    && Number.isSafeInteger(token) && token>=0
    && ph===MISSIONS[15].phases[1]
    && sourceReceipts.has(receipt)
    && receipt?.token === token
    && ph?.pos?.[0] === -30
    && ph?.pos?.[1] === -30
    && ph?.text === 'Step through the last gate'
    && useM16LastGate(search, mi, pi, ph?.type, prepared, receipt.evidence);
}

const safe = f => { try { return f(); } catch {} };

/** Borrow the original stock arena without destroying it while the Last Gate reach runs.
 *  Preserves surviving uncollected pickups' exact position & velocity, plus scene atmosphere. */
export function claimM16StockWorld(source, candidate, pickups, envState = null) {
  if (!source?.group?.parent || !candidate?.group?.parent || source === candidate
      || typeof source.dispose !== 'function' || typeof candidate.dispose !== 'function'
      || !Array.isArray(pickups)) {
    throw Error('M16 invalid source arena lease');
  }
  const visible = source.group.visible;
  const oldDispose = candidate.dispose.bind(candidate);
  const records = pickups.map(p => ({ p, pos: p.pos.clone(), vel: p.vel.clone() }));
  let ended = false;

  const resetPickups = live => {
    const liveSet = new Set(live);
    for (const r of records) {
      if (liveSet.has(r.p)) {
        safe(() => r.p.pos.copy(r.pos));
        safe(() => r.p.vel.copy(r.vel));
      }
    }
  };

  try {
    for (const [i, r] of records.entries()) {
      r.p.pos.set(...candidate.carryoverPosition(i));
      r.p.vel.set(0, 0, 0);
    }
    source.group.visible = false;
  } catch (err) {
    resetPickups(pickups);
    source.group.visible = visible;
    throw err;
  }

  function retireCandidate() {
    safe(oldDispose);
    safe(() => candidate.group.removeFromParent());
  }

  const lease = {
    envState,
    restore(live) {
      if (ended) return null;
      ended = true;
      retireCandidate();
      safe(() => { source.group.visible = visible; });
      resetPickups(live);
      return source;
    },
    abandon() {
      if (ended) return;
      ended = true;
      retireCandidate();
      safe(() => source.dispose());
      safe(() => source.group.removeFromParent());
    },
    get ended() { return ended; },
  };
  candidate.dispose = () => lease.abandon();
  return lease;
}

function fallback(world, marker, setSub, onFailure, error) {
  safe(()=>world.disableM16?.());
  safe(()=>{if(marker&&world.target)marker.position.set(world.target[0],world.target[1]+2.4,world.target[2]);});
  safe(()=>setSub?.('Step through the open Last Gate'));
  safe(()=>onFailure?.(error));
}

export function stepM16BeforeHero(world, input, hero, { marker, setSub, onFailure } = {}) {
  if (!world?.isM16LastGate || !world.m16OptionalActive) return false;
  try {
    return world.applyM16Input(input, hero);
  } catch (err) {
    fallback(world, marker, setSub, onFailure, err);
    return false;
  }
}

export function stepM16AfterHero(world, dt, hero, { marker, setSub, radio, toast, audio, reducedMotion, onFailure } = {}) {
  if (!world?.isM16LastGate || !world.m16OptionalActive) return false;
  try {
    if (typeof reducedMotion === 'boolean' && world.lastGateFlow.reducedMotion !== reducedMotion) {
      world.lastGateFlow.setReducedMotion(reducedMotion);
    }
    world.updateM16(dt, hero);
    const o = world.m16Objective();
    const prompt = world.m16Prompt(hero);
    if (marker) marker.position.set(o.target[0], o.target[1] + 2.4, o.target[2]);
    setSub?.(prompt || o.text);
    for (const e of world.drainM16Events()) {
      if (e.key === 'gate-arrival') {
        radio?.(e.speaker, e.line, 4.2, { priority: 2 });
      } else if (e.key.startsWith('voice-')) {
        audio?.sfx?.('pickup');
        toast?.(`VOICE ALIGNED · ${e.label}`, 1500);
        if (e.line) radio?.(e.speaker, e.line, 3.8, { priority: 2 });
      } else if (e.key === 'gate-opened') {
        audio?.sfx?.('gate');
        toast?.('THE LAST GATE IS OPEN', 2100);
      } else if (e.key === 'gate-bypassed') {
        audio?.sfx?.('gate');
        toast?.('GATE UNSEALED · SKIP', 1400);
      }
    }
    return true;
  } catch (err) {
    fallback(world, marker, setSub, onFailure, err);
    return false;
  }
}

export function resetM16LastGateTrial(world) {
  if (!world?.isM16LastGate) return false;
  world.m16OptionalActive = true;
  world.resetM16?.();
  return true;
}
