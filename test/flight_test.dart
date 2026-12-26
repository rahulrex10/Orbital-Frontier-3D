import 'package:flutter_test/flutter_test.dart';
import 'package:frontier/flight.dart';

void main() {
  test('Prediction agrees with the unpowered ship', () {
    final f = Flight(2, 3, {})..vel = const Offset(112, -30);
    for (final p in f.forecast()) {
      f.tick();
      expect((f.pos - p).distance, lessThan(1e-7));
      for (int n = 0; n < 4; n++) {
        f.tick();
      }
    }
  });
  test('Sweep detects a crossing between samples', () {
    expect(
      closest(const Offset(-88, 5), const Offset(105, 5)),
      closeTo(5, .001),
    );
  });
  test('Early/readiness and speed checks', () {
    final f = Flight(10, 9, {})..step = 1;
    f.pos = f.target;
    f.tick();
    expect(f.step, 1);
    f.age = 3;
    f.vel = const Offset(119, 0);
    f.tick();
    expect(f.step, 1);
    f.vel = Offset.zero;
    f.tick();
    expect(f.step, 2);
  });
  for (int i = 0; i < routes.length; i++) {
    test('Assisted flight through mission ${i + 1}', () {
      final f = Flight(i, (i - 1).clamp(0, 10), {});
      for (int j = 0; j < routes[i].length; j++) {
        f.destination = f.target;
        f.fire = true;
        f.hold = true;
        for (int k = 0; k < 900 && f.step == j && !f.done; k++) {
          f.tick();
        }
        expect(
          f.done || f.step > j,
          true,
          reason: '${f.goal} ${f.pos} ${f.hp} ${f.target}',
        );
      }
      expect(f.done, true);
    });
  }

  test('Distress requires an active link and cannot activate twice', () {
    final f = Flight(2, 1, {}, step: 3);
    f.pos = f.target;
    for (int i = 0; i < 70; i++) {
      f.tick();
    }
    expect(f.rescued, isFalse);
    f.hold = true;
    for (int i = 0; i < 65; i++) {
      f.tick();
    }
    expect(f.rescued, isTrue);
    expect(f.step, 4);
  });
  test('Changing pickup order preserves completed lanes', () {
    final f = Flight(9, 8, {});
    f.select(2);
    final a = f.target;
    f.advance();
    f.select(1);
    expect(f.lanes, [2, 1, 0]);
    f.restart();
    expect(f.pos, a);
    expect(f.step, 1);
  });
  test('Releasing controls clears boost input, aim and drift', () {
    final f = Flight(6, 5, {3});
    f.stick = const Offset(1, 0);
    f.brake = f.hold = f.fire = true;
    f.destination = f.target;
    f.boost();
    expect(f.energy, 82);
    f.neutral();
    expect(f.destination, isNull);
    expect(f.stick, Offset.zero);
    expect(f.hold || f.brake || f.fire, isFalse);
  });
  test('Gate and guardian require separate clearance', () {
    final f = Flight(2, 1, {}, step: 5);
    f.pos = f.target;
    f.age = 3;
    f.tick();
    expect(f.step, 5);
    f.fire = true;
    for (int k = 0; k < 45; k++) {
      f.tick();
    }
    expect(f.step, 6);
  });
}
