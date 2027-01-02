# Shattered Orbit — living production roadmap

### [Native flight alignment, route guidance and reliable interaction](production/checkpoints/v063-flight-guidance-01.md)

The original ships now face their actual flight directions in M11 relay flight and M13 survey. Visible route ribbons and receiver rings clarify the paths. Relay tuning has a longer window, buffered presses and slower braking. The survey HUD no longer overlaps its own status text. Peaceful terrace controls show Interact, Guide and Skip. Flight ownership and controls recover even if a resource-disposal listener throws.

Chromium synthetic touch verified a real first-relay capture after a miss/retry, plus pause/resume and both orientations. The [18-mission ledger](production/checkpoints/v063-flight-guidance-missions.csv) keeps unfinished acceptance work explicit. M02's feet align at spawn, but its sword still intersects the terrace. Full campaign completion, richer original race-course art and physical Android acceptance remain open. This update preserves the concurrent environment/joystick/Grid district work.

Baseline `d6dd3db` passed hosted main QA `53168354757` / build `53168354728` and development QA `53168354591` / build `53168354585`. This correction targets main and preserves that upstream work. See [World props, tracks and joystick](production/checkpoints/v063-world-tron-joystick-01.md).
**[World props, Tron & joystick](production/checkpoints/v063-world-tron-joystick-01.md) · [Grid Overdrive](production/checkpoints/v063-grid-overdrive-01.md) · [Elemental strikes](production/checkpoints/v063-elemental-01.md) · [Tri-Eye counters](production/checkpoints/v063-tri-eye-01.md) · [Flight intercepts](production/checkpoints/v063-intercepts-01.md) · [Sentinel fights](production/checkpoints/v063-sentinels-01.md) · [Bulk systems upgrade](production/checkpoints/v063-systems-bulk-01.md) · [S-9 Vayan, patrols & CI](production/checkpoints/v063-vayan-patrols-ci-01.md) · [Android QA build](production/checkpoints/v063-qa-actions-01.md) · [Main integration 01](production/checkpoints/v063-main-integration-01.md) · [Opening sectors 01](production/checkpoints/v063-opening-sectors-01.md) · [Resonance 01](production/checkpoints/v063-resonance-01.md) · [Machine-readable status](production/checkpoints/CURRENT.json) · [PR #10 base](production/checkpoints/v063-pr10-sync-01.md)**

### [Dynamic environment joystick, pre-render prop loader, 15 authored GLBs & Tron/pixel-car tracks](production/checkpoints/v063-world-tron-joystick-01.md)

Adds dynamic environment-aware joystick & touch HUD profiles (`game/src/controlContext.js`, `game/src/input.js`, `game/style.css`) for `combat`, `racing`, `flight`, `explore`, `side`, and `rescue` (with per-mode deadzones, racing X-priority steering curve, theme/pill labels, and zero per-frame DOM churn); bounded-concurrency pre-render asset loading & exception guards (`game/src/levelPreloader.js`, `validateRenderable`, `safeAttach`); **15** compact authored production GLBs (`game/src/worldProps.js`, ~1.25 MB total, **143** web files, SHA-256 verified) wired per chapter across all 18 missions (`Firewing`, `Nightjar`, `Wisp`, `AegisOne`, `NullVeilCarrier`, `Bulwark`, `Dreadnought`, `ArchiveDataSeal`, `BrokenRing`, `CopperCompass`, `ThreeRoadsFlag`, `HollowChoirObstruction`, `RoadkeeperObstruction`, `ValeAnomaly`, `ResonanceCrystal`); and upgraded `Grid Overdrive` with Tron light-wall tracks, scrolling chevrons, boost pads, AI rival light-cycles (`POS X/3`), light-trail ribbons, voxel pixel vehicles, destructible arena barrels, interactive `scan`/`relay` terminals, skyline monoliths, streetlamps, sky traffic, and live `#gridRadar` minimap. Verified locally (**1,094/1,094** pre-polish, **22/22** post-polish focused, **26/26** shipping, **1/1** compiled Android launch) and in Chromium SwiftShader (`grid_overdrive_roam.png`, `grid_overdrive_touch_mobile.png`, `world_props_m01.png`, **0** errors).

### [Grid Overdrive review, fixes and CI registration](production/checkpoints/v063-grid-overdrive-01.md)

Verified on GitHub Actions `main` (`53165963273`, `53165963306`) and `development` (`53165963187`, `53165963464`) at `5fc313b` (**1,086/1,086**, `0` annotations). Reviewed `e4b7233` and fixed opt-in parity (`#btnGridOverdrive` hidden by default unless `?gridOverdrive=1`), `input.poll`/`Escape` pause handling (`GRID OVERDRIVE — <zone>`), guarded `failMissionToTitle()`/`openPause()` hooks for isolated Node VM tests, single `.menuList` restart button, world-relative movement, closed circuit loop seam, shard building clearance, two-drop side-mission rotation, arena centering, exit cooldown/nudge, combat `CUT`/`PULSE`/`WITHDRAW`, accumulator epsilon, and full GPU resource disposal.

### [Elemental strikes and cover](production/checkpoints/v063-elemental-01.md)

Solar Lance and Ashfall check the firing line and overhead clearance before spending energy. The button shows time to impact. Ashfall prioritizes separate groups and shows the next strike number. Cinder Cleave favors a forward target and shows its half-circle sweep.

Chromium 156 with Vulkan SwiftShader, DPR 1, M01 P01 temporary QA entry and synthetic touch. The landscape Solar Lance sample at 480 × 270 showed 0.3 s to impact. At 320 × 568 the corrected Skills menu stayed open at 100 energy until a separate tap selected Ashfall. Its counter advanced through all three drops. These checks cover the encounter controls. Full mission playthrough and physical Android testing remain open.

### [Warden Prime and S-9 Vayan shield counters](production/checkpoints/v063-tri-eye-01.md)

M08 P02 and M17 P04 now show how many beams can reach the mark. Move when the ring turns amber, use cover, hold Block or time a parry in the last 180 ms. A clear return path opens the boss core for 1.4 seconds. Interrupted volleys must warn again. A guarded slam no longer launches the pilot.

Chromium 156 with SwiftShader, direct temporary QA entry. Warden Prime at 480 × 270 took 30 reflected damage and entered stun. The pilot kept 100 HP and 49.5 shield. Against Vayan at 320 × 568, a synthetic touch hold blocked all three rays, leaving 100 HP and 30 shield. Release triggered Cyclone. These are encounter checks. Full story routes and phone balance remain open.

### [Meridian and Prism dogfights](production/checkpoints/v063-intercepts-01.md)

M05 P02 uses staggered interceptor pairs between towers. M11 P01 sends vertical groups through the fractured anchors. Steer toward the indicated target to acquire a lock. Move across the warning or boost to evade. Held weapons clear at landing and retry. The seven-kill threshold and scoring rules stay intact.

Automated Chromium runs reached the next ground phase in both standard crossings. The checkpoint records flight controls, pause, rotation, retry and score checks. Ordinary campaign playthroughs, optional mission branches and physical Android balance remain separate acceptance checks.

### [Sentinel attacks, shield control and parries](production/checkpoints/v063-sentinels-01.md)

M04 marks a pulse, M07 commits to a rush lane and M14 sends three successive echoes. Successful guards prevent slam knockback. Timed parries extend the exposed core window. Keyboard and gamepad Block now require fresh input after a pause, and a broken shield cannot charge a new Cyclone from the previous hold. Local game, chapter, shipping and compiled Android launch checks passed. The checkpoint separates browser samples from outstanding human playthroughs, mobile performance and loading under heavy CPU contention.

### [Bulk systems upgrade: procgen, navigation AI, physics & adaptive audio](production/checkpoints/v063-systems-bulk-01.md)

Development branch update atop verified `8d43795` (hosted CI runs `52984937524` and `52984937615`, 0 warnings/annotations). Adds `game/src/procgen.js` (`SplitMix64`, `childSeed`, `weightedPick`, `ShuffleBag`, `validateArenaLayout`), `GridNav` O(1) connected-component region rejection with per-frame A* budget/dynamic arrival/stuck recovery (`game/src/nav.js`, `game/src/game.js`), `FIXED_DT = 1 / 120` fixed-step physics with symmetric collision matrix, `sweptSlabCheck`, and terrain-height debris bounces (`game/src/physics.js`, `game/src/effects.js`), and `ShuffleBag` SFX variation plus hysteresis-gated adaptive combat music, `suspend`/`resume`, and single-timer `startMusic` (`game/src/audio.js`). Verified locally: **1,074/1,074** `test:candidate`, **19/19** focused, **11/11** shipping, **1/1** compiled Android launch, Chromium SwiftShader smoke (`0` errors, `localStorage=0`), and signed local QA APK (`io.orbital.frontier.qa`, `64,969,084` B, v2 signed, zipaligned, 128/128 assets byte-matched). `android` CLI binary, `/dev/kvm`, and physical devices are unavailable on this VM; `main` remains untouched.

### [S-9 Vayan rig, full patrol variety and CI cache](production/checkpoints/v063-vayan-patrols-ci-01.md)

Development branch update (hosted CI runs `52984937524` and `52984937615` succeeded at `8d43795`, 0 annotations). M17 P4 now animates the original authored `S9_Vayan_Skyshackle_Base.glb` rig (`Vayan_Idle_Base_2s`, independent skeletons, `MagRing_A`/`MagRing_B` spin without duplicate torus meshes, procedural fallback) and ships byte-verified in `game/dist/`. Distinct patrol role rosters now cover all **15** ground-combat chapters (`M01`–`M18`). CI upgrades `actions/cache` to `v5` (Node 24 native, clearing the Node 20 deprecation warning) and adds Gradle caching to `qa-apk.yml`. Verified locally (`1,066/1,066` pre-cleanup, `20/20` post-fix targeted, `11/11` shipping, `1/1` compiled Android launch) and in headless Chrome SwiftShader (`M17 P04`, `M17 P01`, `M18 P01`, 0 errors). `main` remains untouched. Physical Android, full 49-phase campaign, M01 physical boarding, and boss balance remain open.

### [Docking, dialogue and compact controls](production/checkpoints/v063-camera-01.md)

Local development review (hosted CI runs `52976148495` and `52976148601` succeeded at `701d2ec`). M01 Dock Three has three alignment guides, a matching band and a continuous approach to the latch. The existing opening dialogue uses a wider establishing shot and speaker reverses. M04 radio and boss status clear the controls at 432 × 243. The browser checks used temporary QA entry. Uninterrupted campaign and device acceptance remain open.

### [Enemy and drone variety](production/checkpoints/v063-encounter-variety-01.md)

Local development review. The original Relay Warden, Gate Sentinel and Choir Warden GLBs now animate in their existing fights. M01, M03, M04, M05, M07, M13 and M14 use distinct patrol rosters. The new shipping check compares each packaged boss file with the production library. The M04 boss took damage in Chromium. The compact radio overlap was reproduced here and resolved in the camera checkpoint. Full fight balance, other enemy families, additional cinematics and Android testing remain open.

### [Verrin combat animation](production/checkpoints/v063-verrin-motion-01.md)

Local development review. Animated Verrin now follows the combat pose during the polearm vault, block, aim and sabre cuts. The polearm retracts against obstacles. The checkpoint separates browser evidence, simulated clearance tests and pending device work.

### [Development verification](production/checkpoints/v063-development-verify-01.md)

M14 now guides the pilot around the west launch pad between listening stations. The choice panel cleared eight phone layouts. M09 keeps boost but disables weapons inside its quiet crossing. Three local Android packages passed signing and asset checks. Hosted checks, physical Android and the full campaign remain open.

### [Portrait flight HUD](production/checkpoints/v063-flight-portrait-01.md)

The M09, M11 and M13 standard crossings now keep the next gate and flight hints clear of the meter and touch controls at the three tested sizes. Local Android QA signature and asset checks passed. Physical device testing remains open.

### [Later mission routes and the Choir rescue](production/checkpoints/v063-later-routes-01.md)

**Development review.** Ordinary campaign entry now requests all 18 native maps. M07, M09, M11, M12, M13, M14 and M17 have new approaches. Three flight routes have distinct gate layouts and chapter geometry. M14 lets the pilot hold forward to guide the archivist. The linked checkpoint separates simulation, browser coverage and remaining work by mission.

After pushing development or merging to main, open the [Android QA run](https://github.com/rahulrex10/Orbital-Frontier-3D/actions/workflows/qa-apk.yml) for the commit. The temporary-save APK is an Actions artifact. The standard main build has a separate public debug APK job.

### [Block and combat skills](production/checkpoints/v063-block-skills-01.md)

For a quick test, enter M01 P01 in the QA selector. Tap **Block** to parry. Hold until **Cyclone** appears and release with 45 energy. Open **Skills** to pause and choose a move. **Cast** executes it and **Equip** selects it for later.

The local build includes the Dock Three fixes. Web regression, focused controls and signed QA packaging passed. Check the checkpoint for browser coverage. Phone and full boss acceptance remain open. The hosted download below may be an earlier build.

### [Dock Three camera and controls](production/checkpoints/v063-dock-three-01.md)

M01.C03 now keeps the Kestrel in frame on narrow screens. The HUD shows directional corrections and only the relevant touch actions. Hold either roll button and release to stop. Assist can centre the ship. Confirm the latch, view or skip Jora’s archive, then confirm departure.

Chromium assisted entry through the return to flight and the signed local QA package were checked. The camera checkpoint adds Assist-off alignment using synthetic keyboard and mouse inputs. Human touch steering, phone testing, the uninterrupted mission and the separate physical boarding integration remain open.

### Android QA download

Open [Android QA APK in GitHub Actions](https://github.com/rahulrex10/Orbital-Frontier-3D/actions/workflows/qa-apk.yml), select a successful run and download **Shattered-Orbit-QA.apk** from Artifacts. Sign in to GitHub to download. Each build is retained for 30 days.

The compact M03 escort HUD puts Steering Assist above the joystick and separates the ring count from target labels at entry. Chromium checks passed at 480×270 and 720×405. Physical phone testing remains open.

### Main integration

Main now combines the sector palettes and exploration work with the native campaign, combat skills and early mission routes. The local checks cover the web build, selected Chromium scenes and three signed Android test variants. Device playthroughs and performance checks remain open. See the integration checkpoint for exact coverage.

### Missions 1–6

The first six chapters now request their native maps on an ordinary launch. Each has a separate entry, camera bearing and route through the level. Existing story encounters still take precedence over the standard combat and flight modes.

| Mission | Ground entry | Standard flight |
|---|---|---|
| M01 | Archive forecourt with the original teaching duel | Dock Three launch channel |
| M02 | West irrigation bank, looking across the terraces | Sunstone canyon slalom |
| M03 | Switchback overlook toward the relay | Low Atlas freight line |
| M04 | South landing on the Prism Gate causeway | No flight phase |
| M05 | West market street with split sentries | Meridian tower climb and paired interceptors |
| M06 | West transfer bridge toward the rescue area | No flight phase |

**Verified in the simulation** — all four routes can be cleared at 30 and 60 Hz. Checkpoint tests restore the six ground starts and camera bearings. Physical Android, human playthroughs with the optional chapter encounters, and difficulty tuning remain open. The enemy update above adds ground patrol roles. Free-flight training still uses existing assets.

### Resonance combat

| Combat work | State | Acceptance still needed |
|---|---|---|
| Verrin's arm swing, sight alignment, drawn sabre and shield stance | Implemented. GLB transform tests cover walk, reverse, run, strafe, pistols and sword. | Bundled animated skin checked in Chromium. Custom rigs and physical phone input remain open. |
| Ember Ward, parry, charging dome, Cyclone and Overdrive | Playable in ordinary wave, defend and boss combat. | Balance energy costs and crowd control against late waves. |
| Multi-tool polearm, recall and diving finish | Playable with collision-resolved footwork, hitstop and camera cuts. | Clearance tests passed for steps, overhead cover and a narrow corridor. Review live stair fights and tight cameras on device. |
| Solar Lance, Cinder Cleave and Ashfall | Cast clearance, impact boundaries and HUD timing tested. See the [checkpoint](production/checkpoints/v063-elemental-01.md). | Check phone readability, raised floors and late-wave balance. |
| M04 Relay, M07 Gate and M14 Choir | Distinct pulse, rush and echo attacks. Chromium captured a block and both parry counters. | Check ordinary campaign entry and timing on a phone. |
| S-9 Vayan and Warden Prime | Shared Tri-Eye warning, cover, interruptions and parry opening tested. See the [checkpoint](production/checkpoints/v063-tri-eye-01.md) for browser scope. | Complete both story routes on a physical phone and assess difficulty. |

This source update keeps the original mission structure, assets and reward rules. No release or deployment has occurred. Progress on the remaining story, docking and device work is tracked separately.

## Previous integration

The production-assets branch incorporates main through PR #14. Arena Explore, shards, NPCs, district gates and the exploration pack coexist with the v063 mission selector and native geography. Local verification covers the web build, game and exploration tests, 69 targeted tests and seven shipping checks. Deployment and device acceptance remain separate. The private preview and original regression counts below refer to the published v063 baseline.

## Previously published baseline

**Checkpoint: v063 · 29 December 2026 · production-assets**  
**Read this first before changing the game or assigning another AI worker.** [Current machine-readable state](production/checkpoints/CURRENT.json) · [Immutable v063 checkpoint](production/checkpoints/v063.md) · [Complete Bible v3](production/design/README.md) · [49 source phases (historical v061)](production/design/v061_phase_status.csv)

## At a glance

| Status | Work | Evidence / next gate |
|---|---|---|
| **Verified and live** | v063 private web preview, revision 31; all 18 native geographical worlds | 1046/1046 local and independent regression, 189 candidate test files; all 18 actual shipping asset requests passed. This verifies source and web packaging, not every objective completed manually. |
| **Verified in repository** | v063 runtime and unchanged project documentation/asset library | Expected transport parent `2b4abc27c2dee0783d26bc0a6455ffbac216faac`, verified source tree `44fdb5541197a24d16fa5932871d5344dc996a95`. Main is not the production preview baseline. |
| **Verified historically** | v060 real browser visual evidence | Codex captured 18/18 native chapter visuals. Do not label this as v061/v062/v063 or physical-device visual acceptance. |
| **Retained in v063** | v062 Group E/F and HUD | Exact joint candidate, terminal local and independent checks, final package readback and private revision 30 confirmed. M15 cabin remains explicit QA-only; newer visual/device acceptance still required. |
| **Blocked (tool quota)** | v063 actual browser and APK compile verification | Independent v063 QA verified ordinary build, compiled Android launch boundary and shipping tests; actual signed APK compilation and v063 browser visual retest are still pending. Resume when authorized tool capacity returns. |
| **Verified and live** | M13 native four-wheel grav-car C01 | Original model/physical track, three scouts and four gates, recoverable slow route; genuine finish advances to chart and binary-moon survey instead of the repeated stock flight. Explicit production and QA profiles; 1046/1046 combined regression. |
| **Queued** | M01 physical boarding/docking | Exact corrected v062 composition 78/78 + 48/48 independently verified, v064 owner integration ready. Not live yet; historical Antigravity signed-out branch is not duplicated. |
| **Unverified** | Full 49-phase human campaign, physical Android and GPU performance | No final human completion, device acceptance or measured production GPU frame-time guarantee. |

## Systems and milestones

- **Foundation — verified:** Three.js, existing original GLBs, native source phase/reward/save authority, distinct section geometry, isolated QA mission/phase selector (18 missions / 49 phases). Preserve fallback and production/QA profile separation. Do not bypass source receipts or auto-award progress.
- **Worlds and assets — verified bounded scope:** 18 distinct native chapter ground geographies shipped; runtime flight/vehicle owners may display other geometry. Preserve editable/source asset library and provenance ([manifest](production/asset_manifest.csv)). Remaining: richer traversal, chapter landmarks, environmental consequences, visuals and asset performance.
- **Mission variety — partial:** v061 contains M03 physical ground convoy, M10 physical airlift, M11 Prism Relay / Masswright, M13 binary moon survey and previously integrated distinct objectives. v062 adds M14 worker rescue and timed relay, M16 mirror pursuit/Choir, M17 core stabilization, and HUD clearance. M15 cabin remains explicit QA-only. v063 integrates the native M13 C01 four-wheel race, preserving original chart and binary-moon survey handoff. Read [historical phase matrix](production/design/v061_phase_status.csv) and [chapter detail](production/design/Implementation_Addendum_v061.md); a source test or visual capture is not mission acceptance.
- **Human movement and camera — partial:** reusable human movement/rig adapters, verified bounded poses and normal/QA input safety; alien motion remains separate. Remaining: all-character anatomy/expressions/contact, camera obstruction, human animation feel and real touch/gamepad confirmation.
- **Rendering and package — partial.** Earlier v063 checkpoints cover Android packages. The current camera review covers the web build, Chromium M01 and M04 samples and compiled launch checks. Remaining work includes a new APK, physical phone testing, other routes, loading and frame-time measurements, resource growth and further cinematic review.
- **Final gate — pending:** complete every real source objective, branch, fail/retry/pause and handoff continuously through ordinary campaign; compare QA entries without writing to normal storage; record versioned screenshots/video, device conditions and measured performance.

## Mission groups and priority

| Group | Current bounded implementation | Remaining / owner |
|---|---|---|
| M01–M04 | Opening dock/extraction, terrace/glider, ground convoy, Lumen calibration | M01 physical boarding/docking independently corrected and queued for canonical integration; confirm seamless chapter travel, route choices and native guardian feel. |
| M05–M08 | Witness/archive, shelter rescue, channel restraint, station access/hoverbike | Richer story context, medical/rescue consequences, distinct encounters and boarding polish; source acceptance still required. |
| M09–M13 | Survey/map, rover/airlift, Prism/Masswright, restoration/farewell, binary-moon survey | M13 C01 dedicated car is now integrated in v063; native route continuity, water and gravity spectacle, render acceptance. |
| M14–M18 | Vault, restored community, mirror gate, Vale escape, nonlethal finale | Group E/F verified in v062: M14 worker + timed relay, M15 QA-only cabin closure, M16 pursuit/Choir, M17 core stabilization; HUD verified, actual campaign acceptance pending. Preserve M18 hopeful nonlethal canon. |

**Execution order:** separate implementation, independent verification and deployment; one owner per change, continue unaffected parallel work. Verify newer browser/app package (Codex) when available, integrate the independently corrected M01 boarding/docking next; continue unaffected visual and gameplay QA in parallel. Maintain distinct objective design and actual world interactions rather than repeat combat with changed colors.

## Mandatory checkpoint rule for every future push

Every production transport, code, or documentation update **must commit the updated roadmap and `production/checkpoints/CURRENT.json` in the same GitHub update**, including a new immutable checkpoint entry. Never rewrite previous checkpoint entries. Name a unique release/checkpoint ID (for example `v062.md`, or `v062-docs-02.md` for a follow-up), record the expected remote parent commit and exact source/game tree, selected profile, changes, owners, verified test counts and conditions, visual and device evidence, incomplete work, blockers and next steps. Update the links above to the latest immutable entry and phase evidence. Keep actual site, repo runtime and candidate versions separate. Mark evidence **verified**, **partial**, **in progress**, **paused/blocked**, or **untested**; do not fabricate results. Do not include self-referential new commit SHA in its own content. After push, verify the actual remote head/tree separately; never force-push or bypass CI safeguards. Preserve main, original Bible and source authority.
