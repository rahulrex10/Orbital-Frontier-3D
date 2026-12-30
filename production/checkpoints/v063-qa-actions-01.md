# Android QA build and convoy HUD · 2026-12-30

Parent `0538c0e929e5964e9984b161ca022a57b25465e9`, tree `49162ad60b91f7ca6a9663b0b755cf7c63a28e6b`, game tree `920a0c6c50dd84ef544980006a65bfacd8221b33`.

## GitHub build

Use **Actions → Android QA APK → Run workflow** on main. The job runs the web build, regression and shipping checks and assembles only `:app:assembleStockQa`. It checks the QA application ID, selector, signature, alignment and every packaged web asset. The run summary contains the checksum and a download link. The standalone APK expires after 30 days. This workflow cannot create a release.

QA uses the disposable selector save and package `io.orbital.frontier.qa`. A new hosted runner may use a different debug signing key. An in-place upgrade requires matching signatures.

## Verification before push

The local game suite, 33 focused tests and seven geography checks passed. In Chromium 156 SwiftShader, open `?qaMissionSelect=1&chapterWorlds=1&escortRelay=1&debug=1` and select M03.C01. At 480×270 the previous 269 px wide readout covered the target label. The 154 px panel now stops at x=170, before the lock at x=183. The 44 px assist button ends at y=141 above the joystick. The 720×405 entry also clears the target. The projection and flight mechanics are unchanged.

Direct entry checks the HUD. Physical Android, continuous campaign play and sustained target tracking remain open. Hosted run status is recorded by GitHub for the exact commit.
