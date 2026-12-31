# Enemy and drone variety

Local development checkpoint, 31 December 2026. The incremental Git bundle starts at main `687b8a6371f9e8eb2b8a5ee38d6dc60f6037755e` and carries the earlier Verrin commits too. The separate patch inside the QA ZIP starts at the previous local development checkpoint.

| Revision | Identifier |
|---|---|
| Previous development | `cd04aa7f1534da62db94048ae0cbb459d475c38f` |
| Previous tree | `f9d12d871a83274adc6ae210bf5deca8c0fabca0` |
| Boss integration | `2a99a38c5db97032aa10902ca490cbf94b8347f9` |
| Tested runtime | `d493969ad8fa26a5764df3e47c36cd9c02b42688` |
| Runtime tree | `4b4874ea7e0cf0d02de5950823cf9b79261bcd6f` |
| Game tree | `1c536aa508d705945f0b33eb4effe4d0751f443d` |
| Shipping check | `e7914ed81af638540b0f37edced4c880d2489de8` |

## What changed

M04 uses the bronze Relay Warden. M07 uses the approved slate and amber variant of the same guardian design. M14 uses the Choir Warden with unfolding shutters. The three original GLBs retain their mechanical skeletons, Idle and Tell clips. Their cores follow chest or center joints. Existing attack controllers, collisions, progression and reward rules remain in place. A failed asset falls back to a procedural brute.

| Mission | Existing patrol changes |
|---|---|
| M01 | Dart and Sail drones after the original melee tutorial |
| M03 | Three drone roles with advancing and stand-off walkers. Relay assignments retained |
| M04 | Fan turrets and flanking or long-range drones |
| M05 | Tracker and Fan turrets, followed by Fork and Dart drones |
| M07 | Anchor, Sail and Fork drones, Tracker turrets and stand-off walkers |
| M13 | Fan and Tracker turrets, three drone roles and advancing walkers |
| M14 | Three drone roles, two walker ranges and Tracker turrets. Later defence waves rotate the order |

Darts approach between shots, Sails flank, Anchors slow during aim and Forks alternate between intercepts and lateral breaks. Turrets retain three shots and alternate barrels on the new variants. The warning timer now waits until the current burst ends. Roles use the existing rig and joint batches. No encounter count, story path, boss identity, asset source or reward table changed.

## Evidence

* The baseline build and game suite passed before changes. The updated game suite passed, including nine new encounter checks. All ten shipping checks and the compiled Android launch check passed. The separate chapter, Choir and launch-profile run passed 141 tests.
* The three GLBs matched all 668,168 source bytes. The QA archive contains individual hashes, controlled rig tests and Chromium logs. The gallery is a staged WebGL view using the actual actors.
* Chromium 156.0.8078.79, ANGLE SwiftShader, DPR 1. Playwright tapped the temporary QA selector at 540 × 304. The baseline covered M04 P02 and M07 P01. The first integration loaded the three named actors in M04 P02, M07 P02 and M14 P03. The final runtime loaded the new patrols in M03 P02, M05 P01 and M07 P01. Roles in logs are independent of the existing random district and elite rolls.
* In the final build at 432 × 243, synthetic keyboard movement and lock plus touchscreen emulation reduced the Relay Warden from 826 to 808.18 HP at the sample. No forced state changes or objective skips beyond QA entry. These are encounter samples. No whole mission clears, Android device tests, hardware performance results or new APK are claimed.

## Reproduce

Use the lockfile dependencies. The three original inputs are in `production/assets/Shattered_Orbit_Ancient_Sentinel_Character_Bases_v001`.

```sh
npm run build:game
npm run test:game
npm run test:shipping-geography
npm run test:android-launch-built
node --test --test-concurrency=2 game/test/*chapter-native.test.mjs game/test/chapter-world-native.test.mjs game/test/m16-choir-echo.test.mjs game/test/android-launch-profile.test.mjs
```

For browser replay, copy the included probes to `.git/tmp/` in a conventional checkout with Chromium, Playwright and esbuild. Run `node .git/tmp/play.cjs review 7-1 5-1 3-2`, `node .git/tmp/fire.cjs fight 4-2` and `node .git/tmp/gallery.cjs`. Boss screenshots used the first integration build copied to `.git/tmp/bossbuild`. The baseline used `.git/tmp/base`.

## Still open

The M04 hit screenshot at 432 × 243 shows radio text underneath the movement joystick. Recheck the message and controls at compact landscape sizes. Complete all three live boss fights, test checkpoint retries during sustained combat and tune difficulty on a physical Android device. Patrols in other chapters and flight enemies retain their existing designs. Broader cinematic camera improvements remain separate. No GitHub push, release or deployment.
