# v063 · S-9 Vayan rig, full patrol variety and CI cache upgrade

Development branch checkpoint, 31 December 2026. Expected remote parent commit `701d2ec7541b179b923f5f44cbdbc381e653a40e`, parent tree `19a83c76103616c8461b48681d694741eaccf499`, updated `game` tree `dd122e7f6f435019c560f16c4deb64184d3ecb7a`. `main` remains untouched at `687b8a6371f9e8eb2b8a5ee38d6dc60f6037755e`.

## Changes

- **S-9 Vayan — The Skyshackle (`game/src/vayanActor.js`, `game/src/game.js`):** Wired the approved authored GLB (`production/assets/S9_Vayan_Skyshackle_Character_Base_v001/S9_Vayan_Skyshackle_Base.glb`, 527,460 bytes, SHA-256 `e0115e6aff7737499531408eeb2af781d008723c742c921795597a5d39be0dd0`) into `M17 P4` (`skyshackle`). Validates all 15 required bones and `Vayan_Idle_Base_2s`, clones skinned geometries and skeletons independently per spawn, drives smooth `MagRing_A` / `MagRing_B` rotation from rest quaternions (suppressing duplicate procedural torus rings while preserving the cyan magnetic `PointLight`), tracks the chest `Core` socket, skips duplicate procedural armour plates, disposes skeletons cleanly, and falls back to `buildBrute(true)` on missing/corrupt files.
- **Full patrol variety (`game/src/patrols.js`):** Extended distinct, deterministic patrol rosters from 7 chapters to all **15** ground-combat chapters (`M01`–`M18`: added `M02`, `M06`, `M08`, `M09`, `M10`, `M12`, `M17`, `M18`), preserving existing `M01`, `M03`, `M04`, `M05`, `M07`, `M13`, `M14` assignments and keeping the `M01` tutorial guard un-roled. Every chapter now has a unique role signature.
- **Build & shipping parity (`tools/build-game.mjs`, `tools/smoke-native-geography-shipping.mjs`):** Packages `S9_Vayan_Skyshackle_Base.glb` into `game/dist/` (now 128 files) and verifies byte-for-byte parity against its production source.
- **CI/CD cleanup (`.github/workflows/build-game.yml`, `tools/ci/build-game.yml`, `.github/workflows/qa-apk.yml`):** Upgraded `actions/cache@v4` → `actions/cache@v5` (Node 24 native) to eliminate the Node 20 deprecation warning while keeping both `build-game.yml` files byte-identical, and added Gradle/wrapper caching (`actions/cache@v5`) to `qa-apk.yml`. `Public branch APK` remains gated strictly to `refs/heads/main`.
- **Tests (`game/test/vayan-actor.test.mjs`, `game/test/encounter-variety.test.mjs`, `package.json`):** Added SHA-256, bone/clip, isolation, 30/60/120 Hz animation, disposal, and fallback checks for S-9 Vayan; expanded patrol assertion to all 15 ground-combat chapters; registered `vayan-actor.test.mjs` in `test:candidate`.

## Verification

- **Baseline hosted CI at `701d2ec`:** Both GitHub Actions runs succeeded before edits — `Build game + APK` (`52976148495`, `web` + `apk` success; one Node 20 deprecation warning on `actions/cache@v4`) and `Shattered Orbit QA · development · build 4` (`52976148601`, `success`).
- **Pre-fix stray-line catch:** An initial Chromium smoke run caught a stray trailing `ch(...)` line in `game/src/game.js` (`ReferenceError` at startup) that skipped `loadVayan()`. Removed the stray line, wired `loadVayan()` beside `loadSentinels()` in `boot()`, rebuilt `game/dist`, and reran verification.
- **Local automated suites:**
  - `npm run test:candidate` (pre-cleanup of stray line): **1,066 / 1,066 passed**, 0 failed, 0 skipped. Post-fix full `test:candidate` executes automatically in GitHub Actions `web` job.
  - Post-fix targeted run (`visual-boot-contract`, `startup-failure`, `android-launch-profile`, `android-launch-built`, `vayan-actor`, `encounter-variety`): **20 / 20 passed**.
  - Post-fix `npm run test:shipping-geography`: **11 / 11 passed** (including byte-for-byte `S9_Vayan_Skyshackle_Base.glb`).
  - Post-fix `npm run test:android-launch-built`: **1 / 1 passed** (`bundleSHA256: e941ef9ad7f0f252150e3361f36d4d6a51c4e186c3328d65c8e8100735a79ad0`, QA zero save reads).
  - Workflow YAML parity (`diff -q .github/workflows/build-game.yml tools/ci/build-game.yml`) and Ruby YAML parse passed.
- **Chromium SwiftShader capture (`1280×720`, `?qaMissionSelect=1&debug=1`, 0 console/page errors, empty `localStorage`):**
  - `M17 P04 · S-9 VAYAN — THE SKYSHACKLE`: `GET /S9_Vayan_Skyshackle_Base.glb 200`, live scene contains `["Boss:S-9 Vayan"]`, authored burgundy/iron/gold armor, glowing chest core, ivory mask/halo, and spinning cyan magnetic rings verified visually without duplicate torus geometry.
  - `M17 P01 · WAVE`: live scene spawned `["Patrol:fork","Patrol:dart","Patrol:anchor","Patrol:fork","Patrol:dart","Patrol:anchor"]`.
  - `M18 P01 · WAVE`: live scene spawned `["Patrol:anchor","Patrol:fork","Patrol:sail","Patrol:anchor","Patrol:fork","Patrol:sail"]`.

## Remaining work

- Physical Android device install, touch/controller timing, thermal/frame-time measurements, and full 49-phase uninterrupted human campaign playthrough remain **unverified** (no device access in this environment).
- Queued `M01` physical boarding/docking integration, boss/late-wave balance tuning, and `M12`/`M18` canon naming (`THE HOLLOW WARDEN` retained for exact string assertions in existing tests) remain open pending maintainer review.
- Hosted post-push `Build game + APK` and `Android QA APK` results on `development` are verified separately after pushing.
