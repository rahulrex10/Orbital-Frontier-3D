// Jolt-style rigid-body-lite for debris/props: semi-implicit Euler with
// substeps, gravity, ground-plane restitution + friction, and sleep — the
// same solver shape AAA engines use, tuned for pooled voxel chunks.
// Pure math (no three.js) so it is unit-testable in Node.

export const GRAVITY = -22;

export function makeBody(x, y, z, {
  vx = 0, vy = 0, vz = 0, radius = 0.2,
  restitution = 0.35, friction = 2.4, gravity = GRAVITY,
} = {}) {
  return {
    x, y, z, vx, vy, vz, radius,
    restitution, friction, gravity,
    grounded: false, asleep: false,
  };
}

export function bodySpeed(b) { return Math.hypot(b.vx, b.vy, b.vz); }

export function wakeBody(b) { b.asleep = false; return b; }

// Advance one body against the ground plane floorY. Substeps keep fast
// debris from tunneling through the floor at low frame rates.
export function stepBody(b, dt, floorY = 0) {
  if (!b || b.asleep || !(dt > 0)) return b;
  const steps = Math.max(1, Math.min(8, Math.ceil(dt / 0.008)));
  const h = dt / steps;
  for (let s = 0; s < steps; s++) {
    b.vy += b.gravity * h;
    b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
    const rest = floorY + b.radius;
    if (b.y <= rest) {
      b.y = rest;
      if (Math.abs(b.vy) > 0.9) b.vy = -b.vy * b.restitution;
      else b.vy = 0;
      b.grounded = true;
      const fr = Math.exp(-b.friction * h);
      b.vx *= fr; b.vz *= fr;
      if (bodySpeed(b) < 0.18) { b.vx = 0; b.vz = 0; b.vy = 0; b.asleep = true; break; }
    } else {
      b.grounded = false;
    }
  }
  return b;
}
