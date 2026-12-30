import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {PRODUCTION_FLAGS,PREVIEW_FLAGS,PROTOTYPES,productionCampaignEnabled,resolvePreviewSearch,enabledRuntimeFlag} from '../src/prototypeRegistry.js';
import {qaMissionEnabled} from '../src/qaMissionSelect.js';import {chapterWorldReview} from '../src/chapterWorld.js';import {MISSIONS} from '../src/story.js';
const main=await fs.readFile(new URL('../../mobile/app/src/main/kotlin/io/orbital/frontier/MainActivity.kt',import.meta.url),'utf8');
// Parse the exact Kotlin branch literals, not a second independent query configuration.
export function launchEntries(source=main){
 const rule=source.match(/private val entry = "https:\/\/\$host\/index\.html" \+ when \{\s*BuildConfig\.QA_SESSION -> ([\s\S]*?)\s*BuildConfig\.FLAVOR == "preview" -> "([^"]*)"\s*BuildConfig\.DEBUG -> "([^"]*)"\s*else -> "([^"]*)"\s*\}/);
 assert(rule,'fixed QA > debug > release entry branches');assert.match(rule[1],/^"[^"]*"(?:\s*\+\s*"[^"]*")*$/);
 const base='https://appassets.androidplatform.net/index.html';
 return {qa:new URL(base+[...rule[1].matchAll(/"([^"]*)"/g)].map(r=>r[1]).join('')),preview:new URL(base+rule[2]),debug:new URL(base+rule[3]),release:new URL(base+rule[4])};
}
test('fixed wrapper entries retain local secure origin, QA precedes debug, release unaffected; no external navigation or lab',async()=>{
 const {qa,preview,debug,release}=launchEntries();
 assert.equal(preview.search,'?shatteredOrbitPreview=1&m17Escape=1');
 assert(!qaMissionEnabled(preview.search));
 assert.equal(debug.search,'?campaignProfile=production');assert.equal(release.search,'');assert(!qa.searchParams.has('campaignProfile'));
 for(const u of [qa,preview,debug,release]){assert.equal(u.origin,'https://appassets.androidplatform.net');assert.equal(u.pathname,'/index.html');assert(!u.hash);}
 assert.match(main,/view.url != entry/);assert.match(main,/game\.loadUrl\(entry\)/);assert.match(main,/shouldOverrideUrlLoading\(view: WebView, request: WebResourceRequest\) = true/);assert.match(main,/url\.scheme == "https" && url\.host == host/);assert.match(main,/allowFileAccess = false/);assert.match(main,/allowContentAccess = false/);assert.match(main,/mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW/);
 const gradle=await fs.readFile(new URL('../../mobile/app/build.gradle.kts',import.meta.url),'utf8');
 assert.match(gradle,/defaultConfig \{[\s\S]*?applicationId = "io\.orbital\.frontier"[\s\S]*?buildConfigField\("boolean", "QA_SESSION", "false"\)/);
 assert.match(gradle,/create\("qa"\) \{[\s\S]*?initWith\(getByName\("debug"\)\)[\s\S]*?applicationIdSuffix = "\.qa"[\s\S]*?buildConfigField\("boolean", "QA_SESSION", "true"\)/);
});
test('launch query actual registry selects all accepted production/QA features; all 18 native geography and QA selector only in QA',()=>{
 const {qa,debug,release}=launchEntries(),qp=qa.searchParams;
 assert.equal(qp.get('qaMissionSelect'),'1');assert.equal(qp.get('chapterWorlds'),'1');assert.equal(qp.get('shatteredOrbitPreview'),'1');
 assert.equal(new Set(qp.keys()).size,[...qp.keys()].length,'no duplicate query flags');for(const [key,value] of qp){assert.equal(value,'1');assert(['qaMissionSelect','chapterWorlds','shatteredOrbitPreview','artV003','m13MaterialV002','escortRelay','m09SurveyFlyby'].includes(key)||PROTOTYPES[key]);}
 const expanded=resolvePreviewSearch(qa.search),prod=resolvePreviewSearch(debug.search);
 for(const key of [...PRODUCTION_FLAGS,...PREVIEW_FLAGS])assert.equal(new URLSearchParams(expanded).get(key),'1',key);
 for(const key of PRODUCTION_FLAGS){assert.equal(new URLSearchParams(prod).get(key),'1',key);if(PROTOTYPES[key])assert(enabledRuntimeFlag(key,prod),key);}
 assert(productionCampaignEnabled(debug.search));assert(!productionCampaignEnabled(qa.search));assert(!productionCampaignEnabled(release.search));
 assert(!PRODUCTION_FLAGS.includes('m15CabinClosure'));assert(enabledRuntimeFlag('m15CabinClosure',qa.search));assert(!enabledRuntimeFlag('m15CabinClosure',prod));assert(qaMissionEnabled(qa.search));assert(!qaMissionEnabled(debug.search));assert(!qaMissionEnabled(release.search));
 assert(!enabledRuntimeFlag('missionLab',qa.search));assert(!enabledRuntimeFlag('missionLab',debug.search));assert.equal(resolvePreviewSearch(release.search),'');
 assert.equal(MISSIONS.length,18);assert.equal(MISSIONS.reduce((n,m)=>n+m.phases.length,0),49);
 for(let i=0;i<18;i++){assert(chapterWorldReview(prod,i));assert(chapterWorldReview(expanded,i));assert(!chapterWorldReview(release.search,i));}
});
