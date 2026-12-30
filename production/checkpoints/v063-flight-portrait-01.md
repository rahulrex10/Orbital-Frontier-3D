# Portrait flight HUD

Development parent `50a01f8e299c02cf0c5d67264f719d77e59c6fd7`. Expected remote main base `e1c82095a52bca4182a3818779bf01fce3c5c967`. Game tree `345db029678628f2082a2604d59c553bb1d7b710`.

The first M11 portrait capture showed the next boost bearing over the meter bounds and the control hint behind the missile button. Separate columns and a higher hint now keep those elements apart. This is a CSS-only follow-up to [later mission routes](v063-later-routes-01.md). It retains all story, save and control logic.

Chromium 156 SwiftShader, DPR 1. Synthetic touch selector entries and keyboard steering in the standard M09, M11 and M13 crossings. The next-ring guide cleared the meter, count, badge, pause and placement at 640×360, 480×270 and 390×844. The portrait hint cleared the touch buttons in all three. Sampled WebGL frames with intermediate draws suppressed. Direct entry did not exercise the M13 grav-car or finish the missions.

After rebuilding, seven shipping checks and the compiled launch check passed. The local signed stock QA APK uses `io.orbital.frontier.qa` with v2 signing. All 124 packaged web files match. SHA-256 `aa979c0424519ff9bd4d07f31ec73847f938787f7bd821fc6c0451d988f09589`, 65633048 bytes. Local builds have a different certificate from hosted builds. Physical Android, native hardware performance, the public build and full campaign remain unverified.
