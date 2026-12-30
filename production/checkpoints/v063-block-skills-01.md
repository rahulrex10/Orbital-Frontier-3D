# Block and combat skills

Parent `7f082d8f1e9b9ae84704763c547bdf7ea1ad2154`, source tree `f3ed191c825e5ba4177040aa5c090f802aebf97a`, game tree `6bf116ed271f97a0509c91c679f04ca41d926974`.

## What changed

The old touch strip displayed Ward, a move name and Next. A short press could be lost entirely between updates. The new strip identifies Block and Skills. Tapping Block gives a brief guard with the existing opening parry window. Holding forms the dome. Release at full charge for Cyclone if 45 energy is available and cooldown has ended. Cancel, pause, a broken shield or focus loss clears the pending tap. The shield now has larger cells and a luminous edge.

Open Skills to pause combat and inspect the five moves. A card marked Cast executes immediately on return. Equip selects a move while energy is low, the move is cooling down or the pilot is busy. The named button recasts the selected move. Back returns without casting. Cyclone always needs a charged block.

Keyboard controls are B for Block, K for the menu, G to cycle and V to cast. On a standard gamepad use X / Square, D-pad up and D-pad down to block, cycle and cast. No mission scripts, receipts, rewards, save formats or GLB files changed. These controls are for ordinary ground combat, including waves, defense and bosses. Separate story encounters and ship courses keep their own controls.

## Verification

Chromium 156.0.8078.79 used SwiftShader and synthetic touch at DPR 1 in the temporary QA profile. M01 P01 reproduced a missed tap on the old build. It now shows Block and guards. At 480×270 and 390×844 the Skills menu paused combat. Cinder Cleave consumed energy. M17 P01 at 720×405 exercised movement while guarding, shield charge, Cyclone on release, Polearm and pause/resume. Button centers were hittable and the combat strip targets were at least 44 CSS pixels in both dimensions. QA localStorage stayed empty at the sampled points. These were direct phase entries. The final run drew sampled WebGL frames, skipping intermediate draws. Under concurrent build load a separate run hit optional asset deadlines. An isolated rerun loaded both native chapters without those warnings.

The ordinary web build and game suite passed. 62 focused tests passed, including tap, cancellation, depleted Ward, energy, cooldown, simulated gamepad and Android launch checks. 7 isolated shipping checks passed. The local stockQa build has Android v2 signing, package `io.orbital.frontier.qa`, 124 web files compared byte for byte, and SHA-256 `d46fda2da1efea5f69f1fdf9bd9a58fe57dc20772caea3c126830a385eabe90e`.

To repeat, run `npm run build:game`, `npm run test:game`, `npm run test:shipping-geography`, then in Bash `node --test game/test/{resonance,mobile-focus-input,android-launch-profile,android-launch-built,qa-console-owner,docking-runtime,pause-hud-clearance,touch-lock-presentation,flight-input-quarantine}.test.mjs`. Under mobile, run `bash gradlew :app:assembleStockQa --offline --no-daemon`.

Physical Android, real controllers, full missions, boss balance and cold starts under contention remain open. This is a local checkpoint.
