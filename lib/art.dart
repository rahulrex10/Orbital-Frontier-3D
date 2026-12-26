import 'dart:math';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'flight.dart';

const gold = Color(0xffffbd68),
    ice = Color(0xff72f2ff),
    ink = Color(0xff090e20),
    paper = Color(0xfffff6e5),
    alarm = Color(0xffff6d58);
ui.FragmentShader? dust;

class Space extends CustomPainter {
  final Flight flight;
  final double time;

  final bool motion, guide;
  Space(this.flight, this.time, this.motion, this.guide);
  @override
  bool shouldRepaint(Space old) => true;
  @override
  void paint(Canvas c, Size size) {
    void glow(Offset p, double r, Color a) {
      c.drawCircle(
        p,
        r,
        Paint()..shader = ui.Gradient.radial(p, r, [a, a.withAlpha(0)]),
      );
    }

    void line(Offset a, Offset b, Color color, [double w = 1]) {
      c.drawLine(
        a,
        b,
        Paint()
          ..color = color
          ..strokeWidth = w
          ..strokeCap = StrokeCap.round,
      );
    }

    void arc(
      Offset p,
      double r,
      Color color, [
      double w = 1,
      double sweep = 2 * pi,
    ]) {
      c.drawArc(
        Rect.fromCircle(center: p, radius: r),
        -pi / 2,
        sweep,
        false,
        Paint()
          ..style = PaintingStyle.stroke
          ..color = color
          ..strokeWidth = w,
      );
    }

    final f = flight;
    final t = motion ? time : 0.0;
    if (motion && dust != null) {
      final shader = dust!;
      shader.setFloat(0, t);
      shader.setFloat(1, max(0, f.flash) * 3.8);
      c.drawRect(Offset.zero & size, Paint()..shader = shader);
    }
    for (int i = 1; i < 142; i++) {
      final pt = Offset(
        960 - ((i * 131 + t * (5 + i % 19)) % 960),
        (i * i * 9.117) % 480,
      );
      final color = paper.withAlpha(70 + (60 * sin(i + t)).round());
      c.drawCircle(pt, .42 + i % 4 * .21, Paint()..color = color);
      if (motion && f.flash > 0)
        line(pt, pt - unit(f.vel) * f.flash * 110, color);
    }
    final moon = moonAt(f.t);
    glow(moon, 88, gold.withAlpha(95));

    arc(moon, contactRadius, alarm.withAlpha(136));
    final g = f.target;
    if (f.choosing) {
      for (final option in f.options) {
        if (option == g) continue;
        arc(option, 32, gold, 1.8);
      }
    }
    if (!f.free) {
      if (guide) {
        final path = g - f.pos;
        for (double n = 30; n < path.distance - 46; n += 10) {
          c.drawCircle(
            f.pos + unit(path) * n,
            1.3,
            Paint()..color = gold.withAlpha(172),
          );
        }
      }
      final status = f.open ? ice : gold;
      glow(g, 69, status.withAlpha(96));
      if (!f.rescue && !f.gate) {
        c.save();
        c.translate(g.dx, g.dy);
        c.rotate(pi / 4);
        c.drawRect(
          Rect.fromCenter(center: Offset.zero, width: 13, height: 13),
          Paint()..color = status,
        );
        c.restore();
      }
      arc(g, f.range, status, 1.6);
      arc(g, f.range + 5, status.withAlpha(110), 1);
      arc(g, f.range - 6, paper, 4, min(1, f.link / .78) * pi * 2);
      if (f.dangerAlive) {
        final d = f.drone;
        if (f.age % 3 > 2.1) arc(d, 128, alarm.withAlpha(170), 2);

        arc(d, 25, alarm, 3, (3 - f.hits) * pi * 2 / 3);
      }
      if (f.beam > 0) {
        line(f.pos, f.beamEnd, ice.withAlpha(88), 8);
        line(f.pos, f.beamEnd, paper, 2);
        glow(f.beamEnd, 40, alarm);
      }
    }
    for (int i = 1; i < f.trail.length; i++) {
      line(f.trail[i - 1], f.trail[i], ice.withAlpha(i * 4), 2);
    }
    if ((f.rank >= 2 || f.free) && guide) {
      for (final p in f.forecast()) {
        c.drawCircle(p, 2, Paint()..color = ice);
      }
    }
    if (f.destination != null) arc(f.destination!, 9, paper, 1.3);
    if (f.burning || f.flash > 0) {
      final tail = f.pos - Offset.fromDirection(f.angle, 14);
      glow(tail, 28, ice);
      line(
        tail,
        tail -
            Offset.fromDirection(
              f.angle,
              11 + f.flash.clamp(0, .3) * 93 + sin(t * 42) * 3,
            ),
        ice,
        3,
      );
    }

    if (f.shield > 0) arc(f.pos, 24, alarm.withAlpha(115), 2);
  }
}
