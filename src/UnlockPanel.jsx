import React,{useEffect,useRef,useState} from 'react';
import {tr} from '../shared/i18n.js';
import {Icon} from './Icon.jsx';

/**
 * Settings lock (owner, 9 December 2026: "unlock animatie verbeteren, is nu lelijk en niet geanimeerd"; after 3.28.11:
 * "nog steeds lelijk en haperig"). A phone-style lock: the card carries its own number pad, so no docked keyboard or
 * full-screen blur slides in. Animations move only opacity and transform, which the Pi composites without repainting.
 * Digits register on touch-down. Behaviour is unchanged: the same PIN rules, retry wait and recovery. A transparent
 * field over the dots keeps hardware keyboards and assistive input working.
 */
export function UnlockPanel({auth,usable,pending,notice,opened,onUnlock,onClose}){
 // 3.30.12 (owner, 2 January 2027: "unlocken gaat soms haperig"): the PIN lives here, so a digit redraws only this
 // card instead of the whole settings hub behind it. The hub hears the PIN once, on Unlock.
 const [pin,setPin]=useState(''),[shake,setShake]=useState(0),tried=useRef(false);
 const failed=!pending&&!opened&&tried.current&&notice&&!['Saved','Saving security settings…'].includes(notice);
 useEffect(()=>{if(failed){setShake(n=>n+1);tried.current=false;setPin('');}},[failed]);
 const waiting=auth.remainingSeconds>0,blocked=!!auth.recoveryRequired;
 const locked=!usable||waiting||blocked||pending||opened;
 const ready=!locked&&pin.length>=4;
 const submit=()=>{if(!ready)return;tried.current=true;onUnlock(pin);};
 // Functional updates: two quick taps before a redraw both count.
 const type=d=>{if(!locked)setPin(p=>p.length<6?p+d:p);};
 const erase=()=>{if(!locked)setPin(p=>p.slice(0,-1));};
 // Touch-down for instant response; keyboard activation (detail 0) still works for accessibility.
 const press=fn=>({onPointerDown:e=>{if(e.button)return;e.preventDefault();fn();},onClick:e=>{if(e.detail===0)fn();}});
 const message=blocked?'Security storage needs local administrator recovery':pending?'Checking PIN…':opened?'':notice&&notice!=='Saved'?notice:'';
 return <section className="settings-unlock unlock-card" data-state={opened?'open':pending?'checking':'locked'}>
  <div className="unlock-side">
   <div className="unlock-lock" aria-hidden="true">
    <svg viewBox="0 0 64 64" width="60" height="60"><path className="unlock-shackle" d="M20 30V20a12 12 0 0 1 24 0v10" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/><rect x="12" y="28" width="40" height="28" rx="8" fill="currentColor"/><circle className="unlock-keyhole" cx="32" cy="42" r="4"/></svg>
   </div>
   <h2>{tr(opened?'Unlocked':'Unlock settings')}</h2>
   <p>{tr('Enter your PIN. Playback remains available.')}</p>
   <div className="unlock-entry">
    <div className="unlock-dots" key={shake} data-shake={shake>0||undefined} aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i} data-filled={i<pin.length||undefined} data-optional={i>=4||undefined}/>)}</div>
    <input className="unlock-input" aria-label={tr('PIN')} type="password" inputMode="none" autoComplete="off" value={pin} disabled={locked} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,6))} onKeyDown={e=>{if(e.key==='Enter')submit();}}/>
   </div>
   <p className="unlock-message" role="status">{waiting?`${tr('Try again in')} ${auth.remainingSeconds}s`:tr(message)}</p>
   <button type="button" className="unlock-back" disabled={pending||opened} onClick={onClose}><Icon name="back" size={20}/>{tr('Back to music')}</button>
  </div>
  <div className="unlock-pad" role="group" aria-label={tr('Number pad')}>
   {['1','2','3','4','5','6','7','8','9'].map(d=><button key={d} type="button" disabled={locked} {...press(()=>type(d))}>{d}</button>)}
   <button type="button" className="unlock-erase" aria-label={tr('Delete digit')} disabled={locked||!pin} {...press(erase)}>⌫</button>
   <button type="button" disabled={locked} {...press(()=>type('0'))}>0</button>
   <button type="button" className="unlock-submit" aria-label={tr('Unlock')} disabled={!ready} onClick={submit}><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
  </div>
 </section>;
}
