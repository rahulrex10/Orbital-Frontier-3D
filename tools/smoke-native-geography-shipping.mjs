// Run only after npm run build:game or npm run build:lab.
process.env.SHIPPING_GEOGRAPHY_DIST='1';
await import('../game/test/chapter-world-preload.test.mjs');

// The Android wrapper embeds this same directory. Verify the actual output,
// including the gate variant whose source rig matches the relay guardian.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sentinelFiles} from '../game/src/ancientSentinels.js';
import {VAYAN_FILE} from '../game/src/vayanActor.js';
import {WORLD_PROP_MANIFEST} from '../game/src/worldProps.js';

for(const [actor,file] of Object.entries(sentinelFiles)){
  test(actor+' ships the original GLB',async()=>{
    const source=new URL('../production/assets/Shattered_Orbit_Ancient_Sentinel_Character_Bases_v001/'+file,import.meta.url);
    const shipped=new URL('../game/dist/'+file,import.meta.url);
    const [original,output]=await Promise.all([readFile(source),readFile(shipped)]);
    assert.ok(output.equals(original),file+' differs from its production source');
  });
}
test('S-9 VAYAN ships the original GLB',async()=>{
  const source=new URL('../production/assets/S9_Vayan_Skyshackle_Character_Base_v001/'+VAYAN_FILE,import.meta.url);
  const shipped=new URL('../game/dist/'+VAYAN_FILE,import.meta.url);
  const [original,output]=await Promise.all([readFile(source),readFile(shipped)]);
  assert.ok(output.equals(original),VAYAN_FILE+' differs from its production source');
});
for(const [key,meta] of Object.entries(WORLD_PROP_MANIFEST)){
  test(`WorldProp ${key} ships original ${meta.file}`,async()=>{
    const source=new URL(`../${meta.dir}/${meta.file}`,import.meta.url);
    const shipped=new URL(`../game/dist/${meta.file}`,import.meta.url);
    const [original,output]=await Promise.all([readFile(source),readFile(shipped)]);
    assert.ok(output.equals(original),`${meta.file} differs from its production source`);
  });
}
