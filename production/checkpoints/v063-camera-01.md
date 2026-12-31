# v063 · Docking, dialogue and compact HUD

Local branch `development`. The runtime commit is `af42318f1ef729f586d352f06731e92f33b43469` and its game tree is `6233bbf066106b8ccc049f1b6cd1dcd00456f193`. The parent checkpoint was `2ab70f35efb1a287c616cf43981cab5ad3b75c04`, tree `6019b91152512d5c9da9da1dfb8c897a6630420b`. This checkpoint has no hosted build, APK, remote update or deployment.

## Changes

- M04's compact combat layout keeps the radio above the stick and skill row. Below 300 pixels of landscape height it hides the mission tag and temporarily folds the objective description during radio traffic. The title and progress stay visible. Long radio lines can truncate on short screens.
- Dock Three shows each correction, the accepted range and a hold percentage. The camera waits for the first 22 percent of travel before easing sideways. The final matching distance is reserved on approach, eliminating a step backward. The latch and archive use identical viewpoints. Reduced motion fixes the lens and camera position.
- Existing dialogue opens on both actors when available. Reverses leave space ahead of the speaker. Radio lines frame Verrin listening. The portrait fit is retained and reduced motion disables the dolly. There is no new story scene, physical boarding mechanic or mission rewrite.
- Original GLBs, control mappings, source receipts, saves, objectives, rewards and Android packaging are unchanged.

## Verification

Baseline and updated game checks passed. The candidate Node run passed 1064/1064. A focused rerun passed 39/39, geography shipping passed 10/10 and the built Android launch check passed 1/1. The focused checks overlap the larger suite. The game was rebuilt after the compact panel change and all 127 web files matched on ZIP readback.

Chromium 156.0.8078.79, Playwright 1.62.1, DPR 1, ANGLE Vulkan SwiftShader. An isolated browser served only local ordinary build files through intercepted requests. The browser entered the temporary selector with `?qaMissionSelect=1&m01Dock=1&debug=1`. No injected assets, game state writes or completion calls. The four recorded runs have 32 screenshots. Storage was empty at capture time. This does not establish save correctness across the entire game.

| Check | Finding |
| --- | --- |
| M04 selector card, third button, 432 × 243 | Radio bottom moved from y224 to y137. Stick starts at y150, skills at y175. Objective right x143, boss bar left x156. All 12 visible input centres hit the intended buttons. |
| M01 fourth button, 720 × 405 and 390 × 844 | Synthetic taps activated Assist and confirmed latch, optional log, return, departure and handoff to crossing. Orientation changed during approach. |
| M01 Assist off | A second run followed visible labels using synthetic keyboard and mouse events. It reached match and latch, opened the log and departed to crossing. The steering script did not press Assist. |
| M01 compact docking, 432 × 243 | Initial layout fixture found a 15 × 4 pixel panel overlap. The last CSS change reserved both roll targets. Live panel right x282, controls left x298. All six measured centres passed. |
| M01 first button, 640 × 360 | Captured Jora, Verrin and the reverse. Explicitly skipped the remaining dialogue and observed the ground HUD return. |
| Separate HTML fixtures | Ten combat sizes and eleven docking sizes passed. Fixtures exercise CSS with representative text only. They do not play missions. |

The full and Assist-off runs used the build at `c52f8c5`. The final build changed only style.css among 127 output files, specifically the Dock Three panel below 301 pixels in landscape. The compact Dock Three run used this final build. The two file inventories are in the evidence archive. The reported FOV in the browser logs is the main game camera. Docking has its own camera, covered by projection tests.

## Reproduction

Use the repository's pinned dependencies and Node 24. The ordinary web ZIP was read back and compared against all 127 files.

```sh
npm run build:game
npm run test:candidate
npm run test:shipping-geography
npm run test:android-launch-built
node --test game/test/{dialogue-camera,docking-runtime,portrait-cutscene,pause-hud-clearance,mobile-focus-input,android-launch-profile,visual-boot-contract,cael-kestrel-host}.test.mjs
```

For the optional evidence probes, use a local checkout with Playwright, /usr/bin/chromium and the ordinary build. Copy the probe scripts to .git/tmp/cine and run from the repository root. The initial comparison uses the prior build in .git/tmp/cine/before. The scripts do not contact a live game.

```sh
node .git/tmp/cine/play.cjs final hud dock intro
node .git/tmp/cine/play.cjs manual manual
node .git/tmp/cine/play.cjs compact compact
node .git/tmp/cine/layout.cjs
node .git/tmp/cine/dock-layout.cjs
```

The incremental Git bundle requires `687b8a6371f9e8eb2b8a5ee38d6dc60f6037755e` and carries local development history, including earlier motion and enemy work. Camera.patch contains only the changes since `2ab70f3`. Use one of these routes. The patch was applied to a temporary index and checked against the delivery tree.

### Remaining acceptance

Physical Android, human touch and controller steering, balance, uninterrupted missions, full boss clears, other dialogue variants and device performance are open. The separate physical boarding integration remains with its owner.
