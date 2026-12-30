# Opening sectors 01 · 2026-12-30

The parent is the Resonance combat commit `83bd953ef409bfe20af8a8796a505305f910a795` (tree `f0201c7d2e2719790d95bd9b6ff0f467687fd543`). The two commits build on `5cf68602a50f90221dcc321ef72beb32496f9fa4`. The tested game tree is `50d8fc8996121df9fe48268b7ab2b4fd8314e1c3`.

## Cause and changes

All six native ground phases shared the same start (0, 0.17, 11), facing north. Ordinary launches could also use the shared arena. Campaign entry requests the first six native maps, respects the chapterWorlds=0 opt-out and keeps the existing fallback when assets fail. The entry camera and first patrol now follow each map's approach. M01 retains its teaching encounter. Retry restores the phase position and bearing.

The four standard flights shared two biome kits. Dock Three now climbs through station ribs, Sunstone bends around cliff banks, Atlas escorts above freight rails and Meridian changes altitude between city towers. Gates steer the pilot. Scenery stays outside the steering envelope. The renderer borrows existing chapter meshes and retains the original kit when unavailable. No GLB, save, progression, choice, scoring or mission order changes.

## Reproduction

- Run `npm run build:game`, `npm run test:game` and `npm run test:shipping-geography`.
- Run `node --test game/test/opening-sectors.test.mjs` for the six real chapter meshes, checkpoint restart, eight steering runs and entry policy. Each flight uses public control inputs and the simulation's own win condition.
- At 720×405 in Chromium, use `?qaMissionSelect=1&chapterWorlds=1&debug=1`. Select ground M01.C01, M02.C02, M03.C02, M04.C01, M05.C01 and M06.C01, then standard flight M01.C03, M02.C01, M03.C01 and M05.C02. Compare to the parent with the same query. The temporary selector is for direct entry. An optional story sequence such as the M05 pursuit can take priority under a different profile.
- A local offline `:app:assembleQa` produced a v2-signed `io.orbital.frontier.qa` package. All 124 web assets matched the build, including raw frontier.glb. The APK is excluded from Git.

## Scope of verification

Direct phase captures use Chromium 156 and SwiftShader. Automated steering at 30 and 60 Hz cleared all 44 gates in each run across the four routes. Those are simulation input rates. Hardware performance, physical Android input, end-to-end campaign play, balance and optional story transitions need human review. No release or deployment is part of this checkpoint.
