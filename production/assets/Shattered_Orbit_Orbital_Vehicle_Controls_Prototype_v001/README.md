# Shattered Orbit / orbital vehicle controls prototype v001
Isolated **fictional arcade game** state and browser demo, not integrated into the game repository or APK. Original three verified v001 vehicle GLBs are included; imported Three.js r180 MIT license and minimal files included locally (no CDN). Meridian road dimensions from environment manifest: total 7.2m nominal 3.6m lanes, 8m straight sections, R24m 15° curve segments, deck top 0.36m. This demo makes its own simple strip road along a continuous path with those dimensions, not the production scene.

## Launch demo
1. Extract archive.
2. From extracted folder, run `python -m http.server 8000 --bind 127.0.0.1` (or any local static server).
3. Open `http://127.0.0.1:8000/` in a WebGL-capable browser. Desktop keyboard, on-screen touch buttons, standard Gamepad API. Landscape intended.
4. Choose M08 bike, M10 rover or M13 car. W / up or touch ▲ to accelerate, S / down / ■ brake, A/D / arrow steer, Space or DRIFT for car slip. Brake overrides accelerator. Bike leans with steering; rover has stronger braking and a lower speed. Reduced motion removes visual lean/slip without changing simulated progress.
5. At fork choose left/right explicitly, or leave Auto (nearest lane). Explicit wrong-lane crossing recovers to last valid checkpoint. Off-track returns to last checkpoint. Continue by pressing accelerate. Rover low-speed CP3 approach earns optional rescue reward; failure never traps the player. Complete route or reset. No weapons or combat.
6. Scene is a simple isolated 7.2m track fragment, not the production world, renderer or APK. No vehicle suspension physics, free-world collisions, actual passenger boarding, characters or production track obstacles.

## Implementation / handoff
- vehicle-controls.mjs: pure no-dependency deterministic fixed 120Hz simulation, virtual lateral arcade lane handling, bounded input, no reverse across checkpoint, recovery state/checkpoint ordering/branch choices, scores, optional rescue, reduced motion state and pause/release. dt > 0.1s capped; no claim of real vehicle physics.
- vehicle-visual.mjs: actual shared GLTFLoader scene asset binding for 15 named spin/steering pivots, rest transforms restored on reset. Uses v001 visual GLB names; not vehicle physics.
- demo.mjs and index.html: original isolated WebGL test UI, keyboard/touch/controller inputs; pointer cancel/lost capture, keyboard auto-repeat guard, blur, visibility pause, gamepad neutral gate after pause/recovery, mode switching. No Android device test.
- vehicle-controls.test.mjs: deterministic 30 vs 60 fps equality (progress, speed, lateral, steering, elapsed), distinct handling, missed branch then alternate branch completion, automatic off-track recovery, low-speed rescue reward once, pause/resume, invalid input, latched input release, controller disconnect, reduced motion, frozen completion time and continuous track geometry. PASS.
- visual-pivots.test.mjs: actual Three.js GLTFLoader parsing all 3 supplied GLBs, all 15 required steering/spin pivots moved by shared visual binding after simulation and restored on reset. PASS.
- browser smoke script included for next machine. BLOCKED locally because no Chromium executable was present (installed wrapper's binary absent). No real WebGL browser execution, direct touch interaction smoke, screenshot or measured FPS claimed. Node JS syntax check passed. Use Playwright plus a valid Chromium executable to run `CHROMIUM_PATH=/path/to/chromium node smoke-browser.mjs`. It starts a loopback server, loads all three models, checks real key + pointer-cancel input, pause and recover, and captures screenshots. Until this script and actual Android smoke succeed, treat the demo UI and inputs as unverified in browser.
- Vehicle asset manifest included under assets; full source Blender archive is separate.

Run verified tests with Node 20+: `node vehicle-controls.test.mjs && node visual-pivots.test.mjs`. Both JSON reports included. Browser availability status in qa/browser_status.json. Do not merge into game before integration/feature tests and Android device acceptance.
