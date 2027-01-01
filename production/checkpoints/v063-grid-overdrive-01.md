# v063 · Grid Overdrive review, fixes, CI registration & main sync

Main and development checkpoint, 1 January 2027. Expected remote parent commit `e4b7233fcd35aef7f7ba4d4c2a37a1cdb8247d1f` (`Update from ML AI Code`), parent tree `6893041f6bec9195d46ca712e9fb7847db173a2f`, updated `game` tree `30600afcfe107ea31f2fc4bf62f566d02386825f`. Prior `main` integration (`6fea231`, runs `53151103204` and `53151103211`) and `e4b7233` (runs `53161380247` and `53161380355`) all succeeded with 0 annotations.

## Changes

- **Opt-in parity & lifecycle (`game/index.html`, `game/src/game.js`):** Added `hidden` by default on `#btnGridOverdrive` and gated it via `show($('btnGridOverdrive'), gridOverdriveEnabled)` so default Explore mode stays unchanged without `?gridOverdrive=1`. Added `input.poll(dt)` and `Escape`/`pause` handling inside `tickGridTrial()`, updated `openPause()` to display `GRID OVERDRIVE — <zone>` (with `typeof` guard for isolated Node VM tests), wired `clearGridTrial()` inside `failMissionToTitle()` (also `typeof`-guarded), fixed restart button creation to fire once per end state and attach to `.menuList` (replacing broken `.menu`), restored `updateTouchVisibility()`, and null-checked label spans on cleanup.
- **Logic & physics fixes (`game/src/gridOverdrive.js`):**
  - Closed the last segment of `makeCircuit()` back to `pts[0]` so lap wrap-around is seamless.
  - Cleared shards out of building footprints (and clamped interactive points inside `GRID_DISTRICT_RADIUS - 8`).
  - Replaced broken `2*ang` movement math in `stepExplore`/`stepCombat`/`stepSide` with world-relative `_moveWorld()` (`moveX` → `+X`, `moveY` → `+Z`).
  - Fixed `stepSide()` instant double-delivery by rotating `dropTargetIdx` across distinct drops (`activeDrop()`), resetting `terminal.delivered` in `reset()`, and tracking `sideActive` accurately.
  - Centered the player inside the arena on `enterZone('combat')`, added `zoneCooldown` (`2.5 s`) and exit nudging in `exitZone()` to prevent instant re-entry loops, wired combat `CUT` (`melee`), `PULSE` (`heavy`), and `WITHDRAW` (`swap`), latched `drop` inputs, and added `1e-12` accumulator epsilon in `step()`.
  - Updated `buildGridWorld()` to dispose all geometries, materials, and `CanvasTexture`s in `dispose()`, move the active drop mesh/marker dynamically, skip redundant `applyZone()` updates, and honor `reducedMotion` for pickup spin and camera follow.
- **Tests & CI (`game/test/grid-overdrive.test.mjs`, `package.json`):** Registered `game/test/grid-overdrive.test.mjs` in `test:candidate` (previously unexecuted in CI), updated the side-mission test to navigate around district blocks via `GridNav` to two distinct drops, and added regressions for circuit wrap closure, shard clearance, world-relative motion, exit cooldowns, combat `CUT`/`PULSE`/`WITHDRAW`, and `reset()`.

## Verification

- **Prior hosted CI (verified):** `origin/development` `b5e2b27` (`53126742910`, `53126742954`), `origin/main` `6fea231` (`53151103204`, `53151103211`), and `origin/main` `e4b7233` (`53161380247`, `53161380355`) all succeeded with 0 annotations.
- **Local automated checks (verified):**
  - `node --test game/test/grid-overdrive.test.mjs game/test/prototype-registry.test.mjs game/test/systems-upgrade.test.mjs`: **21 / 21 passed** (10/10 `grid-overdrive`, 3/3 `prototype-registry`, 8/8 `systems-upgrade`).
  - `node game/test/logic.test.mjs`: passed.
  - Full `npm run test:candidate` (pre-guard): **1,084 / 1,086 passed**; the 2 failures (`m18-nonlethal-host.test.mjs` and `qa-console-owner.test.mjs`) were isolated Node VM sandboxes missing `clearGridTrial`/`gridTrial` globals. Added `typeof` guards matching surrounding repo conventions; post-guard re-run of both tests passed. Full `1,086 / 1,086` executes in hosted CI immediately after push.
  - `npm run build:game`: succeeded (**128 files**, `bundleSHA256: 555ac8cc88c0ee982b258d686ee74812c97ac4c61aed3ec52e27d62b0d972d44`).
  - `npm run test:shipping-geography`: **11 / 11 passed**.
  - `npm run test:android-launch-built`: **1 / 1 passed** (QA zero save reads).
  - `git diff --check` and byte-identical workflow parity (`diff -q .github/workflows/build-game.yml tools/ci/build-game.yml`) passed.
- **Chromium SwiftShader smoke (`1280×720`, verified):**
  - Default `/?debug=1`: `#btnGridOverdrive` hidden (`classList.contains('hidden') === true`), `errors=0`.
  - Opt-in `/?gridOverdrive=1&debug=1`: `#btnGridOverdrive` visible, entered `FREE ROAM` (`SHARDS 14 · SCORE 0`), `KeyW` accepted without errors, `Escape` opened `#pauseMenu` with `GRID OVERDRIVE — FREE ROAM`, `errors=0`.

## Remaining work

- Physical Android install, hardware GPU frame times, thermals, safe-area cutouts, sustained two-thumb touch, real controller feel, and subjective audio listening QA remain **untested**.
- Queued `M01` physical boarding/docking integration, unwired authored GLBs (`production/assets/`), `m15CabinClosure`/`m17Escape` opt-in promotion review, `M12`/`M18` canon naming (`THE HOLLOW WARDEN`), concurrent 18-map load hardening, and full 49-phase uninterrupted human campaign playthrough remain open.
- Post-push hosted `main` and `development` CI results (including `Public branch APK` / `apk-main` and `Shattered-Orbit-QA.apk`) are verified separately after pushing.
