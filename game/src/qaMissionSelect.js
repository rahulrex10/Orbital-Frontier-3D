// Explicit disposable QA session. No access to persistent campaign storage.
export const qaMissionEnabled=search=>new URLSearchParams(search).get('qaMissionSelect')==='1';
export function qaPhasePlan(missions,mi,pi,preset){
 if(!Number.isInteger(mi)||!Number.isInteger(pi)||mi<0||pi<0||!missions[mi]?.phases[pi])return null;
 const choices={},prior=missions[mi].phases.slice(0,pi).map((phase,index)=>({phase,index}));
 let currentOutcome=null;
 for(let i=0;i<=mi;i++){
  const c=missions[i].choice;if(!c||i===mi&&c.phaseIdx>=pi)continue;
  const a=preset==='A'||(preset!=='B'&&c.defaultBranch!=='B');const flag=a?c.flagA:c.flagB;
  choices[c.id]=flag;
  if(i===mi)currentOutcome={id:c.id,title:a?c.titleA:c.titleB,flag,reward:0};
 }
 return {mi,pi,prior,choices,currentOutcome};
}
export function freshQaCampaign(defaultSave,missions,plan=null,priorSettings=null){
 const s=defaultSave();s.unlocked=missions.length;s.choices={...(plan?.choices||{})};
 if(priorSettings)s.settings={...s.settings,...priorSettings};
 return s;
}
export function renderQaMissionCards(grid,missions,onStart,doc=document){
 const make=(tag,text,cls)=>{const e=doc.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
 grid.replaceChildren();
 for(const [i,m] of missions.entries()){
  const card=make('section','','mCard qaMissionCard d'+m.district);
  card.append(make('h3','M'+String(i+1).padStart(2,'0')+' · '+m.title,'mTitle'));
  const whole=make('button','START MISSION · INTRO','qaPhaseBtn');whole.type='button';whole.onclick=()=>onStart(i,0,false);card.append(whole);
  for(const [j,p] of m.phases.entries()){
   const label='P'+String(j+1).padStart(2,'0')+' · '+(p.label||p.marker||p.targetName||p.name||p.type.toUpperCase());
   const b=make('button',label,'qaPhaseBtn');b.type='button';b.setAttribute('aria-label',label+' · '+p.text);b.onclick=()=>onStart(i,j,true);card.append(b);
  }
  grid.append(card);
 }
}
