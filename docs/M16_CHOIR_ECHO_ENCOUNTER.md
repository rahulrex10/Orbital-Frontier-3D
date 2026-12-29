# Native boss encounter audit — v051 baseline and M16 Choir echo proposal
Baseline tree `ee2a2cc4bdc14291980643530f7f6a04c4a64ad0`, source archive SHA-256 `57f12012abc3b4e447922c830b9eeb75c550b1d0725c5423301b9e2cd1364640`. Source is authoritative for phase IDs: mission numbers below are 1-based, C01/C02/etc are phase index+1. Bible v3 p35 encounter design and Part II M04–M18 implementation targets guide proposed design, not proof of current gameplay.

## Source findings
The native story has **10 boss phases**. All ten call `startStockBoss`, spawning an enemy based principally on the two generic `brute` and `boss` stat/rig families, at x clamped from the player's x and z=-26. The shared `updateEnemy` brute/boss AI uses chase, slam, charging and (boss) shooting; all share native HP death/removal to complete the phase. M17 already includes additional native skyshackle magnetic shield/sky-collapse behavior (not proof of the entire storyboard core stabilization). Optional preludes and post-result modules add variation but do not by themselves change the original combat phase. M12 and M18 are still identically named THE HOLLOW WARDEN in the baseline native source. Flight ace encounters are separate crossing-controller work; this branch does not rewrite their code.

| Source mission / phase | Native identity & kind | Defining target from Bible (not all implemented) | This branch |
|---|---|---|---|
| M04.C02 The New Map | RELAY WARDEN / brute | inspect omitted routes, restore independent sockets while dodging rotating sweep | audit only; own future encounter |
| M07.C02 The Hollow Gate | GATE SENTINEL / brute | distribution channel alignment rather than repeated duel | separate owner |
| M08.C02 Price of Loyalty | WARDEN PRIME — CAEL'S GUARD / boss | narrow observatory breach, timed escape; not a long arena duel | audit only; preserve existing hoverbike/crossing |
| M11.C02 Three Roads | CONVERGENCE WARDEN / brute | distinct Masswright gravity encounter, allies hold nodes and player verifies | separate owner |
| M12.C02 Open Horizon | THE HOLLOW WARDEN / boss | Ward Echo / optional residual obstruction; peaceful restoration and departure | separate owner; not same finale as M18 |
| M14.C03 Choir Below | CHOIR WARDEN / brute | interpret sentinel timing, protect recordings, rescue worker and accessible route | audit only |
| M15.C03 Three Roads, Rebuilt | ROADKEEPER / brute | moving bridge gate, timing/route switching and safe bypass | audit only |
| M16.C03 Last Blank Spot | THE HOLLOW CHOIR / boss | p35 three readable patterns free recorded voices; Part II VXShip mimic and protect crew during spatial pursuit | this opt-in native boss AI, scoped three-player-motion pattern counters; rival flight and physical crew protection not claimed |
| M17.C04 When the Sky Falls In | S-9 VAYAN — THE SKYSHACKLE / boss | unique existing magnetic boss, core stabilization, evacuation escape | preserve native special mechanics; other owner |
| M18.C03 Last Road | THE HOLLOW WARDEN / boss | opposing ring seal, nonlethal use of learned interactions, hopeful free choices | separate owner |

## Test entry and play
Use the version's ordinary review query and explicitly append `&m16ChoirEcho=1`. The generic preview preset does NOT activate it.
- QA mode direct entry M16 C03 uses prior-phase receipts labeled QA, not campaign completion. Normal progression must first complete real M16 crossing and gate in order. The optional physical Last Gate is unmodified.
- A native Choir boss appears in the existing arena. Complete three read/counter patterns using actual movement (keyboard, pad or touch joystick). Move horizontally 2m; the Choir remembers the actual direction. First retrace the last steps, then record a different or same movement and stand still, then move perpendicular to the third recorded movement. UI gives pattern name, instruction, countdown; native boss charges visually and optional colored shockwaves are suppressed with reduced motion.
- Repeating the sampled pattern or waiting out the counter causes native damage and repeats the current pattern, not victory. Retry resets the pattern progress while carrying the legitimate preceding phase receipt; pause freezes the state's simulation clock.
- Once all three voices release, the actual native boss core accepts ordinary attacks. Unlike stock Warden pursuit, the exposed Choir channels a telegraphed echo at the pilot's actual position. Move 3m from the marked point during the warning to avoid it. Native boss HP, death animation, kill rewards, phase rewards and progression remain authoritative; no fabricated victory or duplicate reward paths.
- The optional AI is synchronous, owned by the spawned native enemy and run token. It adds no scene ownership, templates, async callbacks, or external asset dependencies. Enemy removal and retry use original disposal. Stale callbacks cannot modify the echo state.
- This is a **bounded gameplay implementation**, not evidence of complete M16 Bible Part II rival pursuit and crew escort, nor all-boss completion. Physical-device / browser interaction and visual acceptance remain outstanding. Actual native host function tests exercise entry, core blocking, updateEnemy movement/timeout/pulse and native cleanup with controlled mocks; tests are not screenshots or a game playthrough.

## Next acceptance
Create a distinct full native mode for every remaining generic encounter, preserve source progression, add selected phase visual snapshots and real action-driven completion/failed-retry evidence. User's observed same plaza is separate world composition work; reshading or renaming alone is not completion. Test all eighteen missions' actual scene/objective/controls and compare behavior across phases.

### Independent receipt provenance correction
- Native C01/C02 receipts are immutable, module-issued identities, not structurally matching objects. Exact original source phase references and QA provenance are required. Advance/retry retires the predecessor; native C03 source completion retires the final receipt. Forged, copied, wrong-token, wrong-mode and stale receipts cannot activate the optional boss. Stock fallback is preserved. No changes to choreography, collision or mission geography.
