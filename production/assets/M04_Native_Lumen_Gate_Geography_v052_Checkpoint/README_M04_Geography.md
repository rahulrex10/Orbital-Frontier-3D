# Native M04 Lumen gate geography — corrected QA checkpoint
- Starting game commit: v052 90f8e186d641b6da3c5c5d1ed5ab40d72c981eee.
- Cumulative earlier M03 and M12 geography applied on exact v052, creating local prerequisite 91fe752e56b1da885562cbe7dd17457550973397.
- M04 final source commit a2d97470fa59539052b3331aac5e6e4246b14a73, tree 9d429befd887b177e7e32fc0efd63e35c91395f8.
- Apply M04_additive_geography.patch only after cumulative corrected M03/M12; M04_M03_M12_cumulative_v052_geography.patch directly on exact v052. Tested cumulative apply-check on original v052.
- QA preview only with chapterWorlds=1 (or shatteredOrbitPreview=1 default; chapterWorlds=0 disables). Ordinary campaign remains unchanged. Native M04 two choice markers, all 5 source pad directions/powers/positions, 2/4 sentry waves, Warden boss, original prelude and canonical rewards conserved.
- 40/40 focused tests across M03/M12/M04 geography and M04 original prelude/source ownership; ordinary web build passed. 137 safe spawn slots, 50 collision boxes, original overhead cap collision, five actual authored assembly parts, 9,208 visual triangles and 34 mesh primitives. Offline export of actual current Three.js geometry and two CPU Cycles renders; not browser images/FPS, physical Android playtesting or complete M04 mechanic acceptance.
- Source choice checkpoint deduplicates only exact source receipt. Missing/invalid/aborted asset load retains stock world with QA diagnostics. Other gameplay tasks, v053 and branch/preview deployment untouched.
- Real development work remaining: physical shifting-channel calibration puzzle and distinctive Warden encounter beyond native source behavior; final animation/art and browser/mobile player acceptance. No claim that all mission diversity is done.
