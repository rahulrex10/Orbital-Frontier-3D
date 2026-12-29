# Shattered Orbit — living production roadmap
**Checkpoint: v062 · 29 December 2026 · production-assets**  
**Read this first before changing the game or assigning another AI worker.** [Current machine-readable state](production/checkpoints/CURRENT.json) · [Immutable v062 checkpoint](production/checkpoints/v062.md) · [Complete Bible v3](production/design/README.md) · [49 source phases (historical v061)](production/design/v061_phase_status.csv)

## At a glance

| Status | Work | Evidence / next gate |
|---|---|---|
| **Verified and live** | v062 private web preview, revision 30; all 18 native geographical worlds | 1036/1036 local and independent regression, 188 candidate test files; all 18 actual shipping asset requests passed. This verifies source and web packaging, not every objective completed manually. |
| **Verified in repository** | v062 runtime and unchanged project documentation/asset library | Expected transport parent `44f121b88b2afadcda26f06296e8b479e05d09a1`, verified source tree `a1e67750221680303c18035d34d3b1aa36661105`. Main is not the production preview baseline. |
| **Verified historically** | v060 real browser visual evidence | Codex captured 18/18 native chapter visuals. Do not label this as v061/v062 or physical-device visual acceptance. |
| **Verified and live** | v062 Group E/F and HUD | Exact joint candidate, terminal local and independent checks, final package readback and private revision 30 confirmed. M15 cabin remains explicit QA-only; newer visual/device acceptance still required. |
| **Blocked (tool quota)** | v062 actual browser and APK compile verification | Independent v062 QA verified ordinary build, compiled Android launch boundary and shipping tests; actual signed APK compilation and v062 browser visual retest are still pending. Resume when authorized tool capacity returns. |
| **Queued** | M13 native four-wheel grav-car C01 | Independent correction and actual composed route passed 74/74; queued for canonical integration after v062, not live. |
| **In progress** | M01 physical boarding/docking | Native implementation owner active; corrected seam retest pending after 30/60 candidate proof, not live. Antigravity signed-out branch is historical, no duplicated assignment. |
| **Unverified** | Full 49-phase human campaign, physical Android and GPU performance | No final human completion, device acceptance or measured production GPU frame-time guarantee. |

## Systems and milestones

- **Foundation — verified:** Three.js, existing original GLBs, native source phase/reward/save authority, distinct section geometry, isolated QA mission/phase selector (18 missions / 49 phases). Preserve fallback and production/QA profile separation. Do not bypass source receipts or auto-award progress.
- **Worlds and assets — verified bounded scope:** 18 distinct native chapter ground geographies shipped; runtime flight/vehicle owners may display other geometry. Preserve editable/source asset library and provenance ([manifest](production/asset_manifest.csv)). Remaining: richer traversal, chapter landmarks, environmental consequences, visuals and asset performance.
- **Mission variety — partial:** v061 contains M03 physical ground convoy, M10 physical airlift, M11 Prism Relay / Masswright, M13 binary moon survey and previously integrated distinct objectives. v062 adds M14 worker rescue and timed relay, M16 mirror pursuit/Choir, M17 core stabilization, and HUD clearance. M15 cabin remains explicit QA-only. M13 native car is not yet live. Read [phase matrix](production/design/v061_phase_status.csv) and [chapter detail](production/design/Implementation_Addendum_v061.md); a source test or visual capture is not mission acceptance.
- **Human movement and camera — partial:** reusable human movement/rig adapters, verified bounded poses and normal/QA input safety; alien motion remains separate. Remaining: all-character anatomy/expressions/contact, camera obstruction, human animation feel and real touch/gamepad confirmation.
- **Rendering and package — partial:** current web shipping verified; historical real-browser visuals v060 only. Remaining: v062 actual browser retest, APK compile, newer visual routes, portrait/landscape, real mobile device acceptance, loading/frame-time/resource growth measurement, cinematic/HUD polish.
- **Final gate — pending:** complete every real source objective, branch, fail/retry/pause and handoff continuously through ordinary campaign; compare QA entries without writing to normal storage; record versioned screenshots/video, device conditions and measured performance.

## Mission groups and priority

| Group | Current bounded implementation | Remaining / owner |
|---|---|---|
| M01–M04 | Opening dock/extraction, terrace/glider, ground convoy, Lumen calibration | M01 physical boarding/docking active, corrected seam retest pending; confirm seamless chapter travel, route choices and native guardian feel. |
| M05–M08 | Witness/archive, shelter rescue, channel restraint, station access/hoverbike | Richer story context, medical/rescue consequences, distinct encounters and boarding polish; source acceptance still required. |
| M09–M13 | Survey/map, rover/airlift, Prism/Masswright, restoration/farewell, binary-moon survey | M13 C01 dedicated car next (independent route verified, canonical integration pending); native route continuity, water and gravity spectacle, render acceptance. |
| M14–M18 | Vault, restored community, mirror gate, Vale escape, nonlethal finale | Group E/F verified in v062: M14 worker + timed relay, M15 QA-only cabin closure, M16 pursuit/Choir, M17 core stabilization; HUD verified, actual campaign acceptance pending. Preserve M18 hopeful nonlethal canon. |

**Execution order:** separate implementation, independent verification and deployment; one owner per change, continue unaffected parallel work. Verify newer browser/app package (Codex) when available, integrate the independently verified M13 car; continue the separate M01 boarding/docking owner. Maintain distinct objective design and actual world interactions rather than repeat combat with changed colors.

## Mandatory checkpoint rule for every future push

Every production transport, code, or documentation update **must commit the updated roadmap and `production/checkpoints/CURRENT.json` in the same GitHub update**, including a new immutable checkpoint entry. Never rewrite previous checkpoint entries. Name a unique release/checkpoint ID (for example `v062.md`, or `v062-docs-02.md` for a follow-up), record the expected remote parent commit and exact source/game tree, selected profile, changes, owners, verified test counts and conditions, visual and device evidence, incomplete work, blockers and next steps. Update the links above to the latest immutable entry and phase evidence. Keep actual site, repo runtime and candidate versions separate. Mark evidence **verified**, **partial**, **in progress**, **paused/blocked**, or **untested**; do not fabricate results. Do not include self-referential new commit SHA in its own content. After push, verify the actual remote head/tree separately; never force-push or bypass CI safeguards. Preserve main, original Bible and source authority.
