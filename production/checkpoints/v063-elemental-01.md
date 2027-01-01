# Elemental strikes and cover

Development review · 1 January 2027

| Reference | Git object |
| --- | --- |
| Parent on development | `6dcbec73ccff2628bc344f5d1b413a13e323fc50` |
| Parent tree | `8b6a79ce662c864c2083ad72e2e6c248b582fd5c` |
| Runtime source | `ea5d41bb5c2a55b26906449780a16a2acbeadebc` |
| Game tree | `8c87310d49ff66c60e6544f4b3d6a71d642dbddc` |

## Playing the changes

In a wave, defense or boss phase, tap Skills or press K. Choose an affordable skill to cast it. A skill on cooldown can still be equipped. The menu shows its range and the active cast button counts down to impact.

| Skill | Aim and timing |
| --- | --- |
| Solar Lance | One 3.5 m burst at 0.87 s. The outside ring holds its radius while the inside ring contracts. |
| Ashfall | Three 3 m bursts at 0.85, 1.43 and 2.01 s. Spread marks across separate groups before reusing nearby enemies. Repeated hits at one point share a countdown. |
| Cinder Cleave | The forward half-circle shows 6 m of reach before the 0.21 s strike. The swing keeps the contact direction as the pilot recovers. |

The pilot's explicit lock or sight has priority. Otherwise a frontal candidate is preferred over a closer rear candidate. Targets must be within 25 m. Untargeted orbital casts still support clear ground 5 m ahead. A direct aim blocked by cover or out of range gives feedback and leaves the energy and cooldown untouched. A valid mark stays on the ground even if the enemy moves. Another enemy can move into the blast. A moving obstruction can intercept an individual drop after commitment.

The roof check covers the 9 m descent through existing collision proxies. Horizontal damage still tests line of sight from the burst and includes each enemy's collision radius. Ground rings show nominal range on the sampled plane. They do not trace every ledge or draw the shadow behind a wall. Reduced motion retains the outside boundary and omits the shrinking timer.

## Evidence

Eleven initial regression cases failed on the parent. The final focused run passed 93 checks including all 24 elemental and touch cases. The game script, ordinary build (128 files), 11 geography checks and compiled Android profile harness passed. No changes to GLBs, chapter scripts, campaign saves, reward values or Android packaging.

A separate touch regression at 320 × 568 reproduced a generated click landing on Overdrive at (59, 429) after the menu opened on pointer-down. The Skills button now opens on click. Block and Cast retain immediate pointer-down response. One tap opens the menu. A second deliberate selection authorizes the cast.

Chromium 156 with Vulkan SwiftShader, DPR 1, M01 P01 temporary QA entry and synthetic touch. The landscape Solar Lance sample at 480 × 270 showed 0.3 s to impact. At 320 × 568 the corrected Skills menu stayed open at 100 energy until a separate tap selected Ashfall. Its counter advanced through all three drops. These checks cover the encounter controls. Full mission playthrough and physical Android testing remain open.

## Repeat

```bash
npm run build:game
npm run test:game
node --test --test-concurrency=1 game/test/{elemental-strikes,tri-eye,resonance,sentinel-duel,vayan-actor,mobile-focus-input,pause-hud-clearance,android-launch-profile,android-launch-built}.test.mjs
npm run test:shipping-geography
npm run test:android-launch-built
npm run serve:game
```

Open `?qaMissionSelect=1&debug=1`. Select M01 P01, open Skills, cast Solar Lance and wait for recovery. Try Ashfall, then Cinder. Check `combatStatus().strikes` for each mark, radius, time and queued, next, spent or blocked state. A spent mark describes an impact window, not a confirmed enemy hit. Check a covered lock against open ground on the next attempt.

Hardware GPU, physical phone, normal campaign completion and late-wave balance remain open. Hosted artifacts and remote readback are recorded separately.
