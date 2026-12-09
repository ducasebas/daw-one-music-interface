import React,{useEffect,useRef,useState} from 'react';
import {tr} from '../shared/i18n.js';
import {BusyStatus} from './BusyStatus.jsx';
import {KeyboardField} from './TouchKeyboard.jsx';

/**
 * 3.28.11 (owner, 9 December 2026: "unlock animatie verbeteren, is nu lelijk en niet geanimeerd"): the settings lock
 * as one calm card. It rises in, PIN dots fill as you type, a wrong PIN shakes the dots once, and on success the
 * shackle lifts and the card fades into Settings. Behaviour is unchanged: the same PIN rules, retry wait and recovery.
 */
export function UnlockPanel({auth,pin,setPin,usable,pending,notice,opened,onUnlock,onClose}){
 const [shake,setShake]=useState(0),tried=useRef(false);
 const failed=!pending&&!opened&&tried.current&&notice&&!['Saved','Saving security settings…'].includes(notice);
 useEffect(()=>{if(failed){setShake(n=>n+1);tried.current=false;}},[failed]);
 const submit=()=>{tried.current=true;onUnlock();};
 const ready=usable&&pin.length>=4&&!(auth.remainingSeconds>0)&&!auth.recoveryRequired;
 return <section className="settings-unlock unlock-card" data-state={opened?'open':pending?'checking':'locked'}>
  <div className="unlock-lock" aria-hidden="true">
   <svg viewBox="0 0 64 64" width="72" height="72"><path className="unlock-shackle" d="M20 28V20a12 12 0 0 1 24 0v8" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/><rect x="12" y="28" width="40" height="28" rx="8" fill="currentColor"/><circle className="unlock-keyhole" cx="32" cy="42" r="4"/></svg>
  </div>
  <h2>{tr(opened?'Unlocked':'Unlock settings')}</h2>
  <p>{tr(auth.recoveryRequired?'Security storage needs local administrator recovery':'Enter your PIN. Playback remains available.')}</p>
  <div className="unlock-dots" key={shake} data-shake={shake>0||undefined} aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i} data-filled={i<pin.length||undefined} data-optional={i>=4||undefined}/>)}</div>
  <KeyboardField label="PIN" type="password" numeric value={pin} onChange={v=>setPin(v.replace(/\D/g,'').slice(0,6))} onCommit={v=>{if(v.length>=4&&ready&&!pending&&!opened)submit();}} autoComplete="off"/>
  <button className="unlock-submit" disabled={!ready||pending||opened} onClick={submit}>{tr('Unlock')}</button>
  {auth.remainingSeconds>0&&<p>{tr('Try again in')} {auth.remainingSeconds}s</p>}
  <BusyStatus busy={pending} label={notice||'Unlocking settings…'}/>
  <p role="status">{tr(pending||opened?'':notice==='Saved'?'':notice)}</p>
  <button className="unlock-back" disabled={pending||opened} onClick={onClose}>{tr('Back to music')}</button>
 </section>;
}
