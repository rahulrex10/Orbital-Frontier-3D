# Shattered Orbit — Bible v3 implementation addendum
**Verified snapshot: 29 December 2026, v061 private preview (revision 29).** This is an implementation appendix to the [canonical complete Bible v3](Shattered_Orbit_Complete_Game_Bible_v3.pdf), not a replacement story bible, a public release, or a claim that the game is finished. The original story, asset identities, character continuity, authored design intentions and source reward/save authority remain unchanged.

## 1. Versions, evidence and scope

| Scope | Exact version | What is verified |
|---|---|---|
| Current owner-private playable web preview | v061, source commit `2a746c5a053be5e44a71468d3584b556cb5acdb4`, tree `baf855a5f36148be5b23a34943fea25d6837f251` | Local and independent cold regression 969/969; 180 unique candidate test files; all 18 native chapter geography assets obtainable through actual shipping HTTP; normal debug and separate QA Android **source/compiled entry boundary** checked; live private web revision confirmed. |
| Repository runtime under this documentation commit | v060, source commit `9fbc3b66b76fa6330d553ad1d458557721e792dc`, tree `e61a056ee402e73bdc0537ecd13b4559f6dcafce`; production-assets transport parent `48f61775f20e52edcdc3ca90ef369c739b5b0fdb` | 911/911 full local tests; all 18 actual native shipping HTTP checks. v060 specifically repaired an M01 raw frontier GLB 404 in ordinary shipping (not a game-mechanics change). Repository source update to v061 is a separate transport. |
| Separate work, not in v061 live | v062 implementation candidate: Group E/F and HUD; M13 C01 physical grav-car independent audit | Isolated integration and QA evidence only, not a declaration of release. Exact final joint candidate, deployment and actual visuals must be verified separately. |
| Not accepted yet | Manual full campaign, physical Android, performance, art and game feel | No verified end-to-end human playthrough of all 49 source phases; no physical Android device, APK compile for the current version, GPU frame-time/FPS or device-rendered visual acceptance. Prior v059 screenshot evidence is historical, not post-v060 proof. |

The approved normal preview is an explicit **`campaignProfile=production`** profile using the original campaign/save logic; legacy bare launch still exists. QA mode uses temporary isolated saves and direct native mission/phase access (18 missions, 49 source phases). QA selection does not establish prior campaign completion, bypass genuine alternate receipts, alter normal progression or authorize extra rewards. `chapterWorlds=0` and individual feature opt-outs retain intended stock fallbacks.

The 18 approved worlds are distinct pinned native ground geographies, not 18 completely rebuilt stories. Flight, vehicle or other phase adapters can own the visible frame; the underlying chapter ground map is not falsely counted as the displayed flight terrain. Mission variety acceptance requires objectives, world changes, meaningful choices, original authority and actual execution, not recolored repeated combat.

## 2. Chapter implementation and remaining acceptance

This table describes the visible/physical routes in v061 and the remaining Bible intention. "Implemented" means source-level/verified bounded route, not a completed release-ready chapter.

