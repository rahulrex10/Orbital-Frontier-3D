import 'dart:math';
import 'package:flutter_test/flutter_test.dart';
import 'package:frontier/flight.dart';

void main() {
  test('Two full circular orbits retain radius, phase and specific energy', () {
    Offset fixed(double _) => Offset.zero;
    const r = 120.0, mu = 180000.0;
    final speed = sqrt(mu / r);
    final h = 2 * pi * r / speed / 1500;
    var p = const Offset(r, 0), v = Offset(0, speed);
    for (var i = 0; i < 3000; i++) {
      final next = coast(p, v, i * h, h: h, body: fixed, mu: mu);
      p = next.p;
      v = next.v;
      expect(p.distance, closeTo(r, .002));
      expect(
        v.distanceSquared / 2 - mu / p.distance,
        closeTo(-mu / (2 * r), .00001),
      );
    }
    expect((p - const Offset(r, 0)).distance, lessThan(.012));
  });
  test('Moving moon flyby conserves body-frame energy and transfers speed', () {
    // An explicitly chosen test trajectory. Sample both sides at the same time
    // from periapsis, so the exact solution has equal inbound/outbound radii.
    const drift = Offset(-.68, .19), r = 1.73, sample = 6.0, mu = 2.5;
    Offset body(double t) => drift * t;
    final vp = sqrt(1.6 * 1.6 + 2 * mu * (1 / r - 1 / sample));
    StateVector side(double h) {
      var p = const Offset(r, 0), v = Offset(0, vp) + drift;
      for (int i = 0; i < 10000; i++) {
        final s = coast(p, v, i * h, h: h, body: body, mu: mu);
        p = s.p;
        v = s.v;
        if ((p - body((i + 1) * h)).distance >= sample) return s;
      }
      throw StateError('Missing crossing');
    }

    final a = side(-.0005), b = side(.0005);
    expect((a.v - drift).distance, closeTo(1.6, .0001));
    expect((b.v - drift).distance, closeTo(1.6, .0001));
    // Kepler hyperbola hodograph at radius sample. Independent of the integrator.
    final angularMomentum = r * vp;
    final eccentricity = r * vp * vp / mu - 1;
    final cosine =
        (angularMomentum * angularMomentum / (mu * sample) - 1) / eccentricity;
    final vx = mu / angularMomentum * sqrt(1 - cosine * cosine);
    final vy = mu / angularMomentum * (eccentricity + cosine);
    expect((a.v - drift - Offset(vx, vy)).distance, lessThan(.0001));
    expect((b.v - drift - Offset(-vx, vy)).distance, lessThan(.0001));
    expect(b.v.distance, greaterThan(a.v.distance));
  });
  test('Wall and translating surface conserve tangential speed', () {
    expect(confine(const Offset(0, 90), const Offset(-140, 60)).v.dy, 60);
    final v = rebound(
      const Offset(-75, 32),
      const Offset(1, 0),
      const Offset(5, 4),
    );
    expect(v.dy, 32);
    expect(v.dx, closeTo(41.8, 1e-8));
    expect(
      entry(const Offset(-210, 0), const Offset(210, 0)),
      closeTo(141 / 420, 1e-9),
    );
  });
  test('No impulse when guidance crosses a route marker', () {
    final f = Flight(0, 0, {})..vel = const Offset(130, 5);
    f.destination = f.target;
    f.advance();
    expect(f.vel, const Offset(130, 5));
  });
}
