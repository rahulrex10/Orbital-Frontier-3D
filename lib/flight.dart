import 'dart:math';
import 'dart:ui';
import 'orbit.dart';
export 'orbit.dart';

const routes = [
  ['Dock', 'Sentry lane', 'Exit'],
  ['Training', 'Beacon I', 'Beacon II', 'Beacon III', 'Return'],
  [
    'Atlas I',
    'Atlas II',
    'Atlas III',
    'Distress',
    'Flyby',
    'Guardian I',
    'Guardian II',
    'Exit',
  ],
  ['Plate I', 'Plate II', 'Plate III', 'Service lane', 'Test gate'],
  ['Record I', 'Record II', 'Record III', 'Archive'],
  ['Shelter I', 'Shelter II', 'Shelter III', 'Rescue I', 'Rescue II', 'Escape'],
  ['Socket I', 'Socket II', 'Socket III', 'Gate I', 'Gate II', 'Return'],
  ['Dock', 'Sentry lane', 'Break away'],
  ['Crescent', 'Survey I', 'Survey II', 'Survey III', 'Observatory'],
  ['Pickup I', 'Pickup II', 'Pickup III', 'Repair', 'Junction'],
  [
    'Gate I',
    'Gate II',
    'Defend',
    'Flyby',
    'Gate III',
    'Ring I',
    'Ring II',
    'Ring III',
  ],
  ['Memorial', 'Yard', 'Departure'],
];
const unlocks = [
  'Six weeks earlier',
  'Finch • Brake assist',
  'Gravity predictor',
  'Drift • Scan lens',
  'Recorder • Repair bench',
  'Rescue tether',
  'Compass scanner',
  'Meridian • Second slot',
  'Extended forecast',
  'Rescue bay',
  'Pathfinder • Third slot',
  'Open horizon • Free flight',
];
const fleet = ['finch', 'meridian', 'pathfinder'];
const upgrades = ['Plating', 'Capacitor', 'Fins', 'Eco boost', 'Scanner'];

class Flight {
  final int mission, rank;
  final Set<int> mods;
  final bool free;
  int step;
  bool rescued;
  // The order of civilian pickups and the final heading are pilot decisions.
  List<int> lanes = [0, 1, 2];
  int exit = 0;
  bool get choosing =>
      !free && ((mission == 9 && step < 2) || goal == 'Departure');
  List<Offset> get options => mission == 9
      ? [for (int i = step; i < 3; i++) point(i)]
      : const [Offset(805, 232), Offset(826, 117), Offset(317, 153)];
  void select(int index) {
    if (mission == 9) {
      final value = lanes.removeAt(step + index);
      lanes.insert(step, value);
    } else {
      exit = index;
    }
    destination = target;
  }

  Flight(
    this.mission,
    this.rank,
    this.mods, {
    this.step = 0,
    this.rescued = false,
    this.free = false,
  }) {
    hp = maxHp;
    energy = cap;
    restart();
  }
  int get frame => rank >= 10
      ? 2
      : rank >= 7
      ? 1
      : 0;
  int get maxHp => 100 + 20 * frame + (mods.contains(0) ? 20 : 0);
  double get cap =>
      100 + 15.0 * frame + (mods.contains(1) ? 15 : 0) + (rank >= 9 ? 10 : 0);
  late int hp;
  late double energy;
  int damage = 0, boosts = 0;
  double t = 0, age = 0, angle = 0, shield = 0, link = 0, beam = 0, flash = 0;
  Offset pos = Offset.zero,
      vel = Offset.zero,
      stick = Offset.zero,
      beamEnd = Offset.zero;
  Offset? destination;
  bool brake = false,
      fire = false,
      hold = false,
      burning = false,
      done = false,
      failed = false;
  final trail = <Offset>[];
  String get goal => free ? 'Free flight' : routes[mission][step];
  bool get rescue =>
      goal.startsWith('Rescue') ||
      goal.startsWith('Pickup') ||
      goal == 'Distress';
  bool get scan => [
    'Shelter',
    'Socket',
    'Survey',
    'Record',
    'Crescent',
    'Beacon',
    'Repair',
    'Ring',
    'Memorial',
  ].any(goal.startsWith);
  bool get gate =>
      ['Gate', 'Guardian', 'Test gate', 'Plate', 'Ring'].any(goal.startsWith);
  bool get combat => [0, 2, 4, 7, 9, 10].contains(mission) && !free;
  bool get guardian =>
      goal.startsWith('Guardian') || goal == 'Defend' || goal == 'Repair';
  bool get danger =>
      combat &&
      (guardian ||
          goal.contains('Sentry') ||
          goal.startsWith('Atlas') ||
          goal.startsWith('Record'));
  bool get open => !gate || age > 2.4;
  double get limit => rescue
      ? 62
      : scan || gate || goal == 'Yard' || goal == 'Archive'
      ? 88
      : 210;
  double get range => mods.contains(4) ? 56 : 44;
  bool get near => (pos - target).distance <= range;
  bool get safe => vel.distance <= limit;
  bool get aligned =>
      !gate ||
      cos(angle - (target - pos).direction) > .15 ||
      (target - pos).distance < 23;
  bool get convoyReady => !goal.startsWith('Atlas') || age >= 3.4;
  bool get ready =>
      safe && open && aligned && convoyReady && (!guardian || !dangerAlive);
  bool get dangerAlive => danger && hits < 3;
  int hits = 0;
  double bank = 0;
  void orbit() {
    restart();
    const r = 120.0;
    pos = moonAt(t) + const Offset(-r, 0);
    vel = moonVelocity(t) + Offset(0, -sqrt(180000 / r));
    angle = vel.direction;
  }

