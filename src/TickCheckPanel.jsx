import React,{useEffect,useRef,useState} from 'react';
import {useDeviceUpdates} from './DeviceUpdates.jsx';
import {tr,translateFormat} from '../shared/i18n.js';
/**
 * 3.30.6 (owner, 31 December 2026: "fix dit helemaal voor mij, niet zo veel stappen, doe het automatisch"):
 * one button starts a read-only tick check; a large button marks each tick; TuneBox then says what coincided.
 */
export const tickCauseLabels=Object.freeze({
 underrun:'The sound output ran empty',stall:'The sound output stalled for a moment','nearly-empty':'The sound buffer almost ran empty',stream:'The sound output started or stopped',
 'amp-write':'TuneBox changed the amplifier','amp-read':'TuneBox read the amplifier',system:'TuneBox asked the system for something',track:'A new song started',cpu:'The processor changed speed',
 power:'The Pi reported a power problem',voltage:'The supply voltage dipped',wifi:'Busy Wi-Fi traffic',
});
export const tickCauseAdvice=Object.freeze({
 underrun:'The player could not keep up. A larger player buffer fixes this.',stall:'The player could not keep up. A larger player buffer fixes this.','nearly-empty':'The player could not keep up. A larger player buffer fixes this.',
 stream:'The tick comes when the sound output opens or closes.','amp-write':'TuneBox can change the amplifier less often while music plays.','amp-read':'TuneBox can read the amplifier less often while music plays.',system:'These are routine system tasks; a tick from them is unlikely.',
 track:'The tick comes with song changes.',cpu:'TuneBox can keep the processor at one speed while music plays.',power:'Check the power supply and its cable.',voltage:'Check the power supply and its cable.',
 wifi:'Wi-Fi can be heard in the speaker cables: route them away from the Pi, or use Ethernet.',
});
export const tickHintLabels=Object.freeze({
 'under-voltage-since-boot':'The Pi reported under-voltage since it started.','throttled-since-boot':'The Pi slowed down since it started (power or heat).',
 'automatic-sound-on':'Automatic sound is on.','volume-make-up':'The volume make-up for the sound setting is active.','rate-converted':'The song’s sample rate is converted for the amplifier.',
 'small-buffer':'The amplifier’s sound buffer is small.','audio-analysis-on':'Audio analysis (PCM reader) is on.',
});
const verdictLabels={likely:'Likely',possible:'Possible',unlikely:'Not related'};
const summaryText={
 likely:'Found: the ticks came together with the cause below.',possible:'A possible cause was found. A longer measurement with more ticks makes it surer.',
 none:'No tick coincided with anything TuneBox measures. The cause is then most likely electrical (amplifier noise at low volume, a ground loop or the power supply), not the software.',
 'no-ticks':'No ticks were marked. Start again and tap the button every time you hear one.',
};
export function TickCheckPanel({offline=false}){
 const device=useDeviceUpdates(),token=device?.info?.controlToken||'',[state,setState]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[flash,setFlash]=useState(0);
 const live=useRef(true);
 async function call(body){
  const r=await fetch('/api/diagnostics/ticks',body?{method:'POST',headers:{'Content-Type':'application/json','X-TuneBox-Control':token},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)}:{signal:AbortSignal.timeout(8000)});
  const value=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(value.error||'The tick check is not available'),{state:value.state});return value;
 }
 const refresh=()=>call().then(v=>{if(live.current){setState(v);setError('');}}).catch(e=>{if(live.current)setError(e.message);});
 useEffect(()=>{live.current=true;if(!offline)refresh();return()=>{live.current=false;};},[offline]);
 const running=state?.state==='running';
 useEffect(()=>{if(!running)return;const t=setInterval(refresh,1000);return()=>clearInterval(t);},[running]);
 async function act(body){if(busy&&body.action!=='mark')return;if(body.action!=='mark')setBusy(true);try{const v=await call(body);if(live.current){setState(v);setError('');}if(body.action==='mark')setFlash(n=>n+1);}catch(e){if(live.current){setError(tr(e.message));if(e.state)setState(e.state);}}finally{if(body.action!=='mark'&&live.current)setBusy(false);}}
 const result=state?.state==='done'?state.result:null,disabled=offline||!token;
 return <section className="tick-check" aria-label={tr('Find ticks')} data-state={state?.state||'idle'}>
  <h3>{tr('Find ticks')}</h3>
  {!running&&!result&&<>
   <p>{tr('Play music softly, at the volume where you hear ticks. TuneBox measures for 3 minutes; tap the large button every time you hear a tick. Nothing about the sound changes.')}</p>
   <p className="tick-check-note">{tr('You can also tap from an owner phone: More → Find ticks.')}</p>
   <button type="button" className="tick-check-start" disabled={disabled||busy} onClick={()=>act({action:'start'})}>{tr('Start the tick check')}</button>
  </>}
  {running&&<>
   <button type="button" className="tick-check-mark" key={flash} data-flash={flash>0||undefined} onClick={()=>act({action:'mark'})} aria-describedby="tick-check-count">{tr('I hear a tick')}</button>
   <p id="tick-check-count" className="tick-check-count" role="status">{translateFormat('{n} ticks marked · {s} s left',{n:state.ticks,s:state.secondsLeft})}</p>
   <button type="button" className="tick-check-stop" disabled={busy} onClick={()=>act({action:'stop'})}>{tr('Stop and show the result')}</button>
  </>}
  {result&&<TickResult result={result} onAgain={()=>act({action:'start'})} disabled={disabled||busy}/>}
  {error&&<p className="tick-check-error" role="alert">{tr(error)}</p>}
 </section>;
}
function TickResult({result,onAgain,disabled}){
 const shown=result.causes.filter(c=>result.summary==='no-ticks'?c.count>0:c.verdict!=='unlikely');
 const quiet=result.causes.filter(c=>c.verdict==='unlikely'&&result.summary!=='no-ticks');
 return <div className="tick-check-result" data-summary={result.summary}>
  <p className="tick-check-summary" role="status"><strong>{tr(summaryText[result.summary])}</strong></p>
  <p className="tick-check-count">{translateFormat('{n} ticks marked in {s} s · {m} explained',{n:result.ticks,s:result.durationSeconds,m:result.explained})}</p>
  {shown.length>0&&<ul className="tick-check-causes">{shown.map(c=><li key={c.id} data-verdict={c.verdict}>
   <span className="tick-check-verdict">{tr(result.summary==='no-ticks'?'Measured':verdictLabels[c.verdict])}</span>
   <span><b>{tr(tickCauseLabels[c.id]||c.id)}</b>{result.summary!=='no-ticks'&&<> · {translateFormat('{m} of {n} ticks',{m:c.matched,n:result.ticks})}</>} · {translateFormat('{n}× measured',{n:c.count})}{c.details?.length?<> ({c.details.join(', ')})</>:null}
    {result.summary!=='no-ticks'&&<small>{tr(tickCauseAdvice[c.id]||'')}</small>}</span>
  </li>)}</ul>}
  {quiet.length>0&&<p className="tick-check-note">{tr('Also measured, but not at the ticks:')} {quiet.map(c=>tr(tickCauseLabels[c.id]||c.id)).join(' · ')}</p>}
  {result.hints?.length>0&&<ul className="tick-check-hints">{result.hints.map(h=><li key={h}>{tr(tickHintLabels[h]||h)}</li>)}</ul>}
  <p className="tick-check-note">{translateFormat('Sound output: {rate} · buffer {buffer} · volume {volume}',{rate:result.setup?.rate?result.setup.rate+' Hz '+(result.setup.format||''):tr('not playing'),buffer:result.setup?.bufferMs?result.setup.bufferMs+' ms':'–',volume:Number.isInteger(result.setup?.volume)?result.setup.volume+'%':'–'})}</p>
  <button type="button" className="tick-check-start" disabled={disabled} onClick={onAgain}>{tr('Measure again')}</button>
 </div>;
}
