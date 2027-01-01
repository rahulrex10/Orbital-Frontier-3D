# Tri-Eye counters and shield impact

Development review · 1 January 2027

| Reference | Git object |
| --- | --- |
| Parent on development | `77c185dcaf1358e6a1802f1d32318b651ed71c92` |
| Parent tree | `19a08ff5ea5dbb41d1815efdc48b27d0ff8be23e` |
| Runtime source | `3ad2c978462a7b21d9338368be20c1736f1cff29` |
| Game tree | `a255e16ab5fe1e3dcb5819cd80e5725f594cf242` |

## What changes in a fight

M08 P02 Warden Prime and M17 P04 S-9 Vayan share one beam clock. The three emitters track for 1.02 seconds, then hold their origins and mark for the final 380 ms. The ground ring shows the 0.98 m hit radius. The HUD counts open paths during tracking and reports full cover. A moving barrier can still cut a locked beam. Reduced motion removes the shrinking ring and impact flare.

- Step outside the mark, dash or get behind cover. Each open beam contributes ten points to one hit. No beam damage goes through a fully blocked line.
- Face the boss and tap Block (B) in the last 180 ms to parry, or hold for a normal block. The all-round dome comes up after 450 ms. The existing shield meter pays once per volley.
- A clear reflected hit opens the core for 1.4 seconds using the boss's existing stun state. If a barrier blocks the return to the core, a successful parry protects the pilot without opening the core.
- Stagger, stun, shield, duel and competing attacks cancel an unfinished shot. A recovering boss gives a new warning. A guarded or invulnerable pilot also avoids the shared heavy slam launch.

The changes use the original combat damage and reward paths. No changes to mission scripts, GLBs, progression, saves, CI or release configuration.

## Verification

Four checks failed against the parent before the fix. Stun did not interrupt a beam, slam could start during a volley, a successful block still launched the pilot and locked emitters drifted. All four pass in the new suite.

| Check | Local result |
| --- | --- |
| Ordinary web build | 128 files, including raw frontier.glb |
| Game script | Passed including Tri-Eye in the default test list |
| Focused tests | 86 passed including 12 Tri-Eye tests, plus resonance, Sentinel, Vayan actor, Vale, HUD, input, loyalty and Android profiles |
| Shipping geography | 11 passed |
| Compiled launch profiles | 1 passed using the HTTP and null WebGL harness |
| Chromium layout fixture | 12 sizes including 320 × 568 and 432 × 243, each with and without lock. Checked warning, boss bar and radio against touch controls plus button center hits |

Chromium 156 with SwiftShader, direct temporary QA entry. Warden Prime at 480 × 270 took 30 reflected damage and entered stun. The pilot kept 100 HP and 49.5 shield. Against Vayan at 320 × 568, a synthetic touch hold blocked all three rays, leaving 100 HP and 30 shield. Release triggered Cyclone. These are encounter checks. Full story routes and phone balance remain open.

The first browser runs used runtime commit `4bb25ec`. Locking a boss reserved 36 px for the hidden secondary target bar. The final portrait CSS adjustment removes that space, with the same compiled JS digest. The final HUD and input subset passed 29 checks and the compiled launch check passed again.

The baseline first unguarded volley took 30 HP from each pilot. The before and after inputs differ. The gameplay captures used temporary QA entry with synthetic input at DPR 1, shadows and grading off, PS2 mode on. The separate layout fixture used the built HTML and CSS with a long sample radio line. No gameplay result is inferred from a layout fixture.

## Reproduction

```sh
npm ci --ignore-scripts
npm run build:game
npm run test:game
node --test --test-concurrency=1 game/test/{tri-eye,resonance,sentinel-duel,vayan-actor,mobile-focus-input,pause-hud-clearance,loyalty-runtime,m17-native-vale,android-launch-profile,android-launch-built}.test.mjs
npm run test:shipping-geography
npm run test:android-launch-built
npm run serve:game
```

Use `?qaMissionSelect=1&debug=1`, select the boss phases above and inspect `combatStatus().volley`. Check the fixed mark after lock, move out, guard early, then retry and tap near impact. Check a pillar between the pilot and boss. The return path and each emitter use separate line tests. Verify the stage handoff and shield reset on a fresh attempt.

## Still open

Human story progression through both missions, sustained touch controls, edge cutouts, low-end phone performance and difficulty need physical-device review. The checkpoint covers local work. GitHub builds and branch readback are tracked separately.
