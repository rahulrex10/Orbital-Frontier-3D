// Presentation only: read existing ground state; flight edge keeps its native action.
export function updateTouchLockLabel(button,mode,locked=false,blocked=false){
 if(!button)return;
 const state=mode==='flight'?'flight':mode==='gate'?'gate-skip':mode==='survey'?'survey':mode==='worker'?'worker':mode==='pulse'?'pulse':locked?(blocked?'blocked':'locked'):'unlocked';
 const [text,label]=state==='flight'?['MSL TAP','Missile tap']:state==='gate-skip'?['SKIP','Skip optional gate seals']:state==='survey'?['INSPECT','Inspect dry conduit or confirm approach']:state==='worker'?['ASSIST','Assist worker or confirm relay access']:state==='pulse'?['SYNC','Synchronize listening position']:state==='locked'?['LOCKED','Target lock']:state==='blocked'?['BLOCKED','Target lock']:['LOCK','Target lock'];
 if(button.dataset.lockState!==state)button.dataset.lockState=state;
 const span=button.querySelector('span');if(span&&span.textContent!==text)span.textContent=text;
 if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
 if(state==='blocked')button.setAttribute('aria-description','Target temporarily obscured');
 else button.removeAttribute('aria-description');
 if(mode==='flight'||mode==='gate'||mode==='survey'||mode==='worker'||mode==='pulse')button.removeAttribute('aria-pressed');
 else if(button.getAttribute('aria-pressed')!==String(locked))button.setAttribute('aria-pressed',String(locked));
}
export function clearTouchLockLabel(button){
 if(!button)return;
 delete button.dataset.lockState;
 button.removeAttribute('aria-description');
 button.removeAttribute('aria-pressed');
}
