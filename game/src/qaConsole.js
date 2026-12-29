import {PROTOTYPES,enabledRuntimeFlag,sourcePhaseId} from './prototypeRegistry.js';

// Fixtures enter native groups. Never invoke completion or issue rewards.
export function qaCheckpoints(missions) {
  const entries = new Map();
  missions.forEach((mission, mi) => mission.phases.forEach((phase, pi) => {
    const count = phase.groups?.length || 0;
    if (!['wave','defend'].includes(phase.type)) return;
    for (let group = 1; group < count; group++) {
      entries.set([mi,pi,group].join('.'), {mi,pi,group,
        label: sourcePhaseId(mi,pi).canonical+' · '+mission.title+' · Group '+(group+1)+'/'+count});
    }
  }));
  return entries;
}

const goals = {
  wave:'Clear all remaining groups', defend:'Clear all groups with relay intact',
  reach:'Reach the marker (grounded at special route beacons)',
  rescue:'Visit every shelter in order', boss:'Defeat the source boss and finish its death sequence',
  race:'Finish top two or collect five rings', escort:'Protect convoy to finish and satisfy active relay',
  transit:'Cross three rings', dogfight:'Meet kill target and defeat required ace'
};

export function attachQa(missions, search, launch, read) {
  const checkpoints = qaCheckpoints(missions);
  const tools = document.createElement('div');
  tools.id='qaTools';
  tools.innerHTML='<label>Prior choices <select id="qaPreset"><option value="">Story defaults</option><option>A</option><option>B</option></select></label>'+
    '<select id="qaCheckpoint" aria-label="Source group checkpoint"></select><button id="qaGo">Start checkpoint</button>'+
    '<small>Temporary fixtures · full health · earlier groups skipped · optional preludes bypassed for group entry</small>';
  document.getElementById('missionGrid').before(tools);
  const select=tools.querySelector('#qaCheckpoint');
  for(const [id,item] of checkpoints) select.add(new Option(item.label,id));
  const preset=tools.querySelector('#qaPreset');
  const flags=Object.keys(PROTOTYPES).filter(k=>enabledRuntimeFlag(k,search));
  for(const k of ['m09SurveyFlyby','escortRelay','artV003']) {
    if(new URLSearchParams(search).get(k)==='1'&&!flags.includes(k))flags.push(k);
  }
  const pane=document.createElement('section');
  pane.id='qaPane';
  pane.innerHTML='<strong></strong><div></div><button id="qaRestart">Restart entry</button> <button id="qaExport">Export JSON</button><details><summary>Session details</summary><pre></pre></details>';
  document.getElementById('pauseMission').after(pane);
  let entry=null;
  const exports=new Map();
  function start(mi,pi,skip,group=0,branch=preset.value) {
    entry={mi,pi,group,branch};
    launch(mi,pi,skip,entry);
  }
  tools.querySelector('#qaGo').onclick=()=>{
    const item=checkpoints.get(select.value);
    if(item)start(item.mi,item.pi,true,item.group);
  };
  function snapshot(){
    if(!entry)return null;
    let data;try{data=read();}catch{return null;}
    if(!data||data.training||data.mi!==entry.mi)return null;
    const {mi,pi,mode}=data, id=sourcePhaseId(mi,pi);
    if(!id||!missions[mi].phases[pi])return null;
    const ph=missions[mi].phases[pi];
    return {session:'temporary QA',mission:id.mission,phase:id.canonical,alias:id.indexAlias,
      title:missions[mi].title,entry:entry&&{...entry},flags:[...flags],
      prerequisites:[...Array(pi)].map((_,i)=>sourcePhaseId(mi,i).canonical),
      objective:ph.text,sourceGoal:goals[ph.mode||ph.type]||ph.text,
      failure:ph.type==='defend'?'Relay destroyed or player down':ph.type==='crossing'?'Hull loss or unmet flight objective':'Player down',
      ...data};
  }
  function refresh(){
    const s=snapshot();
    pane.hidden=!s||!entry||s.mi!==entry.mi||s.training;
    if(pane.hidden)return;
    pane.querySelector('strong').textContent=s.phase+' / '+s.alias+' · '+s.mode;
    const geography=s.chapterGeography;
    const terrain=geography?(' · Geography: '+(geography.status==='active'
      ?geography.active+(geography.displayed?' (on screen)':' (ground world; phase adapter/flight displayed)')
      :geography.status==='fallback'?'STOCK FALLBACK — '+geography.reason:'stock (QA geography disabled)')):'';
    pane.querySelector('div').textContent=s.sourceGoal+' · '+s.progress.hint+' · Failure: '+s.failure+terrain;
    pane.querySelector('pre').textContent=JSON.stringify(s,null,2);
  }
  function restart(){
    if(!entry)return;
    const {mi,pi,group,branch}=entry;
    start(mi,pi,true,group,branch);
  }
  pane.querySelector('#qaRestart').onclick=restart;
  pane.querySelector('#qaExport').onclick=()=>{
    const s=snapshot();if(!s)return;const a=document.createElement('a');
    a.download=s.phase+'-QA.json';
    a.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));
    const url=a.href;
    const release=()=>{if(!exports.has(url))return;clearTimeout(exports.get(url));exports.delete(url);URL.revokeObjectURL(url);};
    exports.set(url,setTimeout(release,30000));
    try{a.click();}catch{release();}
  };
  function clear(){entry=null;pane.hidden=true;for(const [url,timer] of exports){clearTimeout(timer);URL.revokeObjectURL(url);}exports.clear();}
  window.addEventListener('pagehide',event=>{if(!event.persisted)clear();});
  window.qaSnapshot=snapshot;
  return {start,restart,refresh,clear,matches:mi=>entry?.mi===mi};
}
