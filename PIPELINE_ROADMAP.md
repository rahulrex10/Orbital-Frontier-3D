# Shattered Orbit — living production roadmap
**Checkpoint: v061 · 29 December 2026 · production-assets**  
**Read this first before changing the game or assigning another AI worker.** [Current machine-readable state](production/checkpoints/CURRENT.json) · [Immutable v061 checkpoint](production/checkpoints/v061.md) · [Complete Bible v3](production/design/README.md) · [49 source phases](production/design/v061_phase_status.csv)

## At a glance

| Status | Work | Evidence / next gate |
|---|---|---|
| **Verified and live** | v061 private web preview, revision 29; all 18 native geographical worlds | 969/969 local and independent regression, 180 candidate test files; all 18 actual shipping asset requests passed. This verifies source and web packaging, not every objective completed manually. |
| **Verified in repository** | v061 runtime and project documentation/asset library | Current transport parent `060849604edd672157759f97f5a751fe5796df88`, verified tree `3cfe518ef468f56843ca5a32acf9c3aa51ec512d`. Main is not the production preview baseline. |
| **Verified historically** | v060 real browser visual evidence | Codex captured 18/18 native chapter visuals. Do not label this as v061/v062 or physical-device visual acceptance. |
| **In progress** | v062 Group E/F integration and HUD | Exact joint candidate frozen at tree a1e67750221680303c18035d34d3b1aa36661105; full local and independent 188-file suites running. Shipping/build checks passed; no deployment yet. |
| **Blocked (tool quota)** | v061 APK compile verification | Codex verified ordinary build, Android launch and shipping tests; actual signed APK compilation for v061 is still pending. Resume when authorized tool capacity returns. |
| **Queued** | M13 native four-wheel grav-car C01 | Independent correction and actual composed route passed 74/74; queued for canonical integration after v062, not live. |
| **Paused** | M01 opening redevelopment (Antigravity) | Signed-out session; retain existing verified fallback. Continue other work independently. |
| **Unverified** | Full 49-phase human campaign, physical Android and GPU performance | No final human completion, device acceptance or measured production GPU frame-time guarantee. |

## Systems and milestones

- **Foundation — verified:** Three.js, existing original GLBs, native source phase/reward/save authority, distinct section geometry, isolated QA mission/phase selector (18 missions / 49 phases). Preserve fallback and production/QA profile separation. Do not bypass source receipts or auto-award progress.
- **Worlds and assets — verified bounded scope:** 18 distinct native chapter ground geographies shipped; runtime flight/vehicle owners may display other geometry. Preserve editable/source asset library and provenance ([manifest](production/asset_manifest.csv)). Remaining: richer traversal, chapter landmarks, environmental consequences, visuals and asset performance.
- **Mission variety — partial:** v061 contains M03 physical ground convoy, M10 physical airlift, M11 Prism Relay / Masswright, M13 binary moon survey and previously integrated distinct objectives. Further Group E/F and M13 car are not yet live. Read [phase matrix](production/design/v061_phase_status.csv) and [chapter detail](production/design/Implementation_Addendum_v061.md); a source test or visual capture is not mission acceptance.
- **Human movement and camera — partial:** reusable human movement/rig adapters, verified bounded poses and normal/QA input safety; alien motion remains separate. Remaining: all-character anatomy/expressions/contact, camera obstruction, human animation feel and real touch/gamepad confirmation.
- **Rendering and package — partial:** current web shipping verified; historical real-browser visuals v060 only. Remaining: v061 actual APK compile, newer visual routes, portrait/landscape, real mobile device acceptance, loading/frame-time/resource growth measurement, cinematic/HUD polish.
- **Final gate — pending:** complete every real source objective, branch, fail/retry/pause and handoff continuously through ordinary campaign; compare QA entries without writing to normal storage; record versioned screenshots/video, device conditions and measured performance.

## Mission groups and priority

| Group | Current bounded implementation | Remaining / owner |
|---|---|---|
| M01–M04 | Opening dock/extraction, terrace/glider, ground convoy, Lumen calibration | M01 opening redesign paused (Antigravity signed out); confirm seamless chapter travel, route choices and native guardian feel. |
| M05–M08 | Witness/archive, shelter rescue, channel restraint, station access/hoverbike | Richer story context, medical/rescue consequences, distinct encounters and boarding polish; source acceptance still required. |
| M09–M13 | Survey/map, rover/airlift, Prism/Masswright, restoration/farewell, binary-moon survey | M13 C01 dedicated car next (independent route verified, canonical integration pending); native route continuity, water and gravity spectacle, render acceptance. |
| M14–M18 | Vault, restored community, mirror gate, Vale escape, nonlethal finale | Group E/F candidate v062: M14 worker + timed relay, M15 QA-only cabin closure, M16 pursuit/Choir, M17 core stabilization; joint regression/HUD and actual campaign acceptance pending. Preserve M18 hopeful nonlethal canon. |

**Execution order:** separate implementation, independent verification and deployment; one owner per change, continue unaffected parallel work. Verify APK (Codex), exact v062 integration (current integration owner), then integrate the independently verified M13 car; resume M01 when authorized session returns. Maintain distinct objective design and actual world interactions rather than repeat combat with changed colors.

## Mandatory checkpoint rule for every future push

Every production transport, code, or documentation update **must commit the updated roadmap and `production/checkpoints/CURRENT.json` in the same GitHub update**, including a new immutable checkpoint entry. Never rewrite previous checkpoint entries. Name a unique release/checkpoint ID (for example `v062.md`, or `v062-docs-02.md` for a follow-up), record the expected remote parent commit and exact source/game tree, selected profile, changes, owners, verified test counts and conditions, visual and device evidence, incomplete work, blockers and next steps. Update the links above to the latest immutable entry and phase evidence. Keep actual site, repo runtime and candidate versions separate. Mark evidence **verified**, **partial**, **in progress**, **paused/blocked**, or **untested**; do not fabricate results. Do not include self-referential new commit SHA in its own content. After push, verify the actual remote head/tree separately; never force-push or bypass CI safeguards. Preserve main, original Bible and source authority.
