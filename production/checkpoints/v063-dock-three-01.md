# Dock Three camera and touch controls

Parent `e1c82095a52bca4182a3818779bf01fce3c5c967`, tree `d8bfe0a539d6d7dffeb96e26a811d2f6bf1e3986`. Game tree `a41e001714061b43a0a254ca7ff32a604ca76394`.

## M01.C03

- At 390×844 the previous view lost most of the Kestrel beyond the left edge. The new view frames both the ship and collar. The camera moves to a three-quarter view as the gap closes and holds that composition through the archive cut. Reduced motion keeps a fixed camera.
- At 480×270 the instructions overlapped Assist. A compact readout gives directional corrections and the active buttons now have at least 44 CSS pixels of height at the sampled sizes. Both roll directions stop on release. Docking does not latch sprint. Ground toggle aim and sprint remain available.
- Under concurrent browser load the shared optional preload budget expired before Dock Three could start. The two pinned files now start alongside the pilot. Existing size and hash checks, timeout and transit fallback remain in force. Slow loads can still time out.
- The original crossing, two prerequisite receipts, optional skip, save and reward rules stay in place. This checkpoint covers the current alignment sequence. The separate physical boarding work still belongs to its integration owner.

## Verification

Chromium 156 with SwiftShader and emulated touch, Android QA URL plus debug, M01.C03 direct entry at 480×270, 390×844 and 720×405. Pause, restart, Assist, manual latch confirmation, archive and departure returned to the crossing. This is an assisted QA route. It does not prove the earlier objectives, manual alignment, the full crossing or physical Android behavior.

Run `npm run build:game`, `npm run test:game` and `npm run test:shipping-geography`. Run `node --test game/test/{docking-runtime,mobile-focus-input,m01-chapter-native,preview-preset,optional-asset-load,touch-lock-presentation,pause-hud-clearance,android-launch-profile,android-launch-built,qa-console-owner}.test.mjs` in Bash. Game suite passed, 61 focused checks and 7 shipping checks passed on the isolated rerun. A concurrent run during Chromium and Gradle activity failed M01 fetch and M14 deadline checks. Treat cold starts under load as unresolved. Full campaign regression remains open.

From mobile, run `bash gradlew --offline :app:assembleStockQa --no-daemon`. Local QA APK `io.orbital.frontier.qa` verified with v2 signing, zip alignment and 124 identical web files. SHA-256 `74c6349083afc9aa73534387b3048bffb217df8ac529a29939e78b607622773c`. Hosted runners may use different debug keys. No release or web deployment.
