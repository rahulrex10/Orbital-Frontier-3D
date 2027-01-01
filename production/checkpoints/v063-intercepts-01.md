# Meridian and Prism intercepts

Development review · 1 January 2027

| Reference | Git object |
| --- | --- |
| Parent on development | `bea2d1217d036a3ab9a94e6a645416e6bd9dc7c6` |
| Parent tree | `a09e88c15eede4b25944ebc7c2c1b9625259fc8b` |
| Runtime source | `07a9656a838201587023ee12c69f078b38e08d28` |
| Game tree | `00e80d42e095cc01e2fdb1c6578ac9c2d78e37e3` |

## Scope and controls

The changes belong to the standard M05 P02 and M11 P01 crossings. They use the existing Three.js scene, original ship meshes, 120 Hz simulation, rewards, progression and mission owners. The optional M05 witness route, M11 native relay and Masswright, M16 mirror pursuit, other sectors and free flight keep their own behavior. A direct QA flight uses different entry conditions from a production profile that takes an optional route.

| Flight | Formation and ship models | Counter |
| --- | --- | --- |
| M05 · Meridian Highrise | Six staggered pairs of Firewings and Nightjars. Dreadnought Ace. | Follow the gate bends to acquire a lock. Move left or right against the vertical fork. |
| M11 · Anchor Fracture | Four groups of three using Wisp and RiftShip hulls. VXShip Ace. | Change altitude for the horizontal spread. Watch for the next group above or below the gate. |

Both Aces alternate horizontal and vertical volleys. The shrinking ring identifies the firing ship. Its aim is fixed at the start of the warning. A boost can also prevent damage. Steer toward the bearing to bring targets within auto-lock range. Hold Fire for the blaster and use MSL for up to three locked targets. Missile attempts without a lock no longer consume 22 cells in these two flights. The sight stays on the actual projection of each target.

The win rule still requires a surviving ship and seven kills at the exit. Removing the Ace is useful and matches the M05 briefing. It remains optional under the existing progression rules. Once seven kills are reached the instrument shows the total instead of e.g. 12/7. The retry message now distinguishes a hull loss from missing the quota.

## Evidence

The measurements below use the same 60 Hz input recipes on the base and candidate. The lateral and vertical gate-following control uses the displacement and velocity of the ship. Runs use the standard crossings with no injections into the simulation.

| Probe | Parent | Candidate |
| --- | --- | --- |
| M05, Fire without steering | 13 kills, won | 5 kills, retry |
| M11, Fire without steering | 13 kills, won | 6 kills, retry |
| M11, steering and blaster, largest Ace displacement in one frame | 17.99 m | 0.33 m |
| M05 / M11, steering and blaster, sampled frames retaining a destroyed lock | 9 / 10 | 0 / 0 |
| Both courses, steering with blaster and missile input once per second | Both won | Both won, 13 kills each |

- The game suite passed. All 16 new checks passed, including flight replays at 30, 60 and 120 Hz, dodge timing, missed threats, alternating Ace patterns, shared GLB ownership, score, retry and held controls. The focused group passed 77 checks including these 16. Shipping passed 11 checks. The compiled Android entry test passed. These groups overlap.
- Two flight host tests first reproduced that held weapons survived the end of a run. They now check that a landing clears held inputs before ground play and a retry waits for neutral input. Failed runs transfer no score. The host test uses the game's flight loop and simulation with stubbed rendering and next-phase callbacks.
- Browser runs used Playwright and Chromium 156.0.8078.79 with ANGLE Vulkan SwiftShader, DPR 1, an isolated QA profile and the ordinary local build. Requests were served locally from the built output. Synthetic touch held Fire and Missile together. A controller script read flight telemetry to steer through the gates via keyboard events. It did not change game state, move the ship directly or call completion functions.
- The first control runs recorded 13 kills in M05 and 12 in M11. Both handed off. A follow-up adjusted the counter and cleared held inputs. The gameplay runs used PS2 mode, shadows off and grading off. The baseline and layout captures used default settings. Frame rates on hardware were not measured.
- The M05 pause probe froze the flight simulation while rotating from landscape to portrait and resumed it by tapping Resume. Eight samples covered seven distinct viewport sizes from 320 × 568 to 720 × 405, including 432 × 243. No overlap or off-screen geometry was recorded among the five instruments and five buttons measured. Each sampled button centre hit its intended control. Some small missile buttons measured 41–43 CSS pixels.

### Final browser runs

| Direct QA entry | Viewport | Final approach sample | Observed handoff |
| --- | --- | --- | --- |
| M05 P02 | 480 × 270 | 12 kills, 100 hull, Ace defeated | M05 P03 archive objective |
| M11 P01 | 320 × 568 | 12 kills, 89 hull, Ace defeated | M11 P02 Convergence Warden |

Both automated runs reached the next phase through ordinary flight inputs. With both touch triggers still held ten frames after the transition, the host recorded zero ground shots and no active touch buttons. Storage key lists stayed empty in these temporary sessions. The flight traces sample live statistics at the end of the route. They do not represent full mission clears.

## Reproduce

Use Node 24 and the pinned dependencies.

```sh
npm ci --ignore-scripts
npm run build:game
npm run test:game
node --test --test-concurrency=1 game/test/{intercept-wing,chapter-flight-owner,chapter-flight,flight-input-quarantine,touch-lock-presentation,m05-native-source-bridge,m11-prism-relay,m11-resolution,anomaly-runtime,kestrel-visual,android-launch-profile,android-launch-built}.test.mjs
npm run test:shipping-geography
npm run test:android-launch-built
```

Open `?qaMissionSelect=1&debug=1` and choose M05 phase 2 or M11 phase 1. Try an unsteered run, then follow the gate bearings with Fire and MSL held. Pause during a warning, rotate and resume. Keep the triggers down through the exit and check that the pilot does not fire on landing.

## Remaining checks

Real phone touch ergonomics, small target sizes, human difficulty, physical Android performance, uninterrupted story play and optional-route balance remain open. Hosted workflow results and local evidence are tracked outside this immutable record. No change to main, release configuration, deployment or private previews.
