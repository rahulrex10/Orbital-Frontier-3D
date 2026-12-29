// Run only after npm run build:game or npm run build:lab.
process.env.SHIPPING_GEOGRAPHY_DIST='1';
await import('../game/test/chapter-world-preload.test.mjs');