| Chapter | Verified source-level route in v061 | Remaining design or acceptance work |
|---|---|---|
| M01 — The Last Order | Native archive district gantries, original wave/extraction, dock passage and assisted docking prelude. v060 shipping repair restores the required raw GLB. | Opening escape as a fully authored journey with boarding, civilian context and cinematic pacing; device check. |
| M02 — The Paper Glider | Sunstone terrace approach, quiet survey alternative, physical glider interaction and native canyon support. | Early courier race remains a source flight sequence; polish retrieval/repair pacing and full continuity. |
| M03 — Sunstone Pass | Distinct canyon depot, original convoy flight, v061 physical ground choice consequences through relay/convoy operations. | Further branch route variety, civilian rescue/pursuit staging and uninterrupted flight-ground playthrough. |
| M04 — The New Map | Physical Lumen gate calibration before original guardian; source choices preserved. | Deeper omitted-map evidence, guardian choreography and visual storytelling. |
| M05 — Broken Relay | Native Meridian market, source archive walk, physical witness pursuit/intercept and original archive reach. | Final evidence and precise timestamp narrative/readability, natural character animation and quest flow. |
| M06 — The Unmarked Dead | Native damaged gantries and supported rescue routes; genuine three-resident physical rescue, native civilian rig where supported. | Original wave fallback remains; richer carry/medical assistance and environmental consequences. |
| M07 — The Hollow Gate | Copper-channel native geometry and physical distribution/restraint interaction; original reward and fallback. | Continuous chamber approach and clearer visual/mechanism storytelling. |
| M08 — The Price of Loyalty | Station security access, native observatory dock; actual hoverbike route and boarding with original source handoff. | Distinct original guardian behavior plus cinematic ship boarding polish. |
| M09 — Beyond the Known Sky | Quiet discovery, lunar-crater native scene, survey flyby and observatory physical map route. | Full integrated landing/exploration continuity, flight excitement without mandatory repeated combat, actual visual acceptance. |
| M10 — A City on Loan | Native rescue depot, controllable rover, v061 physical three-freighter airlift and native shelter defense positions. | Distinct shelter defense pacing and route consequences; no claim of complete seamless evacuation. |
| M11 — Three Roads | v061 physical Prism Relay crossing; genuine prior receipt and Masswright nonlethal anchor resolution with source settlement. | Final gravity character spectacle, authored cinematics and player feedback; no real-world physical-force claim. |
| M12 — The Open Horizon | Dry terrace survey, actual water restoration and peaceful farewell, preserving original ending and fallback. | Final water rendering, community world change and cinematics, human playtest. |
| M13 — Blank Spots on the Chart | Orbital survey station, source grav-car prelude, actual chart interaction and v061 binary-moon survey. | Dedicated native C01 four-wheel grav-car work independently audited, **not in live v061**; continuous race-survey handoff and tactile vehicle feedback. |
| M14 — The Choir Below | Distinct upper/lower vault gallery, supported ramps/steps, optional hop/locomotion; existing archive relay/warden source. | Group F worker rescue + timed relay pulse are verified in isolation but **not in v061**; no inverted-gravity claim. Native Warden fight and final game feel remain to validate. |
| M15 — Three Roads, Rebuilt | Restored community/canal, physical recovery and original Taro/Lira local dialogue with verified receipt. | QA-only cabin closure in Group F, not v061 or normal campaign; refit and departure continuity, no second glider or reward. |
| M16 — The Last Blank Spot | Native mirror district, existing mirror crossing rehearsal and actual Last Gate reach. | Group E physical mirror pursuit and strict Choir movement-pattern encounter verified in isolation, not v061. Full native boss feel and aftermath. |
| M17 — When the Sky Falls In | Native Vale Prime geography, original defend/Vayan sequence and physical post-source escape with verified original result. | Group E core stabilization not v061; continuous rescue/stabilize/incursion and original boss behavior, dramatic escape presentation. |
| M18 — The Last Road | True Wayfinder terrace, explicit nonlethal finale and physical epilogue; original hopeful canon and source fallback. | Verify all learned mechanics/readability, ending continuity and natural performances through an actual full campaign. |

For exact source phase IDs/types/objectives, selected v060/v061 per-phase flags, and unselected runtime alternatives, use the [49-phase versioned status CSV](v061_phase_status.csv). The [underlying authored geography rollout](../../docs/chapter-geography-rollout.md) and [source phase map](../../docs/chapter-geography-phase-map.csv) retain historical technical provenance. The source storyboard manifest is [here](../../docs/mission-storyboard-manifest.md). Phase-specific selections in the CSV deliberately exclude cross-phase visual flags; the actual source registry remains authoritative.

## 3. Chapter acceptance checklist

1. Enter each native phase in a normal campaign, and separately through the QA selector. Verify active visible owner/geometry, relevant source checkpoint and temporary save isolation.
2. Complete the real mission objective through player input, supported collision, actual interactions and genuine source receipts. Test each branch and timeout, failures, pause/retry/quit, asset-unavailable fallback and subsequent native phase handoff; no duplicated choice, unlock, currency or rank.
3. Render and play on actual Android/browser devices. Test touch and keyboard/gamepad, simultaneous move and look, landscape/portrait, camera collisions and avatar contact; record frame-time distribution, loading, thermal behavior and memory/resource growth. Software harnesses and offline asset views are not human acceptance.
4. Finish art direction and feel: distinguish districts, not palette swaps; human proportions, grounded locomotion, expressive animation, meaningful encounter choreography; intentional subdued stylized rendering and readable camera/HUD. Use existing original characters/assets rather than copying reference works.
5. Preserve continuity: Verrin's individual character, Jora's established canon, Taro distinct from the Glider Child, Copper Compass motif, choices and hopeful ending. The authored Bible is a creative target; any changed narrative must be a deliberate tracked design decision, not a side effect of integration.

## 4. AI collaboration and repository handoff

- Primary gameplay authority: [story.js](../../game/src/story.js), [game.js](../../game/src/game.js) and [prototype registry](../../game/src/prototypeRegistry.js). Read exact branch before writing; phase IDs and guards are part of the contract.
- Asset authority: [manifest](../asset_manifest.csv), [asset summary](../asset_summary.json), [environment catalog](../assets/Shattered_Orbit_Environment_Master_Catalog_v001/Shattered_Orbit_Environment_Master_Catalog_v001.md), [character + vehicle catalog](../assets/Shattered_Orbit_Character_Vehicle_Master_Catalog_v002/Shattered_Orbit_Character_Vehicle_Master_Catalog_v002.md). Static assets and historical prototype coverage do not prove live mission completion.
- Coordinate one owner per non-overlapping task. Freeze source tree and hashes, review patch, independently rerun relevant stock/native regressions, then promote. Do not recreate a known protected reference or substitute an unverified engine. Preserve Three.js, existing GLBs, original source saves, rewards, choices, and legacy fallback.
- The production-assets branch has guarded CI and documentation changes are separate from runtime transport. No public APK or public release follows merely from the Bible update.
