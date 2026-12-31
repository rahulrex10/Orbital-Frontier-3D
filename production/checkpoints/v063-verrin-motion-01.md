# Verrin combat animation and weapon clearance

Local development review on 31 December 2026. No remote branch, build workflow, release or campaign data was changed.

| Revision | Git ID |
|---|---|
| Base commit | `687b8a6371f9e8eb2b8a5ee38d6dc60f6037755e` |
| Base tree | `146f0b38a3aa37aea87293fbe3f7ea700160c904` |
| Runtime commit | `7ff560484ee40796a7dd6f6d44c393b6703f840c` |
| Runtime tree | `ad7ea36867a1c62435f7e119c5eeaed3fe28539a` |
| Game tree | `81b20d525cc34ce5a8fe630e288a01eff133b313` |

## Changes

* The bundled Verrin retains travel clips. Combat borrows the matching pilot skeleton and root transforms, including the airborne pivot. The clip resumes over 0.11 seconds after combat. Reset removes references to the old hands and foot.
* The shield hand closes, the firing finger flexes on the selected side, and the sabre winds up from its carry pose. Dialogue hides all three weapon props. Bundled Verrin keeps the original materials.
* The polearm follows the visible palms and retracts independently at each end against cover, floors and walkable steps. Its damage timing, reach rules and energy costs are unchanged. No GLB, mission, save or reward files changed.

## What was measured

Chromium 156.0.8078.79 with ANGLE SwiftShader at DPR 1. The controlled 660 × 460 scene loaded the stock GLB and the shipped Draco skin with 20 matched clips. These are staged poses. Each pose settled for 32 steps at 60 Hz before capture.

| Bundled pilot sample | Baseline | Corrected |
|---|---|---|
| Left wrist distance to combat joint at 2.95 s | 2.69 m | Below 0.001 m |
| Polearm minimum height at 0.56 s | −0.779 m | 0.295 m |
| Holstered pistol visible | Yes | No |

In the sample JSON, delta measures each visible wrist against its reference joint. Travel and dialogue may use different clips. lineError is the perpendicular palm distance to the shaft axis. The weapon intentionally leaves the hands at 2.04 s. The ground fixture uses the existing central platform cover.

A separate fixed-position 2.8 m corridor simulation covered 767 frames across 30, 60 and 120 Hz. The closest floor and wall distances were each 0.125 m. All 1,196 attached palm samples lay on the visible shaft within 0.001 m. Unit fixtures covered one-sided wall contact, a raised step, overhead cover and return to full span.

## In-game evidence

In the ordinary web build, Playwright used synthetic touch to load Animated Verrin from Settings and enter M01 Intercept from the temporary QA selector. At 600 × 338, Block raised the guard, Polearm began a cast and the aerial sample at 2.77 s showed one defeat. The skill finished and the camera returned to play. At 390 × 844 the combat controls remained visible. Local storage had no keys in all five samples. No objectives were forced.

The earlier 720 × 405 run before the material pass timed out waiting for the vault after a successful guard and opening strike. Its log and opening strike are included as partial results under battle. The final run used a longer wait on the software renderer. Screenshots and state reads are successive observations, so counters may advance between them.

## Reproduction

Use Node dependencies from the lockfile and run these commands from the repository root.

```sh
npm run build:game
npm run test:game
npm run test:shipping-geography
npm run test:android-launch-built
node --test game/test/handling.test.mjs game/test/verrin-visual.test.mjs game/test/verrin-recoil-runtime.test.mjs game/test/human-family.test.mjs game/test/mobile-focus-input.test.mjs game/test/android-launch-profile.test.mjs
```

All commands passed. The shipping suite passed seven checks, the compiled launch test passed one, and the final Node group passed 25. The launch test exercises a simulated Android entry boundary. The evidence archive contains logs and standalone probes. Place the probes in `.git/tmp/` in a conventional checkout with Playwright, esbuild and Chromium available. Run `node .git/tmp/sweep.mjs`, `node .git/tmp/stage.cjs review` and `node .git/tmp/final.cjs .git/tmp/play`. Use the pre-change revision for the staged baseline.

## Remaining checks

Play complete fights on real Android, check load and recovery on live staircases and with tight cameras, and evaluate imported custom rigs separately. The sampled QA phase does not establish a mission clear. Enemy variety, broader cinematics, boss balance and the rest of the campaign remain separate work. No APK was made for this pass.
