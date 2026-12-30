# Main integration 01

This merge joins main `ebce0211df6c845d0903d9abd5e425224e64f013` (tree `9c73d41ef77c9679070537d5ddbe0c382129f3cd`) with production-assets `2cd6714aa7635d72bbe780ac8607e28ce3f042cc` (tree `29e89cc732a56f1a9a28afecfc957c06c37dcf07`). The tested game tree is `34e9b2df43627aceb0f8e120b0c82ab9c9861eed`.

## Resolution

The native campaign, Resonance combat and opening routes use the latest production-assets implementation. The merge retains main's sector palettes, rendering budgets, reduced-motion handling, exploration and lighting. The chapter loader passes the sector palette to native worlds and the fallback arena. Existing production assets and the design library remain unchanged.

Stock debug opens the reviewed production campaign. Preview debug keeps its own package and preview entry. Stock QA uses the separate .qa app ID and temporary selector. Stock release keeps its bare entry. No deployment or release is part of this merge.

## Local verification

- Web build and core game suite passed. The 82 focused checks, 7 shipping checks and 9 Android profile and selector checks overlap.
- Chromium 156 with SwiftShader at 480×270 rendered direct QA entries for M01.C01, M03.C01 and M17.C01.
- Offline Gradle assembled stockDebug, previewDebug and stockQa. All three signatures and the 124 web files in each package were verified.
- The full campaign, human playthroughs, physical Android and hardware performance remain unverified. No public APK is included.

## Reproduction

Run `npm run build:game`, `npm run test:game` and `npm run test:shipping-geography`. Check the launch modes with `node --test game/test/android-launch-profile.test.mjs game/test/android-launch-built.test.mjs game/test/qa-console-owner.test.mjs`. From mobile, run `./gradlew :app:assembleStockDebug :app:assemblePreviewDebug :app:assembleStockQa --no-daemon`.
