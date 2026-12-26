import 'dart:convert';
import 'dart:math';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'flight.dart';
import 'art.dart';
import 'headless.dart' if (dart.library.js_interop) 'renderer.dart';

late SharedPreferences prefs;
late List story;
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  prefs = await SharedPreferences.getInstance();
  story = jsonDecode(await rootBundle.loadString('assets/story.json'));
  try {
    dust = (await ui.FragmentProgram.fromAsset(
      'shaders/dust.frag',
    )).fragmentShader();
  } catch (e) {
    debugPrint('Shader unavailable. Using canvas particles. $e');
  }
  runApp(const MaterialApp(debugShowCheckedModeBanner: false, home: Game()));
}

class Game extends StatefulWidget {
  const Game({super.key});
  @override
  State<Game> createState() => GameState();
}

class GameState extends State<Game>
    with SingleTickerProviderStateMixin, WidgetsBindingObserver {
  late Ticker ticker;
  String screen = 'home';
  double spin = 0;
  double time = 0, acc = 0, previous = 0;
  int chapter = 0, line = -1, view = 0, compare = 0;
  Flight? flight;
  Map save = {};
  int get cleared => save['cleared'] ?? 0;
  int get rank => (cleared - 1).clamp(0, 10);
  int get frame => rank >= 10
      ? 2
      : rank >= 7
      ? 1
      : 0;
  int get slots => frame + 1;
  int get credits => rank - owned.length;
  List get mods => save.putIfAbsent('mods', () => []);
  List get owned => save.putIfAbsent('owned', () => []);
  bool get motion => save['motion'] ?? true;
  bool get guide => save['guide'] ?? true;
  Map get script => story[chapter];
  final keys = <String>{};
  @override
  void initState() {
    super.initState();
    for (final id in ['pilot', 'backup']) {
      try {
        final value = jsonDecode(prefs.getString(id) ?? '');
        if (value is Map && value['cleared'] is int) {
          save = value;
          break;
        }
      } catch (_) {}
    }
    view = frame;
    chapter = min(cleared, 11);
    WidgetsBinding.instance.addObserver(this);
    registerPause(() {
      if (mounted && screen == 'play') setState(pause);
    });
    HardwareKeyboard.instance.addHandler(key);
    ticker = createTicker(update)..start();
  }

  @override
  void dispose() {
    ticker.dispose();
    HardwareKeyboard.instance.removeHandler(key);
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state != AppLifecycleState.resumed && screen == 'play') setState(pause);
  }

  void persist() {
    save['cleared'] = cleared;
    final old = prefs.getString('pilot');
    if (old != null) prefs.setString('backup', old);
    prefs.setString('pilot', jsonEncode(save));
  }

  void pause() {
    flight?.neutral();
    keys.clear();
    screen = 'pause';
  }

  void home() {
    view = frame;
    spin = 0;
    chapter = min(11, cleared);
    screen = 'home';
    flight = null;
    keys.clear();
  }

  void brief(int i) {
    chapter = i;
    line = -1;
    screen = 'brief';
  }

  void start({bool free = false, bool resume = false}) {
    final loan = chapter == 0;
    flight = Flight(
      chapter,
      loan ? 0 : rank,
      loan ? <int>{} : mods.cast<int>().toSet(),
      free: free,
      step: resume ? save['step'] ?? 0 : 0,
      rescued: resume && save['rescue'] == true,
    );
    if (resume) {
      final f = flight!;
      f.lanes = List<int>.from(save['lanes'] ?? [0, 1, 2]);
      f.damage = save['damage'] ?? 0;
      f.boosts = save['boosts'] ?? 0;
      f.restart();
    }
    screen = 'play';
    keys.clear();
  }

  void check() {
    final f = flight!;
    if (f.free) return;
    if (f.done) {
      if (chapter == 4) {
        screen = 'compare';
        compare = 0;
      } else {
        finish();
      }
    } else if (chapter == cleared) {
      save['lanes'] = f.lanes;
      save['damage'] = f.damage;
      save['boosts'] = f.boosts;
      save['step'] = f.step;
      save['rescue'] = f.rescued;
      persist();
    }
  }

  void finish() {
    final f = flight!;
    if (cleared == chapter) {
      save['cleared'] = chapter + 1;
      save.remove('step');
      save.remove('rescue');
      if (chapter == 2) save['witness'] = f.rescued;
    }
    final stars = 1 + (f.damage == 0 ? 1 : 0) + (f.boosts == 0 ? 1 : 0);
    save['star$chapter'] = max<int>(save['star$chapter'] ?? 0, stars);
    persist();
    screen = 'result';
  }

  void update(Duration elapsed) {
    final now = elapsed.inMicroseconds / 1e6;
    final delta = min(.08, now - previous);
    previous = now;
    if (!mounted) return;
    if (!['play', 'home', 'hangar', 'brief'].contains(screen)) {
      return;
    }
    time += delta;
    if (screen == 'play') {
      final f = flight!;
      acc += delta;
      while (acc >= dt && screen == 'play') {
        acc -= dt;
        final last = f.step;
        f.tick();
        if (f.failed) {
          f.neutral();
          screen = 'lost';
        } else if (f.step != last || f.done) {
          check();
        }
      }
    }
    setState(() {});
  }

  bool key(KeyEvent e) {
    final k = e.logicalKey.keyLabel.toLowerCase();
    if (e is KeyRepeatEvent) return false;
    if (e is KeyDownEvent && k == 'escape') {
      if (screen == 'play') {
        setState(pause);
      } else if (screen == 'pause') {
        setState(() => screen = 'play');
      } else if (['settings', 'chart', 'hangar', 'brief'].contains(screen)) {
        setState(home);
      }
      return true;
    }
    if (screen != 'play') return false;
    final f = flight!;
    final down = e is KeyDownEvent;
    if (down) {
      keys.add(k);
    } else {
      keys.remove(k);
    }
    double axis(String a, String b) =>
        (keys.contains(a) ? 1.0 : 0) - (keys.contains(b) ? 1.0 : 0);
    if (['w', 'a', 's', 'd'].contains(k)) {
      f.stick = unit(Offset(axis('d', 'a'), axis('s', 'w')));
      f.destination = null;
    }
    if (k == 'b') f.brake = down;
    if (k == 'e') f.hold = down;
    if (k == 'f') f.fire = down;
    if (k == ' ' && down) f.boost();
    return true;
  }

  Widget txt(
    String s,
    double n, {
    Color color = paper,
    double spacing = 0,
    double h = 1.1,
  }) => Text(
    s,
    style: TextStyle(
      fontFamily: 'Barlow',
      height: h,
      fontSize: n,
      color: color,
      letterSpacing: spacing,
    ),
  );
  Widget at(double x, double y, Widget child) =>
      Positioned(left: x, top: y, child: child);
  Widget button(
    String label,
    VoidCallback on, {
    IconData? icon,
    bool primary = false,
    double w = 180,
    double h = 48,
    bool active = true,
  }) {
    final fg = primary
        ? ink
        : active
        ? paper
        : Colors.white38;
    return SizedBox(
      width: w,
      height: h,
      child: TextButton(
        style: TextButton.styleFrom(
          padding: EdgeInsets.zero,
          foregroundColor: fg,
          backgroundColor: primary ? gold : ink.withAlpha(197),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(5),
            side: BorderSide(color: primary ? gold : Colors.white30),
          ),
        ),
        onPressed: active ? () => setState(on) : null,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (icon != null) Icon(icon, size: 22, color: fg),
            if (icon != null && label.isNotEmpty) const SizedBox(width: 10),
            if (label.isNotEmpty) txt(label, 17, spacing: 1.25, color: fg),
          ],
        ),
      ),
    );
  }

  Widget panel(Widget child, double w, double h) => Container(
    width: w,
    height: h,
    alignment: Alignment.center,
    decoration: BoxDecoration(
      color: ink.withAlpha(224),
      border: Border.all(color: Colors.white24),
      borderRadius: BorderRadius.circular(6),
    ),
    child: child,
  );
  Widget heading(String name) => at(
    44,
    26,
    Row(
      children: [
        button('', home, icon: Icons.arrow_back, w: 48),
        const SizedBox(width: 18),
        txt(name, 26, spacing: 2),
      ],
    ),
  );
  List<Widget> menu() => [
    at(
      53,
      37,
      Row(
        children: [
          const Icon(Icons.explore_outlined, size: 27, color: gold),
          const SizedBox(width: 10),
          txt('THE HOLLOW GATE', 16, spacing: 4, color: gold),
        ],
      ),
    ),
    at(
      853,
      30,
      button(
        '',
        () => screen = 'settings',
        icon: Icons.settings_outlined,
        w: 52,
      ),
    ),
    at(49, 102, txt('ORBITAL\nFRONTIER', 88, h: .91, spacing: 3)),
    at(
      54,
      294,
      Row(
        children: [
          Container(width: 27, height: 2, color: gold),
          const SizedBox(width: 11),
          txt(
            cleared == 12
                ? 'ALL ROUTES RESTORED'
                : 'M${num2(chapter)}    /    ${script['title'].toString().toUpperCase()}',
            17,
            spacing: 2,
            color: paper,
          ),
        ],
      ),
    ),
    at(
      53,
      340,
      button(
        cleared == 0 && save['step'] == null
            ? 'START FLIGHT'
            : cleared == 12
            ? 'FREE FLIGHT'
            : 'CONTINUE',
        () {
          if (cleared == 12) {
            start(free: true);
          } else if (save['step'] != null) {
            start(resume: true);
          } else {
            brief(chapter);
          }
        },
        w: 258,
        h: 56,
        primary: true,
        icon: Icons.play_arrow_rounded,
      ),
    ),
    at(
      53,
      409,
      button(
        'MISSIONS',
        () => screen = 'chart',
        icon: Icons.map_outlined,
        w: 145,
        h: 44,
      ),
    ),
    at(
      209,
      409,
      button(
        'HANGAR',
        () => screen = 'hangar',
        icon: Icons.rocket_launch_outlined,
        w: 137,
        h: 44,
      ),
    ),
    at(
      694,
      411,
      panel(
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            const Icon(Icons.flight, color: gold, size: 23),
            txt(fleet[frame].toUpperCase(), 16, spacing: 2),
            txt(
              ' /  RANK ${rank.toString().padLeft(2, "0")}',
              14,
              color: gold,
              spacing: 1,
            ),
          ],
        ),
        212,
        42,
      ),
    ),
  ];
  String num2(int n) => (n + 1).toString().padLeft(2, '0');
  List<Widget> chart() => [
    heading('MISSION CHART'),
    for (int i = 0; i < 12; i++)
      at(
        44 + i % 4 * 221,
        93 + i ~/ 4 * 123,
        GestureDetector(
          onTap: () => setState(() => brief(i)),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: Stack(
              children: [
                Container(
                  width: 208,
                  height: 110,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        const [
                          Color(0xffaf592c),
                          Color(0xff50418d),
                          Color(0xff088981),
                        ][story[i]['sky']],
                        ink,
                      ],
                    ),
                  ),
                  child: Align(
                    alignment: Alignment.center,
                    child: Icon(
                      [
                        Icons.flight,
                        Icons.air,
                        Icons.local_shipping,
                        Icons.map,
                        Icons.history,
                        Icons.radar,
                        Icons.blur_circular,
                        Icons.explore,
                        Icons.travel_explore,
                        Icons.emergency,
                        Icons.hub,
                        Icons.wb_sunny,
                      ][i],
                      color: paper,
                      size: 34,
                    ),
                  ),
                ),
                Positioned.fill(
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [Colors.black26, ink.withAlpha(235)],
                      ),
                    ),
                  ),
                ),
                at(12, 8, txt(num2(i), 18, color: gold)),
                at(12, 79, txt(story[i]['title'], 18)),
                if (i > cleared)
                  at(
                    179,
                    9,
                    const Icon(Icons.lock_outline, color: paper, size: 18),
                  ),
                if (i < cleared)
                  at(
                    137,
                    9,
                    Row(
                      children: List.generate(
                        save['star$i'] ?? 1,
                        (_) => const Icon(Icons.star, color: gold, size: 18),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
  ];
  List<Widget> hangar() => [
    heading('HANGAR'),
    at(
      419,
      64,
      GestureDetector(
        behavior: HitTestBehavior.opaque,
        onHorizontalDragUpdate: (d) =>
            setState(() => spin += d.delta.dx * .012),
        child: const SizedBox(width: 510, height: 296),
      ),
    ),
    at(580, 355, txt('DRAG TO ROTATE', 15, spacing: 3)),
    at(
      710,
      24,
      button(
        'ORBIT PRACTICE',
        () {
          chapter = 0;
          flight = Flight(chapter, rank, mods.cast<int>().toSet(), free: true)
            ..orbit();
          screen = 'play';
        },
        icon: Icons.public,
        w: 215,
      ),
    ),
    at(55, 111, txt(fleet[view].toUpperCase(), 46, spacing: 2)),
    at(
      55,
      176,
      txt(
        'HULL   ${100 + 20 * view}      ENERGY   ${100 + 15 * view}     SLOTS   ${1 + view}',
        17,
        color: gold,
        spacing: 1,
      ),
    ),
    at(
      55,
      212,
      txt(
        'REFIT  /  $credits CREDITS  •  ${mods.length} OF $slots FITTED',
        16,
        spacing: 1,
      ),
    ),
    for (int i = 0; i < 5; i++)
      at(
        55,
        244 + i * 42,
        button(
          '${upgrades[i]}   ${['+20 HP', '+15 EN', '+TURN', '−10 EN', '+RANGE'][i]}   /   ${mods.contains(i)
              ? 'REMOVE'
              : owned.contains(i)
              ? 'FIT'
              : '1 CR'}',
          () {
            if (!owned.contains(i) && credits > 0) owned.add(i);
            if (mods.contains(i)) {
              mods.remove(i);
            } else if (owned.contains(i) && mods.length < slots) {
              mods.add(i);
            }
            persist();
          },
          active:
              view == frame &&
              (mods.contains(i) ||
                  (mods.length < slots && (owned.contains(i) || credits > 0))),
          primary: view == frame && mods.contains(i),
          w: 285,
          h: 36,
        ),
      ),
    at(
      495,
      390,
      Row(
        children: [
          for (int i = 0; i < 3; i++)
            button(
              fleet[i].toUpperCase(),
              () => view = i,
              icon: i > frame ? Icons.lock_outline : null,
              w: 145,
              primary: i == view,
            ),
        ],
      ),
    ),
  ];
  List<Widget> settings() => [
    heading('FLIGHT SETTINGS'),
    for (final (i, entry) in [
      'guide',
      'motion',
      'left',
      'large',
      'haptic',
      'sensitive',
    ].indexed)
      at(
        50,
        98 + i * 56,
        button(
          '${['Guide & forecast', 'Motion effects', 'Left-handed', 'Large subtitles', 'Haptics', 'High sensitivity'][i]}     /     ${(save[entry] ?? i < 2) ? 'ON' : 'OFF'}',
          () {
            save[entry] = !(save[entry] ?? i < 2);
            persist();
          },
          w: 303,
        ),
      ),
    at(411, 100, txt('FLIGHT SCHOOL', 22, color: gold, spacing: 2)),
    at(
      411,
      146,
      txt(
        'Tap a marker to steer toward it. Tap open space\nto plot a detour. Drag the stick for manual thrust.\nRelease to coast, or hold brake to slow down.\n\nWASD    Steer        B    Brake        Space    Boost\nE    Link        F    Pulse        Esc    Pause\n\nGold dots guide you to the target. Cyan dots\npredict a coast from rank 2. At rank 3, brake\nand steer together to drift.',
        19,
        h: 1.37,
      ),
    ),
  ];
  List<Widget> briefing() {
    final lines = script['lines'] as List;

    final locked = chapter > cleared;
    return [
      const Positioned.fill(
        child: DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [Colors.black54, Colors.transparent, ink],
              stops: [0, .42, .81],
            ),
          ),
        ),
      ),
      heading('M${num2(chapter)}    /    ${script['title'].toUpperCase()}'),
      if (line < 0) ...[
        at(
          52,
          311,
          txt(
            script['setting'].split('|')[1].trim().toUpperCase(),
            17,
            color: gold,
            spacing: 2,
          ),
        ),
        at(52, 349, SizedBox(width: 630, child: txt(script['Objective'], 25))),
        at(
          52,
          422,
          txt(
            locked
                ? 'Clear the previous flight to unlock this route.'
                : 'Tap a waypoint to fly  •  Drag to steer  •  Release to coast',
            17,
          ),
        ),
        at(
          723,
          326,
          button('STORY', () => line = 0, icon: Icons.menu_book_outlined),
        ),
        at(
          723,
          388,
          button(
            locked ? 'LOCKED' : 'LAUNCH',
            () => start(),
            primary: !locked,
            active: !locked,
            icon: locked ? Icons.lock_outline : Icons.play_arrow,
          ),
        ),
      ] else ...[
        at(98, 348, const Icon(Icons.graphic_eq, size: 58, color: gold)),
        at(
          195,
          318,
          txt(
            '${lines[line][0]}    /    ${line + 1} OF ${lines.length}',
            16,
            spacing: 1.6,
            color: gold,
          ),
        ),
        at(
          195,
          350,
          SizedBox(
            width: 505,
            child: txt(lines[line][1], save['large'] == true ? 27 : 23),
          ),
        ),
        at(726, 320, button('SKIP', () => line = -1)),
        at(
          726,
          386,
          button(line == lines.length - 1 ? 'BRIEFING' : 'NEXT', () {
            if (++line == lines.length) line = -1;
          }, primary: true),
        ),
      ],
    ];
  }

  Widget control(
    String name,
    IconData icon,
    void Function(bool) press, {
    bool primary = false,
  }) {
    return Listener(
      onPointerDown: (_) {
        if (save['haptic'] == true) HapticFeedback.selectionClick();
        press(true);
      },
      onPointerCancel: (_) => press(false),
      onPointerUp: (_) => press(false),
      child: Container(
        width: 67,
        height: 67,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: primary ? gold : ink.withAlpha(194),
          border: Border.all(
            color: primary ? gold : Colors.white60,
            width: 1.6,
          ),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 25, color: primary ? ink : paper),
            txt(name, 13, spacing: .6, color: primary ? ink : paper),
          ],
        ),
      ),
    );
  }

  Widget radio(Flight f) {
    final lines = script['lines'] as List;
    final line =
        lines[(f.step * lines.length / routes[chapter].length).floor()] as List;
    String who = line.first.split(' /')[0], msg = line.last;
    if (f.goal == 'Distress') {
      who = 'TARO';
      msg = 'Basin-4. Two aboard. We’ve lost power.';
    }
    if (f.goal == 'Record I') {
      who = 'VERRIN';
      msg = '02:14. The gate is still pending.';
    }
    if (f.goal == 'Record III') {
      who = 'CAEL';
      msg = '02:19. The archive reads final.';
    }
    return panel(
      Row(
        children: [
          const SizedBox(
            width: 58,
            child: Icon(Icons.graphic_eq, size: 34, color: ice),
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                txt(who, 13, color: gold, spacing: 1.5),
                SizedBox(
                  height: 37,
                  child: FittedBox(
                    alignment: Alignment.centerLeft,
                    fit: BoxFit.scaleDown,
                    child: SizedBox(
                      width: 286,
                      child: txt(msg, save['large'] == true ? 19 : 16),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      363,
      61,
    );
  }

  List<Widget> hud(Flight f) {
    final left = save['left'] == true;
    final origin = left ? 843.0 : 117.0;
    double mirror(double x) => left ? 893 - x : x;
    void steer(Offset p) {
      final d =
          (p - const Offset(64, 64)) / (save['sensitive'] == true ? 27 : 48);
      f.stick = d.distance > 1 ? unit(d) : d;
      f.destination = null;
    }

    final hint = f.free
        ? 'Coast  /  Steer  /  Boost'
        : f.guardian && f.dangerAlive
        ? 'Hold pulse within 285 m'
        : f.choosing && !f.near
        ? (chapter == 9 ? 'Select a pickup lane' : 'Choose a departure beacon')
        : !f.near
        ? 'Tap the marker or steer'
        : !f.convoyReady
        ? 'Wait for Atlas'
        : !f.safe
        ? 'Hold brake below ${f.limit.round()}'
        : !f.aligned
        ? 'Face the gate'
        : !f.open
        ? 'Hold position'
        : f.rescue || f.scan
        ? 'Hold LINK'
        : 'Approach';
    return [
      Positioned.fill(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (d) {
            final p = d.localPosition;
            if (f.choosing) {
              for (final (i, point) in f.options.indexed) {
                if ((point - p).distance < 52) {
                  f.select(i);
                  return;
                }
              }
            }
            f.destination = !f.free && (p - f.target).distance < 60
                ? f.target
                : p;
          },
        ),
      ),
      if (!f.free && f.age < 3.6 && !f.near)
        at(299, 411, IgnorePointer(child: radio(f))),
      at(
        18,
        10,
        panel(
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              for (final (s, v, c) in [
                ('HULL', f.hp / f.maxHp, gold),
                ('CELL', f.energy / f.cap, ice),
              ])
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    SizedBox(
                      width: 42,
                      child: txt(s, 13, color: c, spacing: 1),
                    ),
                    SizedBox(
                      width: 109,
                      child: LinearProgressIndicator(
                        value: v,
                        color: c,
                        backgroundColor: Colors.white24,
                        minHeight: 5,
                      ),
                    ),
                  ],
                ),
            ],
          ),
          180,
          46,
        ),
      ),
      at(
        225,
        10,
        panel(
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              txt(
                f.free
                    ? f.goal
                    : 'M${num2(chapter)}    /    ${f.step + 1} OF ${routes[chapter].length}    •    ${f.goal.toUpperCase()}',
                16,
                color: gold,
                spacing: 1,
              ),
              txt(hint, 16),
            ],
          ),
          320,
          52,
        ),
      ),
      at(
        561,
        10,
        panel(
          txt(
            '${f.vel.distance.round()} m/s  •  ${f.safe ? 'SAFE' : 'FAST'}${f.gate ? (f.open ? '   + FINAL' : '   - PENDING') : ''}',
            16,
            color: f.safe ? ice : alarm,
          ),
          245,
          46,
        ),
      ),
      at(889, 10, button('', pause, icon: Icons.pause, w: 51)),
      if (f.goal == 'Distress')
        at(
          695,
          75,
          button('STAY WITH ATLAS', () {
            f.advance();
            check();
          }),
        ),
      at(
        origin - 64,
        315,
        Listener(
          behavior: HitTestBehavior.opaque,
          onPointerDown: (e) => steer(e.localPosition),
          onPointerMove: (e) => steer(e.localPosition),
          onPointerUp: (_) => f.stick = Offset.zero,
          onPointerCancel: (_) => f.stick = Offset.zero,
          child: Container(
            width: 128,
            height: 128,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: ink.withAlpha(118),
              border: Border.all(color: Colors.white54),
            ),
            child: Transform.translate(
              offset: f.stick * 39,
              child: Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white24,
                  border: Border.all(color: paper, width: 2),
                ),
                child: const Icon(Icons.open_with, color: paper, size: 20),
              ),
            ),
          ),
        ),
      ),
      at(
        mirror(783),
        392,
        control('BRAKE', Icons.pause, (v) {
          f.brake = v;
          if (v) f.destination = null;
        }),
      ),
      at(
        mirror(864),
        347,
        control('BOOST', Icons.keyboard_double_arrow_up, (v) {
          if (v) f.boost();
        }, primary: true),
      ),
      if (f.combat)
        at(
          mirror(787),
          310,
          control('PULSE', Icons.electric_bolt, (v) => f.fire = v),
        ),
      if (f.rescue || f.scan)
        at(
          mirror(704),
          359,
          control('LINK', Icons.radar, (v) => f.hold = v, primary: f.near),
        ),
    ];
  }

  List<Widget> modal() {
    final result = screen == 'result',
        lost = screen == 'lost',
        audit = screen == 'compare';
    return [
      const Positioned.fill(child: ColoredBox(color: Colors.black54)),
      at(
        186,
        67,
        panel(
          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              txt(
                'M${num2(chapter)}   /   ${script['title'].toUpperCase()}',
                17,
                color: gold,
                spacing: 2,
              ),
              const SizedBox(height: 14),
              txt(
                result
                    ? unlocks[chapter]
                    : lost
                    ? 'Hull breached'
                    : audit
                    ? 'Which signal did the pilot see?'
                    : 'Flight paused',
                32,
              ),
              const SizedBox(height: 18),
              if (audit) ...[
                txt(
                  compare == 0
                      ? 'Match the live log to departure at 02:14.'
                      : 'A later sample cannot replace the earlier one.',
                  18,
                ),
                const SizedBox(height: 24),
                button('02:14   /   PENDING', finish, w: 230),
                const SizedBox(height: 12),
                button('02:19   /   FINAL', () => compare++, w: 230),
              ] else ...[
                if (result && chapter == 11)
                  txt(
                    'Course set for ${['Sunstone', 'Nocturne', 'Lumen'][flight!.exit]}  •  Verrin & Lira',
                    18,
                  ),
                if (result) ...[
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      3,
                      (i) => Icon(
                        i < save['star$chapter']
                            ? Icons.star
                            : Icons.star_border,
                        color: gold,
                      ),
                    ),
                  ),
                  if (chapter == 2 && flight!.rescued ||
                      chapter == 5 && save['witness'] == true)
                    txt('Basin-4   /   Two aboard. We kept the receipt.', 18),
                ],
                const SizedBox(height: 20),
                button(
                  result
                      ? (chapter == 11 ? 'FREE FLIGHT' : 'NEXT MISSION')
                      : lost
                      ? 'RETRY'
                      : 'RESUME',
                  () {
                    if (result) {
                      if (chapter == 11) {
                        save['sky'] = flight!.exit;
                        persist();
                        start(free: true);
                      } else {
                        brief(chapter + 1);
                      }
                    } else {
                      if (lost) flight!.restart();
                      screen = 'play';
                    }
                  },
                  w: 234,
                  primary: true,
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    if (!result && !lost)
                      button('CHECKPOINT', () {
                        flight!.restart();
                        screen = 'play';
                      }),
                    const SizedBox(width: 8),
                    button('MAIN MENU', home),
                  ],
                ),
              ],
            ],
          ),
          588,
          348,
        ),
      ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final game = [
      'play',
      'pause',
      'lost',
      'compare',
      'result',
    ].contains(screen);
    final f = game ? flight : null;
    final who = line >= 0 && screen == 'brief'
        ? script['lines'][line][0].split(' /')[0]
        : '';
    syncScene(
      jsonEncode({
        'view': screen,
        'mission': chapter,
        'sky': screen == 'home' || screen == 'hangar'
            ? 0
            : f?.free == true
            ? save['sky'] ?? 0
            : script['sky'],
        'frame': view,
        'spin': spin,
        'clock': motion ? time : 0,
        'actor': [
          'VERRIN',
          'JORA',
          'CAEL',
          'LIRA',
          'ASTRONOMER',
          'TARO',
        ].indexOf(who),
        'f': f == null
            ? null
            : {
                'frame': f.frame,
                'x': f.pos.dx,
                'y': f.pos.dy,
                'angle': f.angle,
                'bank': motion ? f.bank : 0,
                'burn': f.burning,
                'boost': f.flash,
                'mx': moonAt(f.t).dx,
                'my': moonAt(f.t).dy,
                'gx': f.target.dx,
                'gy': f.target.dy,
                'gate': !f.free && f.gate,
                'rescue': !f.free && f.rescue,
                'enemy': f.dangerAlive,
                'dx': f.drone.dx,
                'dy': f.drone.dy,
                'escort': !f.free && chapter == 2,
                'ax': f.atlas.dx,
                'ay': f.atlas.dy,
                'heading': (f.target - f.previous).direction,
                'others': [
                  if (f.choosing)
                    for (final (i, p) in f.options.indexed)
                      if (p != f.target) [i, p.dx, p.dy],
                ],
              },
      }),
    );
    final portrait = MediaQuery.sizeOf(context).aspectRatio < 1;
    return ColoredBox(
      color: Colors.transparent,
      child: SafeArea(
        child: Center(
          child: RotatedBox(
            quarterTurns: portrait ? 1 : 0,
            child: FittedBox(
              child: SizedBox(
                width: 960,
                height: 480,
                child: Material(
                  type: MaterialType.transparency,
                  child: Stack(
                    children: [
                      Positioned.fill(
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: game
                                  ? [ink.withAlpha(50), ink.withAlpha(46)]
                                  : [
                                      ink.withAlpha(240),
                                      ink.withAlpha(146),
                                      ink.withAlpha(10),
                                      Colors.transparent,
                                    ],
                              stops: game ? null : [0, .32, .63, 1],
                            ),
                          ),
                        ),
                      ),
                      if (game)
                        Positioned.fill(
                          child: CustomPaint(
                            painter: Space(flight!, time, motion, guide),
                          ),
                        ),
                      if (screen == 'chart' || screen == 'settings')
                        Positioned.fill(
                          child: ColoredBox(color: ink.withAlpha(206)),
                        ),
                      ...switch (screen) {
                        'home' => menu(),
                        'settings' => settings(),
                        'brief' => briefing(),
                        'hangar' => hangar(),
                        'chart' => chart(),
                        'play' => hud(flight!),
                        _ => modal(),
                      },
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
