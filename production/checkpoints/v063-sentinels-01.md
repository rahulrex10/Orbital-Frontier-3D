# v063 · Sentinel fights and combat controls

Branch `development` started this review at `b6b249e622d79795bdd30e9285111222e1c2d3d0` with tree `a7f6046d42c28117f894f2f71c6d969d885103d8`. The runtime candidate is `cf78f54c84172b51188b2dec6130be69a36a857c` with game tree `67d3d3d9639b9dbfec57fdaa7c8f9cd3d99e7dbb`. The earlier Vayan rig, patrol rosters and systems changes are included. No changes to story, missions owned by other tracks, original models, save format, boss health, rewards, workflow files or build configuration.

## Gameplay

| Fight | Read the warning | Counter |
| --- | --- | --- |
| M04 Relay Warden | The pulse marks a fixed 3.2 m circle for 1.25 seconds. | Move clear, dash or guard. Attack the exposed core after impact. |
| M07 Gate Sentinel | Twin rails show the committed direction for 1.1 seconds. | Sidestep the lane, take cover or parry. A wall stops the rush. |
| M14 Choir Warden | Three notes mark successive positions, starting with a one-second warning. | Keep moving as each mark locks. A parry cancels the remaining notes. |

All three enemies use a close slam inside 4.4 m. Previously they could stop chasing between 3.9 and 4.4 m without starting a slam. A successful guard now prevents the launch in these three encounters. A parry extends the core opening from 1.12 to 1.85 seconds. The existing damage multiplier during stun remains in effect. Reduced motion keeps the static boundaries and text. The timings and radii are initial tuning choices pending human balance testing.

A new key or controller press is required after pausing with Block held. Shield break requires a release before another charge. The Block control shows remaining strength during charge and brief block or parry feedback. Hold for a dome, then release at full charge with 45 energy for Cyclone. The Skills panel still pauses play.

## Local results

- The three new input regressions failed before the correction. All passed afterward. The ordinary game suite passed, along with 79 focused checks, 57 chapter checks, 11 shipping checks and the compiled Android launch check. These groups overlap. Per-suite counts appear in the logs.
- Simulations at 30, 60 and 120 Hz cover attack order, dodge windows and frozen marks. Additional cases check cover geometry, shield and dash immunity, stopping at walls, counter interruption, resource disposal and exactly one rush contact through the real enemy update.
- The initial concurrent shipping run missed the eight-second optional asset deadline. A separate rerun with the same build and unchanged deadline passed all eleven checks, including HTTP loading of all eighteen maps. Loading under CPU pressure remains a risk.
- The ordinary ZIP contains 128 files, all compared byte for byte after extraction. Its SHA-256 is `ae4ef87fb48b5ecb961ec0b84c30b993c731697f56add4503d1490197afe4d69`.

## Browser evidence

Chromium 156.0.8078.79, ANGLE Vulkan SwiftShader, DPR 1, temporary QA profiles. Playwright served local build files through intercepted requests. The probes used real game inputs or synthetic DOM input events. They did not write player state, teleport, call completion functions or inject assets. The instrumentation read `combatStatus()` and `qaSnapshot()`.

All three original encounters were captured at 432 × 243. At 480 × 270 in the updated game, the M04 pulse dropped ward from 60 to 39.632 with health at 100. A synthetic touch release started Cyclone. All twelve sampled touch centres were reachable in the warning frame. That run timed out while waiting for the skill to end. Two other simultaneous runs reached M07 and M14 but missed the first-attack timeout.

For the repeat runs I selected shadows off, colour grading off and PS2 mode on in Settings. M07 and M14 used synthetic keyboard and mouse events at 432 × 243. An automated player used the live warning timer to press Block, then fired and used the polearm. These are boss phase tests with precise scripted timing. They do not establish how easy the fights are for a person.

- M07 P02 showed the amber rush lane, then a parry at 2.53 m opened the core for 1.85 seconds. The Sentinel fell after 42 shots and polearm attacks. The results screen showed rank A and zero damage taken.
- M14 P03 began with a violet echo at 12.50 m. Parrying the first note interrupted the sequence and granted the same 1.85-second opening. The Warden switched to slams up close. After 67 shots and polearm attacks the run recorded one kill, 100 health and the results state. The capture shows the outgoing story scene.
- Both probes returned exit code 1. Their blanket hit tests included the three underlying skill buttons after the results overlay took control. All twelve sampled centres were reachable in each gameplay capture, including both warnings and openings. The results frame correctly covered those three controls. The last core label can persist during the short defeat transition. No local storage keys appeared in the sampled QA profiles.
- M04 P02 was sampled separately with touch. A full Relay clear and human campaign runs remain open in this checkpoint.

## Reproduction

Use Node 24 with pinned dependencies and the ordinary web build.

```sh
npm run build:game
npm run test:game
node --test game/test/{sentinel-duel,encounter-variety,resonance,mobile-focus-input,qa-console-owner,android-launch-profile,pause-hud-clearance,vayan-actor,systems-upgrade}.test.mjs
node --test --test-concurrency=1 game/test/{m04-chapter-native,m04-gate-calibration,m04-source-owner,m07-chapter-native,m07-distribution-host,m07-resonance-fx-host,m14-chapter-native,m14-relay-pulse}.test.mjs
npm run test:shipping-geography
npm run test:android-launch-built
```

For manual inspection, launch `?qaMissionSelect=1&debug=1` and use the phase buttons for M04 P02, M07 P02 and M14 P03. Try a stationary block, a timed parry, a side dash and a pause during charging. The evidence archive includes the browser scripts. Run from the repository root with Playwright and /usr/bin/chromium, with a writable .git/tmp/next folder.

Physical Android performance, sustained real touch input, controller feel, uninterrupted story playthroughs and human boss balance remain open. No local APK was generated for this review. Hosted workflows are tracked separately.
