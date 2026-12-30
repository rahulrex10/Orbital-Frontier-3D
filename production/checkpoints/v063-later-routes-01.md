# Later mission routes and the Choir rescue

Development review against remote main `e1c82095a52bca4182a3818779bf01fce3c5c967`, tree `d8bfe0a539d6d7dffeb96e26a811d2f6bf1e3986`. The game changes are in `834725820338728f1aa9aa0c1c03ee3840f411cb`, game tree `efe734439c3689ce6ec3735b26a1719fb79d8b3f`. This branch also carries the earlier Dock Three and Block / Skills checkpoints.

## Player changes

| Chapter | Change | Still to check |
|---|---|---|
| M07 | Enter from the west spillway. The first patrol covers both banks and the central lane. | Fight through to channel distribution on a phone. |
| M09 | South crater approach. Lunar Limb uses nine new gate positions, the Lumen moons and no raiders or mines. Fly through at least three rings and survive. | Verify campaign rank balance with fewer opportunities for kill points. The explicit quiet discovery and survey flyby retain their gates. The legacy C01 combat fallback still exists. |
| M11 | East anchor arrival and a banking dogfight among the original anchor, ledge and orbit stone meshes. | Play the complete Prism and Masswright handoff. |
| M12 | Start on the intake path facing the first dry conduit. The survey shows distance in metres. | Walk all three stations on a phone and check the peaceful farewell. |
| M13 | Starboard chart approach and the Crystal Spur sky race when the native grav-car does not own the crossing. | Complete the car, chart and binary moon sequence in one run. |
| M14 | Upper catwalk entry. Full forward input eases to a 1.05 m lead on the guided section. Releasing input still stops the pilot. The prompt explains how to recover when separated. Numeric floor heights no longer request per-foot raycasts against the whole scene. Explicit preflight checks use only overlapping triangles of the original static meshes. | Physical touch, route recovery and on-device frame times. |
| M17 | East apron entry with a six-unit split formation. Defense does not reuse the opening patrol. | Full core, Vayan and escape run. |

Ordinary campaign requests now include all 18 native maps. This does not opt into the production story profile, change campaign save formats or disable the geography opt-out. The preview-only and QA-only paths retain their gates. M02, M08, M10, M15, M16 and M18 mission implementations were left to their owners. Training remains separate.

## Verification

The web build and game suite passed including the 28 arrival and flight tests. Steering simulation at 30 and 60 Hz cleared the new courses. M09 also rejected a missed route. The focused suites passed 92 checks including full-forward escort, rescue handoff, relay, grav-car and isolation tests. Shipping geography passed 7 checks and the compiled Android launch test passed. Suites overlap. The full candidate suite and hosted artifacts are tracked by GitHub Actions.

Chromium 156.0.8078.79 with SwiftShader, DPR 1 and 640 × 360 synthetic touch QA entry showed the seven changed chapters during development. The early flight views led to sky and HUD changes. The M14 follow test initially stalled at the landing. On retest, keyboard movement from the upper checkpoint, Assist and sustained forward input led the worker to safety and exposed the west ramp objective. The test stopped there. These were sampled WebGL frames with intermediate draws suppressed, direct phase entry, no forced progress and empty local storage at the observed points. No physical Android, GPU benchmark or uninterrupted campaign claim.

Repeat with `npm run build:game`, `npm run test:game`, `node --test game/test/m14-worker-rescue.test.mjs`, `npm run test:shipping-geography`, `npm run test:android-launch-built` and `npm run test:candidate`. Select M14 P01 in the temporary QA profile, walk up to the archivist, release, use Assist, release again and walk toward the landing.

## Merge and Android builds

Pushes to development or main request the read-only Android QA artifact workflow. The standard web and Android workflow retains its main-only publication gate. Only the maintainer should merge this branch. A normal merge commit with CI enabled will request both workflows. Download QA from the Actions run for the exact commit. Android signing keys can differ between runs. Preserve existing saves when testing.
