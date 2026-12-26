# Orbital Frontier 3D · Shattered Orbit

A PS2-era (2009-style) **third-person 3D action game**: you run, jump, jetpack and dash
behind scout pilot **Verrin** across the Sunstone terraces, the Nocturne archive and the
Lumen Sky crystal platforms — blaster in hand — through a **12-mission story campaign**
with cutscenes, lock-on shooting, pulse-cannon strikes, boss Wardens, salvage credits
and permanent upgrades. Think chunky low-poly 3D, over-the-shoulder aiming, radar,
combo counters and letterboxed dialogue: that whole generation, rebuilt as a modern
web game with zero external assets (every mesh, sound and texture is generated in code
or comes from this repo's own Blender models).

![Orbital Frontier 3D title](docs/home.png) *(legacy flight-game screenshot; the new action game is in `game/`)*

## Play it

```sh
npm ci            # three.js + esbuild
npm run serve:game   # builds game/dist and serves on http://127.0.0.1:8040
```

Open the printed address in a WebGL2 browser. For a production bundle only:

```sh
npm run build:game   # -> game/dist (index.html, bundle.js, style.css, frontier.glb, barlow.ttf)
npm run test:game    # pure-logic tests for campaign data, upgrades and ranks
```

The game is fully self-contained in `game/dist` — serve that folder from any static
host and it runs offline. Progress (unlocked missions, credits, upgrades, ranks,
settings) saves to `localStorage`.

## Controls

| Action | Keyboard + mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD (camera-relative) | Left stick | Left virtual stick |
| Camera | Mouse (click game to lock); hold RMB-drag works too | Right stick | Drag right side |
| Fire blaster | LMB | RT | FIRE |
| Aim (shoulder cam) | RMB | LT | AIM (toggle) |
| Jump / jetpack boost | Space, Space again mid-air | A | JUMP |
| Dash (i-frames) | Shift | B | DASH |
| Lock-on | Q / Tab / middle-click | LB | LOCK |
| Melee strike | E | X | MELEE |
| Pulse cannon | Hold F, release to fire | Hold Y | Hold PULSE |
| Pause | Esc / P | Start | ❚❚ button |

Combat tips: lock-on glues the reticle and your shots home in; aim for glowing cores
(walkers, brutes, bosses) for 2× damage; dash *through* enemy fire — you're
untouchable mid-dash; red barrels explode and chain; smash crates for credits.

## The campaign

12 operations adapted from the original *Hollow Gate* story (`assets/story.json`):
escape the observatory, escort Atlas, defend relays and shelters, rescue terrace
crews, and face the Relay Warden, Gate Sentinel, Cael's Warden Prime and finally the
**Hollow Warden**. Each mission has an intro/outro cutscene, multi-objective phases
(waves, reaches, relay/shelter defences, rescues, boss fights), radio chatter, a
rank (C/B/A/S) and salvage-credit rewards. Between missions, spend credits in the
**Hangar** on six permanent upgrade tracks (blaster power, plating, jetpack cells,
pulse cannon, servo legs, salvage magnet).

Enemies: **Patrol Drones** (hover-strafe gun-eyes), **Rift Walkers** (quadruped
gun-beasts that lunge), **Sentry Turrets** (burst-fire), and **Warden brutes/bosses**
(slam shockwaves, telegraphed charges you can bait into a stun, boss-only cannon
barrages, enrage phases).

## Android APK

The Android shell in `mobile/` is a thin WebView host (secure local origin, no
network) that now serves the new game from `game/dist`.

- **CI (one-time):** copy `tools/ci/build-game.yml` to `.github/workflows/build-game.yml`
  and push — the **Build game + APK** Action then uploads `orbital-frontier-3d-apk`
  (debug APK) and `orbital-frontier-3d-web` artifacts on every push.
- **Locally:** `npm run build:game`, then with JDK 17 + Android SDK 35:
  `cd mobile && ./gradlew assembleDebug` → `mobile/app/build/outputs/apk/debug/app-debug.apk`.

Touch controls (stick, camera drag, FIRE/AIM/JUMP/DASH/MELEE/PULSE/LOCK) appear
automatically on touch devices. The APK bundles the whole game (~4 MB) — no downloads.

## Settings worth knowing

Pause menu → Settings: master/music volume, camera sensitivity, invert Y, screen
shake, shadows, CRT scanlines, and **PS2 MODE** (chunky pixel ratio + soft shadows,
for period-authentic chunk). M mutes.

## How it's built

- `game/src/game.js` — renderer, third-person camera, combat, enemy AI, missions, HUD, menus, saves.
- `game/src/hero.js`, `game/src/enemies.js` — articulated low-poly models with procedural animation (run cycles, jetpack, melee swings, boss telegraphs…).
- `game/src/world.js` — three districts, sky/fog/planet, canvas-generated PS2-style textures, colliders, terraces, breakable crates, explosive barrels; reuses this repo's Blender GLB (`web/frontier.glb`) for district skylines, parked ships, the gate landmark and the moon.
- `game/src/effects.js` — pooled particles, energy bolts, shockwaves, slash arcs.
- `game/src/audio.js` — 100% synthesized WebAudio SFX and a mood-aware synth soundtrack; no audio files.
- `game/src/story.js` / `tuning.js` — the 12-mission campaign and pure game math (logic-tested).
- `game/src/input.js` — keyboard/mouse, gamepad and touch through one poll API.
- `tools/build-game.mjs` bundles everything with esbuild into `game/dist/`.

Performance: object pooling everywhere (bolts, particles, damage numbers), one
shadow-casting light, capped pixel ratio — comfortably 60 fps on modest hardware.

## Legacy: the original flight prototype

Before *Shattered Orbit*, this repo was an orthographic 2D-plane orbital flight game
(Flutter UI + Three.js scene, `lib/`, `scene/renderer.js`, Blender models in
`tools/models.py`). That prototype is preserved unchanged for reference; the new
action game supersedes it as the playable experience. The Flutter build
(`npm run build`) still targets the old flight game and is not needed for *Shattered
Orbit*. Story assets (`assets/story.json`), characters and districts carry over.

Three.js license: `web/THREE-LICENSE.txt`. Fonts: `assets/` (Barlow, Roboto — OFL).
All characters, names and art are original to this project; the game is
*inspired by* the PS2-era action style, not affiliated with any existing franchise.
