# v063-resonance-01 · local combat review

Recorded 29 December 2026. This candidate has no deployment or branch update. The repository parent is [PR #10 integration](v063-pr10-sync-01.md).

| Source | Git ID |
|---|---|
| Parent commit | `5cf68602a50f90221dcc321ef72beb32496f9fa4` |
| Parent tree | `4b2110f3398f16d442b29c3bac23231445d860c1` |
| Parent game | `5d0b4fe6e200239547ecb6630822ff8f5ca55dff` |
| Candidate game | `9f1885cdc2480f02c5cbd12ebed7ce529ca9a8c7` |

## Scope

- `game/src/resonance.js` schedules energy use, cooldowns, shield depletion and recharge, targeting, cover checks, airborne movement offsets, enemy pull and Tri-Eye line of sight. Skill hits go through existing damage and progression handlers.
- `game/src/wayfinder.js` adjusts shoulder, wrist, elbow and finger poses on the original skeleton. The scarf follows the spin. No replacement GLB or additional animation library is required.
- `game/src/resonanceView.js` draws the hand-held and airborne polearm, hex shield, charge dome, Cyclone, fire, mark rings, lance, fissures and mechanical eye units.
- `game/src/game.js` routes the combat controls, camera transitions, sense of impact, enemy movement and shot interception. `game/src/tuning.js` describes the new bonuses on existing Plating and Pulse Cannon levels.
- `game/index.html`, `game/style.css` and `game/src/input.js` add the combat controls, boss telegraph and help. The mobile radio panel moves clear of the skill buttons in short landscape layouts.
- `game/test/resonance.test.mjs` is included in `npm run test:game`. The release wrapper, game assets, story choices, mission data, production save format and rewards are unchanged.

## Verification

The ordinary web build and game suites passed, including 15 new combat and rig cases. The QA-only debug-signed APK is 64,707,080 bytes. Its SHA-256 is `763fc23f9b2e6b47fcd89f86e4e87e97bec96f0c8634005cca99127bd73172a5`. Package `io.orbital.frontier.qa`, version `0.7.0-qa` (7), Android signature v2 and alignment checked. All 124 packed assets matched the ordinary build, including raw frontier.glb. The previous QA installer shares this package ID, version and signing certificate.

Chromium 156.0.8078.79 on ANGLE SwiftShader, DPR 1. Temporary QA sessions used synthetic touch. The M01 guard fell during the polearm sequence and the next wave spawned. In M17 the Skyshackle beam left hull at 100 and reduced Ward from 60 to 30. A separate staged crowd exercise added four nearby walkers to M01 for five targets. Cyclone pulled and damaged all five, and four fell by the final impact. This exercise used a test-only bundle and cannot be counted toward campaign completion.

See the review package for original PNGs, exact checks, reproduction scripts and logs. The combat images are sampled frames, with no performance claim.

## Open acceptance

- Physical Android installation, pause/resume lifecycle, GPU frame times, sustained thermal load, real touch ergonomics and balance.
- Review optional alternate pilot skins and the small-screen camera in tight quarters. The special moves are procedural. They use the existing pilot rig, scarf and gear. No new costume or fully simulated cloth was authored.
- Finish both boss fights manually. Confirm distinct Warden Prime presentation and validate charge cues, dodge and ledge safety in more arenas. New attacks apply to the shared combat loop. Dedicated narrative, vehicle, peaceful and nonlethal modes keep their own controls.
- The separate docking and playability work and all 49 story phases still require their own integration and acceptance. This patch includes the walking correction on top of PR #10. Do not stack the older wayfinder hunk over it.

## Regression follow-up

The broad run during development passed 1,042 of 1,046 cases. Four failures also occurred on the untouched parent. Three test files now account for the existing debug probes, required and fallback GLB loaders, shared draw callback and NPC cleanup on title exit. All 20 cases from those files passed on rerun. No mission code changed. The complete suite has not been rerun since then. The frozen build separately passed 68 focused tests, seven shipping cases and the compiled Android entry test. Test-only changes left the recompiled runtime byte-identical to the signed QA payload.
