# v063 · Bulk systems upgrade (procgen, navigation AI, physics tuning, adaptive audio) & local Android QA APK

Development branch checkpoint, 31 December 2026. Expected remote parent commit `8d43795f57f6e5ea3081ed7773155376282ece61`, parent tree `ecaeb95a2e70d4d01be54751c70902951ad49baf`, updated `game` tree `6fa23aa4c1956ac9d30c737a6569add4cc37b86b`. `main` remains untouched at `687b8a6371f9e8eb2b8a5ee38d6dc60f6037755e`.

## Changes

- **Deterministic procedural utilities (`game/src/procgen.js`):** Added `SplitMix64` (exact 64-bit `BigInt`, pinned to canonical reference vectors `0xE220A8397B1DCDAFn`, `0x6E789E6AA1B965F4n`, `0x06C45D188009454Fn`, unbiased `below(n)`, `float()`, `range()`, `fork(label)`), FNV-1a 64-bit `childSeed(parentSeed, label)`, `weightedPick(rng, table)`, no-immediate-repeat `ShuffleBag`, and `validateArenaLayout(nav, spawn, targets, agentR)`.
- **Navigation AI hardening (`game/src/nav.js`, `game/src/game.js`):** Added lazy connected-component region caching (`_regionCache`, cleared on `invalidate()`), `_buildRegions(agentR)`, `regionOf(i, j, agentR)`, `isReachable(sx, sz, tx, tz, agentR)`, and an O(1) cross-region pre-check in `findPath()` before allocating A* arrays so walled-off goals never exhaust 2,600 expansions. In `navSteerDir()`, added a per-frame A* planning budget (`_navBudgetLeft = 3`), dynamic waypoint arrival radius (`Math.max(1.6, (e.speed || 3) * dt * 2.5)`), and `1.8 s` stuck-progress recovery.
- **Physics tuning (`game/src/physics.js`, `game/src/effects.js`, `game/src/game.js`):** Exported `FIXED_DT = 1 / 120`, symmetric collision layer matrix (`LAYERS`, `LAYER_MASKS`, `canCollide`), continuous `sweptSlabCheck(y0, vy, dt, radius, slabY, slabHalfThick)`, and accumulator-clamped `stepBodyFixed(b, dt, floorY, fixedDt)` (max 8 ticks/call). Extracted `_integrateSubstep` shared with `stepBody`. `Effects.update(dt, onMove, groundFn)` now samples terrain height via `world.groundHeight(x, z, 999)` so debris bounces on actual terrain rather than flat `y = 0`.
- **Adaptive audio & lifecycle (`game/src/audio.js`, `game/src/game.js`):** Replaced raw random SFX jitter with `ShuffleBag` pitch (`0.94–1.06`) and gain (`0.87–1.12`) variation across combat/movement SFX (`shoot`, `enemyShoot`, `hit`, `melee`/`sword`, `jump`, `jet`, `dash`, `land`, `step`). Added `setIntensity(level)` (clamped with `0.04` hysteresis), `suspend()`, `resume()`, `getMixSnapshot()`, guarded `init()` resume when explicitly suspended, cleared stale `musicTimer` in `startMusic()`, and wired an adaptive vertical combat layer (highpass percussion and sub-sine pulse, zero `square` waves) plus `visibilitychange` suspend/resume and live combat intensity feeding in `frame()`.
- **Regression tests (`game/test/systems-upgrade.test.mjs`, `package.json`):** Registered 8 new tests in `test:candidate` covering `SplitMix64` reference vectors & stream isolation, `ShuffleBag` 200-draw non-repeat, 200-seed arena connectivity sweep, `GridNav` O(1) region rejection & `invalidate()` reopening, exact raw A* vs Dijkstra admissibility across 60 seeded grids (plus smoothed string-pull bound), symmetric collision layer matrix & `sweptSlabCheck` anti-tunneling (`80 m/s` vs `0.1 m` slab at 30 Hz), `stepBodyFixed` 30/60/120 Hz parity with sleep & NaN healing, and `GameAudio` intensity hysteresis / slider-safe ducking / `suspend`/`resume` / single-timer `startMusic`.

## Verification

- **Prior hosted CI at `8d43795`:** Both workflows succeeded with 0 warnings/annotations — `Build game + APK` (`52984937524`: `web` + `apk` success; `Public branch APK` skipped on `development`) and `Shattered Orbit QA · development · build 5` (`52984937615`: `success`).
- **Local automated suites (verified):**
  - `node game/test/logic.test.mjs`: passed.
  - `node --test game/test/systems-upgrade.test.mjs game/test/encounter-variety.test.mjs game/test/vayan-actor.test.mjs`: **19 / 19 passed** (8/8 `systems-upgrade`, 9/9 `encounter-variety`, 2/2 `vayan-actor`).
  - `npm run build:game`: succeeded (**128 files**, `bundleSHA256: f15626c283fe5f91f1d9f84576bf4842e0071b54b4778666430c438e1708f663`).
  - `npm run test:shipping-geography`: **11 / 11 passed**.
  - `npm run test:android-launch-built`: **1 / 1 passed** (QA zero save reads).
  - `npm run test:candidate`: **1,074 / 1,074 passed**, 0 failed, 0 skipped.
  - `git diff --check` and byte-identical workflow parity (`diff -q .github/workflows/build-game.yml tools/ci/build-game.yml`) passed.
- **Local Android QA APK (verified):**
  - `./gradlew :app:assembleStockQa --no-daemon` (using temporary GCS Maven Central mirror init script due to `repo.maven.apache.org` throttling; init script deleted immediately after build): `BUILD SUCCESSFUL in 33s`.
  - `apksigner verify`: APK Signature Scheme v2 verified (`1` signer).
  - `zipalign -c 4`: OK.
  - `aapt dump badging`: `package: name='io.orbital.frontier.qa' versionCode='7' versionName='0.7.0-qa' sdkVersion:'26' targetSdkVersion:'35'`.
  - `python3 tools/ci/verify-qa.py`: `QA selector present. All 128 web files match.`
  - Artifact: `64,969,084` bytes, SHA-256 `b320da8c17ba7273f19d5e4b8185ee077f39322057709cc37cd0902b0cb0d4d5`.
- **Headless Chromium SwiftShader smoke (verified):** `1280×720`, `?qaMissionSelect=1&debug=1`, `#btnContinue` → `#btnStartMission` + simulated `visibilitychange` hidden/visible: `has_scene=True`, `localStorage=0`, `errors=0`.

## Tooling & environment limits

- **Android CLI / device status (untested on hardware):** `ANDROID_HOME=/opt/android-sdk` provides `adb`, `apksigner`, `zipalign`, `platforms;android-34/35/36`, `build-tools;33.0.2/34.0.0/35.0.0`, and `cmdline-tools/latest`. Neither the standalone `android` CLI binary nor `emulator` is installed, `/dev/kvm` is absent (no hardware-accelerated AVDs), and `adb devices -l` lists 0 attached devices.
- **Audio listening:** Mix, hysteresis, ducking, `suspend`/`resume`, and single-timer scheduling are verified programmatically in Node; subjective phone speaker/headphone listening QA remains **untested**.

## Remaining work

- Physical Android install, touch/controller timing, thermal/frame-time measurements, speaker/headphone audio listening QA, and full 49-phase uninterrupted human campaign playthrough remain **unverified**.
- Queued `M01` physical boarding/docking integration, boss/late-wave balance tuning, and `M12`/`M18` canon naming remain open pending maintainer review.
- Hosted post-push `Build game + APK` and `Android QA APK` results on `development` are verified separately after pushing.
