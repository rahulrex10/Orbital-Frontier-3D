// Source-derived data: game/src/story.js at cb443892. Current type names are
// metadata only; the proposed route descriptors are not implemented gameplay.
const rows=[
 ['The Last Order',120,['wave','reach','crossing:transit'],['observatory_escape','docking','ring_transit']],
 ['The Paper Glider',150,['crossing:race','wave','reach'],['sunstone_walk','glider_recovery','beacon_delivery']],
 ['Sunstone Pass',180,['crossing:escort','defend'],['convoy_arrival','shuttle_decision','relay_recovery']],
 ['The New Map',220,['wave','boss'],['chart_survey','route_choice','observatory_exit']],
 ['Broken Relay',240,['wave','crossing:dogfight','reach'],['archive_approach','timestamp_choice','signal_recovery']],
 ['The Unmarked Dead',260,['wave','rescue'],['industrial_descent','shelter_rescue','return_route']],
 ['The Hollow Gate',290,['wave','boss'],['copper_chamber','gate_encounter','gate_departure']],
 ['The Price of Loyalty',340,['wave','boss','crossing:race'],['observatory_deck','orbital_bike_chase','escape_route']],
 ['Beyond the Known Sky',380,['wave','crossing:transit','reach'],['moon_exploration','gravity_passage','crystal_observatory']],
 ['A City on Loan',420,['crossing:escort','defend','defend'],['evacuation_arrival','shelter_alpha','shelter_bravo']],
 ['Three Roads',480,['crossing:dogfight','boss'],['prism_approach','floating_rock_traversal','masswright_encounter']],
 ['The Open Horizon',600,['wave','boss'],['ring_dam_dry','water_restoration','warden_resolution']],
 ['Blank Spots on the Chart',660,['crossing:race','reach','wave'],['crystal_race','observatory_spur','chart_upload']],
 ['The Choir Below',720,['wave','defend','boss'],['vault_traversal','choir_choice','rescue_exit']],
 ['Three Roads, Rebuilt',820,['crossing:escort','rescue','boss'],['market_homecoming','orbital_car_chase','workshop_resolution']],
 ['The Last Blank Spot',1000,['crossing:dogfight','reach','boss'],['rift_arrival','last_gate','choir_revelation']],
 ['When the Sky Falls In',1200,['wave','reach','defend','boss'],['vale_incursion','shield_console','vayan_resolution','evacuation_escape']],
 ['The Last Road',1500,['wave','reach','boss'],['rebuilt_terrace','hollow_gate','hopeful_resolution']]
];
const choices={
 M03:{id:'ch03_shuttle',legacyIndex:1,proposed:'shuttle_decision',timeout:15,A:['saved_shuttle',75],B:['boosted_atlas',90]},
 M04:{id:'ch04_chart',legacyIndex:0,proposed:'route_choice',timeout:14,A:['kept_old_branch',80],B:['locked_standard',100]},
 M05:{id:'ch05_timestamp',legacyIndex:0,proposed:'timestamp_choice',timeout:14,A:['broadcast_raw',90],B:['sealed_vault',85]},
 M14:{id:'ch14_choir',legacyIndex:1,proposed:'choir_choice',timeout:15,A:['broadcast_choir',120],B:['archived_choir',140]},
};
const pad=n=>String(n).padStart(2,'0');
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))freeze(v);}return x;};
export const RANK_BONUS=freeze({S:300,A:180,B:90,C:40});
export const CATALOG=freeze(Object.fromEntries(rows.map(([title,reward,current,proposed],i)=>{
 const id='M'+pad(i+1),choice=choices[id]??null;
 const legacy=current.map((mode,j)=>({id:id+'.C'+pad(j+1),legacyIndex:j,mode,implemented:'current-source',choice:choice?.legacyIndex===j?choice:null,optionalAssets:[],fallback:null}));
 const plan=proposed.map((name,j)=>({id:id+'.P_'+name.toUpperCase(),legacyIndex:null,mode:name,implemented:'proposed-only',choice:choice?.proposed===name?choice:null,optionalAssets:[id.toLowerCase()+'_'+name+'_art'],fallback:'simple_objective'}));
 return [id,{id,index:i,title,reward,legacy,proposed:plan}];
})));
export function missionById(id){return typeof id==='string'&&Object.hasOwn(CATALOG,id)?CATALOG[id]:null;}
export function phaseById(mid,route,id){const m=missionById(mid);return m&&['legacy','proposed'].includes(route)?m[route].find(p=>p.id===id)??null:null;}
export function legacyAlias(missionIndex,phaseIndex){const m=Object.values(CATALOG)[missionIndex];return m?.legacy[phaseIndex]?.id??null;}
