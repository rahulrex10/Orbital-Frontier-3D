// Positions are in arena units and time is in seconds. No drag or speed clamp.
import 'dart:math';
import 'dart:ui';

const dt = 1 / 60;
const moonRadius = 52.0, craftRadius = 17.0;
const contactRadius = moonRadius + craftRadius;
const arena = Rect.fromLTRB(24, 64, 936, 416);
typedef StateVector = ({Offset p, Offset v});
typedef Ephemeris = Offset Function(double);

Offset moonAt(double t) =>
    Offset(480 + 38 * sin(t * .21), 235 + 22 * cos(t * .21));
Offset moonVelocity(double t) =>
    Offset(7.98 * cos(t * .21), -4.62 * sin(t * .21));

Offset gravity(
  Offset p,
  double t, {
  Ephemeris body = moonAt,
  double mu = 180000,
}) {
  final r = body(t) - p;
  final d = max(1e-9, r.distance);
  return r * (mu / (d * d * d));
}

// Kick / drift / kick. Sample the primary at both ends of the interval.
StateVector coast(
  Offset p,
  Offset v,
  double t, {
  double h = dt,
  Ephemeris body = moonAt,
  double mu = 180000,
}) {
  final half = v + gravity(p, t, body: body, mu: mu) * (h / 2);
  final end = p + half * h;
  return (p: end, v: half + gravity(end, t + h, body: body, mu: mu) * (h / 2));
}

double dot(Offset a, Offset b) => a.dx * b.dx + a.dy * b.dy;
double closest(Offset a, Offset b) {
  final d = b - a;
  return d.distanceSquared == 0
      ? a.distance
      : (a + d * (-dot(a, d) / d.distanceSquared).clamp(0.0, 1.0)).distance;
}

Offset unit(Offset d) => d / max(.001, d.distance);

// Time of first entry in the body's translating frame, as a fraction of a tick.
double? entry(Offset a, Offset b) {
  final d = b - a;
  final c = a.distanceSquared - contactRadius * contactRadius;
  if (c <= 0) return 0;
  final u = dot(a, d), disc = u * u - d.distanceSquared * c;
  if (disc < 0 || u >= 0) return null;
  final fraction = c / (-u + sqrt(disc));
  return fraction <= 1 ? fraction : null;
}

Offset rebound(Offset velocity, Offset normal, Offset surfaceVelocity) {
  final closing = dot(velocity - surfaceVelocity, normal);
  return velocity - normal * (1.46 * min(0, closing));
}

// Keep the tangential component when hitting the artificial arena edge.
StateVector confine(Offset p, Offset v) {
  double reflect(double x, double speed, double lo, double hi) =>
      (x < lo && speed < 0) || (x > hi && speed > 0) ? -speed * .36 : speed;
  return (
    p: Offset(
      p.dx.clamp(arena.left, arena.right),
      p.dy.clamp(arena.top, arena.bottom),
    ),
    v: Offset(
      reflect(p.dx, v.dx, arena.left, arena.right),
      reflect(p.dy, v.dy, arena.top, arena.bottom),
    ),
  );
}