  Offset get drone => guardian
      ? target + Offset.fromDirection(age * 1.6, 52)
      : Offset(target.dx - 68, target.dy + 68 * sin(age * 1.9));
  Offset get atlas =>
      Offset.lerp(previous, target, min(1, age / 4))! + const Offset(0, -35);
  Offset get previous => step == 0 ? const Offset(124, 245) : point(step - 1);
  Offset point(int n) {
    if (mission == 9 && n < 3) n = lanes[n];
    if (mission == 11 && n == 2) return options[exit];
    if (mission == 2) {
      return const [
        Offset(288, 169),
        Offset(474, 101),
        Offset(686, 135),
        Offset(790, 260),
        Offset(522, 359),
        Offset(293, 312),
        Offset(248, 123),
        Offset(615, 111),
      ][n];
    }
    final loop = [
      const Offset(297, 137),
      const Offset(574, 104),
      const Offset(805, 232),
      const Offset(615, 357),
      const Offset(324, 339),
      const Offset(161, 249),
    ];
    var a = loop[n % 6];
    if ([1, 4, 6, 8, 10].contains(mission)) a = Offset(a.dx, 465 - a.dy);
    return a;
  }

  Offset get target => point(step);
  void neutral() {
    stick = Offset.zero;
    brake = fire = hold = false;
    destination = null;
    burning = false;
  }

  void restart() {
    neutral();
    failed = false;
    pos = previous;
    vel = Offset.zero;
    angle = (target - pos).direction;
    hp = maxHp;
    energy = cap;
    trail.clear();
    shield = 1;
    age = link = 0;
    hits = 0;
    beam = flash = 0;
  }

  void boost() {
    final cost = mods.contains(3) ? 18 : 28;
    if (energy >= cost && vel.distance < 255) {
      energy -= cost;
      vel += Offset.fromDirection(angle, 93);
      boosts++;
      flash = .26;
    }
  }

  List<Offset> forecast() {
    var p = pos, v = vel;
    final points = <Offset>[];
    for (int i = 0; i < (rank >= 8 ? 154 : 92); i++) {
      final now = t + i * dt;
      final next = coast(p, v, now);
      if (!arena.contains(next.p) ||
          entry(p - moonAt(now), next.p - moonAt(now + dt)) != null)
        break;
      p = next.p;
      v = next.v;
      if (i % 5 == 0) points.add(p);
    }
    return points;
  }

  void hurt(int amount) {
    if (shield > 0 || mission == 1 || mission == 11 || free) return;
    hp = max(0, hp - amount);
    damage++;
    shield = 1.5;
    if (hp == 0) failed = true;
  }

  void tick() {
    if (done || failed) return;
    final before = pos;
    final oldMoon = moonAt(t);
    var drive = stick;
    if (destination != null) {
      final delta = destination! - pos;
      final desired = unit(delta) * min(150, delta.distance * 1.65);
      final force = (desired - vel) * 4.8 - gravity(pos, t);
      drive = unit(force) * min(1, force.distance / 240);
    }
    final oldAngle = angle;
    burning = false;
    if (drive.distance > .04) {
      final diff = drive.direction - angle;
      final turn = dt * (5.3 - frame * .26 + (mods.contains(2) ? 0.65 : 0));
      angle += atan2(sin(diff), cos(diff)).clamp(-turn, turn);
      if (!brake && cos(drive.direction - angle) > .55 && vel.distance < 250) {
        vel += Offset.fromDirection(
          angle,
          dt * 240 * drive.distance * [1, 1.1, 1.18][frame],
        );
        burning = true;
      }
    }
    bank += ((angle - oldAngle) * 5 - bank) * .16;
    if (brake && (rank < 3 || stick.distance < .1)) vel *= .915;
    final next = coast(pos, vel, t);
    final hit = entry(before - oldMoon, next.p - moonAt(t + dt));
    pos = next.p;
    vel = next.v;
    t += dt;
    age += dt;
    shield -= dt;
    beam -= dt;
    flash -= dt;
    if (!burning && flash < 0) energy = min(cap, energy + dt * 14);
    if (hit != null) {
      final relative = Offset.lerp(before - oldMoon, pos - moonAt(t), hit)!;
      final normal = relative.distance < .001
          ? const Offset(0, -1)
          : unit(relative);
      final impact = t - dt + hit * dt;
      final surface = moonVelocity(impact);
      final speed = dot(vel - surface, normal);
      vel = rebound(vel, normal, surface);
      pos =
          moonAt(t) +
          normal * (contactRadius + .03) +
          (vel - surface) * ((1 - hit) * dt);
      if (speed < -4) hurt(26);
      destination = null;
    }
    final confined = confine(pos, vel);
    pos = confined.p;
    vel = confined.v;
    trail.add(pos);
    if (trail.length > 55) trail.removeAt(0);
    if (dangerAlive) {
      final d = (pos - drone).distance;
      if (fire && beam <= 0 && d < 285 && (!guardian || open)) {
        hits++;
        beam = .24;
        beamEnd = drone;
      }
      if (d < 34 || (age % 3.0 < .16 && age > 2 && d < 128)) hurt(14);
    }
    if (failed || free) return;
    final contact = closest(before - target, pos - target) <= range;
    if (contact && ready) {
      if (!scan && !rescue) {
        advance();
        return;
      }
      if (hold) link += dt;
      if (link >= .78) {
        if (goal == 'Distress') rescued = true;
        advance();
      }
    } else {
      link = 0;
    }
  }

  void advance() {
    if (step == routes[mission].length - 1) {
      done = true;
      neutral();
      return;
    }
    step++;
    link = age = 0;
    hits = 0;
    // Guidance continues braking toward the selected point. A new tap or
    // manual input replaces it. A gate crossing itself applies no impulse.
    if (rank >= 4) hp = min(maxHp, hp + 8);
  }
}
