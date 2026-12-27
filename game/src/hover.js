// Called on the input edge only. Releasing a thumb must never cancel hover.
export const WINDUP = .12;
export function toggleJet(pilot) {
  if (pilot.flight || pilot.takeoff > 0) {
    pilot.takeoff = 0;
    pilot.flight = false;
    pilot.vel.y = Math.min(0, pilot.vel.y);
  } else if (pilot.energy > 0) {
    pilot.takeoff = pilot.grounded ? WINDUP : 0;
    pilot.flight = !pilot.grounded;
  }
}

// Substep with the collision solver. Height follows the walkable surface below
// the boots, including when crossing raised decks or leaving a launch pad.
export function jetStep(pilot, floor, dt) {
  if (pilot.takeoff > 0) {
    pilot.takeoff = Math.max(0, pilot.takeoff - dt);
    if (!pilot.takeoff) pilot.flight = true;
  }
  if (pilot.energy <= 0) pilot.flight = false;
  if (!pilot.flight) {
    pilot.vel.y -= 24 * dt;
    return;
  }
  pilot.grounded = false;
  pilot.jetT = 1;
  pilot.energy = Math.max(0, pilot.energy - 10 * dt);
  const distance = floor + 4 - pilot.pos.y;
  const target = Math.max(-5, Math.min(7.5, distance * 4));
  pilot.vel.y += (target - pilot.vel.y) * (1 - Math.exp(-15 * dt));
  if (!pilot.energy) pilot.flight = false;
}
