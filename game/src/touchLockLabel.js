// Presentation only: read existing ground state; flight edge keeps its native action.
export function updateTouchLockLabel(button,mode,locked=false,blocked=false){
 if(!button)return;
 const state=mode==='flight'?'flight':locked?(blocked?'blocked':'locked'):'unlocked';
 const [text,label]=state==='flight'?['MSL TAP','Missile tap']:state==='locked'?['LOCKED','Target lock']:state==='blocked'?['BLOCKED','Target lock']:['LOCK','Target lock'];
 if(button.dataset.lockState!==state)button.dataset.lockState=state;
 const span=button.querySelector('span');if(span&&span.textContent!==text)span.textContent=text;
 if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
 if(state==='blocked')button.setAttribute('aria-description','Target temporarily obscured');
 else button.removeAttribute('aria-description');
 if(mode==='flight')button.removeAttribute('aria-pressed');
 else if(button.getAttribute('aria-pressed')!==String(locked))button.setAttribute('aria-pressed',String(locked));
}
export function clearTouchLockLabel(button){
 if(!button)return;
 delete button.dataset.lockState;
 button.removeAttribute('aria-description');
 button.removeAttribute('aria-pressed');
}
