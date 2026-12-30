# Shattered Orbit development verification

The APK was built from `29c2f0385d8812abf7e1da0d307e109d74567195` with game tree `d7967071cf8f09c8d6e4594d58f5285622908226`. The last test-only commit is `4b24ebc9e76bd3be43081f1add1e8dfc440a6785`, game tree `2269910b0d90f45d745b8795236bb21a85e20cf2`. All runtime, assets and packaging inputs match the build. The starting main revision was `e1c82095a52bca4182a3818779bf01fce3c5c967`. This checkpoint changes documentation only. The candidate is local. No GitHub build, merge, public release or deployment is claimed.

## What changed

The [mission review](v063-later-routes-01.md) covers M07, M09, M11, M12, M13, M14 and M17. Ordinary entry requests all 18 native maps. The three new standard flights have different paths, scenery and win conditions. M09 silences weapons in the lunar flight simulation while retaining the shared escort input path and boost. It does not replace the separate quiet discovery or change the legacy ground fallback. The portrait flight HUD separates bearings, hints and touch controls. Earlier changes on this branch cover Dock Three and Block / Skills.

The M14 archivist can now keep up with sustained forward movement on the upper catwalk. Numeric floor heights no longer trigger full visual raycasts on every step. In the relay, a direct route from North Echo to Relay Listener crossed the west launch pad at (−18, 0). The old marker led the test pilot back toward a wall after the first sync. The marker now leads around the pad. It grants no credit and adds no required interaction. The authored pad, original timing windows, choice, and three actual listening positions remain. At the final station the pilot must have a resolved story choice. A premature sync originally had no effect. The hint now explains the choice and timer until the relay can be confirmed. The choice panel now clears the minimum objective width and the left safe area.

## Evidence

M12 reached Mission Complete from QA phase one at 520×320. The pilot walked to the west, east and north conduits, confirmed the upper control, operated the three sluices, completed Jora and Taro’s farewell and departed. The result showed B rank, zero KOs and 750 temporary credits. After the optional adapter closes, the diagnostic mode reverts to the legacy boss phase type. The interaction log confirms the peaceful path. No boss was fought.

M14 reached the Choir Warden from QA phase one at 520×320. The pilot assisted the worker, walked to safety, descended the ramp and confirmed the relay. Three timed syncs and the return worked both with an explicit Broadcast choice and with the original default timer. Both runs showed 180 temporary credits at phase three. The initial direct route stalled on the pad. A second attempt used the detour but pressed sync before the decision. The final browser pass showed the wait hint, the timer resolving Broadcast and then the working sync prompt. The boss fight and the Archive branch still need browser playthroughs. Storage was empty in the successful runs. The M12 and deliberate M14 runs used 3dace24. The timer run used the final game tree.

Chromium 156.0.8078.79, SwiftShader, DPR 1. Emulated touch opened temporary QA phases. Synthetic keyboard inputs used the game controls and observed prompts and positions. WebGL frames were sampled with intermediate draws suppressed. No objective calls, teleportation or save injection. Direct entries do not establish campaign completion. The choice panel overlapped the left column in four of eight compiled HTML/CSS layouts. All eight cleared the checked panels after correction, including asymmetric insets. The [earlier flight pass](v063-flight-portrait-01.md) covered nine layouts.

The candidate command began at af5a338. Its final Node block passed 1054/1058 with 4 failures and no skipped or canceled tests. The affected map fixtures expected an ordinary launch to disable geography. The M07 and M08 hosts still held corrupted assets and reported fallback. The M13 host restored a valid asset and loaded the survey station. The M07, M08, M11, M13 and M17 tests now verify corrupt fallback, recovery with the real asset, and explicit opt-out with scene disposal. All 53 focused checks across the five complete test files passed, including all three map failures. The fourth failure was a source pattern requiring adjacent flight and target-label statements. The quiet-sector hooks now run between them. The replacement test executes the actual launch and exit code with a DOM fixture and checks the scope and reset of both classes and the accessible button. All 43 touch, flight and escort rerun checks passed. The relay and HUD changes landed during the candidate run, before its relay test file executed. This was a rolling run plus targeted reruns. A single full pass on the final commit remains a CI check. The final runtime was checked separately with the core game tests including 19 resonance and 29 sector tests, 24 rescue, relay and HUD tests, 7 shipping tests, and 9 QA profile, compiled entry and isolation tests. The earlier focused flight and escort pass covered 41 tests. Counts overlap. The first candidate attempt caught a shared input regression. The corrected pass preserved the shared controls and tested M09 weapons inside its simulator.

All three Android variants passed v2 signature checks, alignment and exact parity with 124 web files, including raw frontier.glb. QA version 0.7.0-qa (7) is 65,633,232 bytes. Use a separate test device or profile when the signing key differs. Preserve existing save data.

| Android package | SHA-256 |
|---|---|
| `io.orbital.frontier` | `73227872306059427256fb4067d35c0900950740d020135af235e368863b8243` |
| `io.orbital.frontier.preview` | `18a58fd6528cc5d239d145b61e3f925a9b13e0468a317f6d416004051afa499c` |
| `io.orbital.frontier.qa` | `3ca6a5da558e8b5457ead2a0f3364351d70db99d2a4cbcfb2f7f298150392060` |

## Reproduce

Run from the repository root with Node, Android SDK 35 and JDK 17.

```sh
npm ci --ignore-scripts
npm run build:game
npm run test:candidate
npm run test:shipping-geography
node --test game/test/android-launch-profile.test.mjs game/test/android-launch-built.test.mjs game/test/qa-console-owner.test.mjs
node --test game/test/m14-worker-rescue.test.mjs game/test/m14-relay-pulse.test.mjs game/test/pause-hud-clearance.test.mjs
(cd mobile && ./gradlew :app:assembleStockDebug :app:assemblePreviewDebug :app:assembleStockQa --no-daemon)
python3 tools/ci/verify-qa.py mobile/app/build/outputs/apk/stock/qa/app-stock-qa.apk
```

For M14 enter the first temporary QA phase. Assist the archivist, lead them north, descend the west ramp and confirm. Follow the west marker around the pad after the first green sync. Synchronize twice more, then return to the listener. For M12 inspect west, east, north and upper control in order before restoring the water.

## Remaining work and merge behavior

Test full missions and checkpoint recovery with physical Android touch. Check M09 rank balance, the M11 Masswright handoff, M13 grav-car sequence and M17 defense through escape. The M02, M08, M10, M15, M16 and M18 mission implementations remain with their owners. M08 was covered by a test-only fixture update. No physical device, hardware frame-time or full human campaign claim.

Pushing development requests web and Android checks and a separate QA artifact. A maintainer merge to main with CI enabled also retains the existing automatic public debug release on success. Review that behavior before merging. Hosted builds and certificates have not been verified for this branch.
