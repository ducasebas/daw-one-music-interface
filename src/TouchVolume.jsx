import {tr,translateFormat} from "../shared/i18n.js";
import React, { useRef, useState, useEffect, useId } from "react";
import { Icon } from "./Icon.jsx";
import {VolumeLane} from './volume-lane.js';
import {VolumeSteps} from './volume-steps.js';
import {
  clampVolume,
  knobAngle,
  rotateVolume,
  muteFadeMs,
} from "../shared/volume.js";
/** One shared serialized lane: at most one request plus the latest desired value. */
export function useVolumeRequests(send,scope='default') {
  const [view,setView]=useState({value:null,scope}),lane=useRef(null);
  if(!lane.current)lane.current=new VolumeLane(setView);
  lane.current.configure(send,scope);
  useEffect(()=>{lane.current.alive=true;return()=>lane.current.dispose();},[]);
  return {request:value=>lane.current.request(value),target:view.scope===scope?view.value:null};
}
export function TouchVolume({
  value,
  muted = false,
  target = null,
  onValue,
  disabled = false,
  limit = 100,
  mode = "linear",
  label = "Volume",
  sensitivity = 'normal',
  step = 1,
  dragLimit = 100,
  compact = false,
  scope = 'default',
  onMute,
  muteBusy = false,
  muteTarget = null,
  muteDisabled = disabled,
  footerFeedback = false,
  popup = false,
  popupMs = 2500,
}) {
  const statusId=useId(),popupId=useId();
  const [open,setOpen]=useState(false),popupTimer=useRef(null),touching=useRef(false),rootRef=useRef(null),popupRef=useRef(null);
  const popupLatest=useRef(popupMs);popupLatest.current=popupMs;
  /** 3.28.5: show the volume pop-up and (re)start its timer; it stays while a finger is on a volume control. */
  const poke=()=>{if(!popup)return;setOpen(true);clearTimeout(popupTimer.current);if(!touching.current)popupTimer.current=setTimeout(()=>setOpen(false),popupLatest.current);};
  const hold=on=>{if(!popup)return;touching.current=on;if(on){clearTimeout(popupTimer.current);setOpen(true);}else poke();};
  useEffect(()=>()=>clearTimeout(popupTimer.current),[]);
  useEffect(()=>{clearTimeout(popupTimer.current);touching.current=false;setOpen(false);},[compact,disabled,scope,popup]);
  useEffect(()=>{if(!open)return;const away=e=>{if(rootRef.current?.contains(e.target))return;clearTimeout(popupTimer.current);touching.current=false;setOpen(false);};document.addEventListener('pointerdown',away,true);return()=>document.removeEventListener('pointerdown',away,true);},[open]);
  const [fade,setFade]=useState(null),fadeFrame=useRef(null),lastShown=useRef(value);
  const [draft, setDraft] = useState(null),
    [capNote, setCapNote] = useState(false),
    [muteHolding,setMuteHolding] = useState(false),
    gesture = useRef(null),
    steps = useRef(null),
    latest = useRef({ value, disabled, limit,scope });
  latest.current = { value, disabled, limit,scope };
  // 3.28.12 (owner: "volume slider mag soepeler gaan, en niet constant dat laad icoontje"): the value just asked for is
  // kept locally until the player reports it (or 2.5 s pass), so the slider never springs back between requests, and the
  // spinner appears only when a change is really slow.
  const [settle,setSettle]=useState(null),settleTimer=useRef(null);
  const actual = Number.isFinite(value) ? value : null,
    shown = draft ?? settle ?? target ?? fade ?? actual;
  useEffect(()=>{if(settle!==null&&actual===settle){clearTimeout(settleTimer.current);setSettle(null);}},[actual,settle]);
  // Once the request lane is idle the player's own report is the truth again (it may have refused or clamped the value).
  const wasSending=useRef(false);
  useEffect(()=>{if(target!==null){wasSending.current=true;return;}if(wasSending.current){wasSending.current=false;clearTimeout(settleTimer.current);setSettle(null);}},[target]);
  useEffect(()=>()=>clearTimeout(settleTimer.current),[]);
  useEffect(()=>{clearTimeout(settleTimer.current);setSettle(null);},[scope,disabled,muted]);
  const sendValue=v=>{setSettle(v);clearTimeout(settleTimer.current);settleTimer.current=setTimeout(()=>setSettle(null),2500);onValue(v);};
  const [slow,setSlow]=useState(false);
  useEffect(()=>{if(target===null&&!muteBusy){setSlow(false);return;}const t=setTimeout(()=>setSlow(true),700);return()=>clearTimeout(t);},[target!==null||muteBusy]);
  lastShown.current=shown;
  const cancelFade=()=>{cancelAnimationFrame(fadeFrame.current);setFade(null);};
  useEffect(()=>{
    if(muteTarget===null){cancelFade();return;}
    const from=lastShown.current??0,start=performance.now();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){setFade(muteTarget);return;}
    const frame=()=>{const progress=Math.min(1,(performance.now()-start)/muteFadeMs);setFade(Math.round(from+(muteTarget-from)*progress));if(progress<1)fadeFrame.current=requestAnimationFrame(frame);};
    fadeFrame.current=requestAnimationFrame(frame);return()=>cancelAnimationFrame(fadeFrame.current);
  },[muteTarget]);
  useEffect(() => {
    cancelFade();
    steps.current?.cancel();
    clearTimeout(gesture.current?.hold);clearInterval(gesture.current?.repeat);
    gesture.current = null;setDraft(null);
  }, [disabled,scope]);
  useEffect(()=>{if(muted){steps.current?.cancel();stopRepeat(gesture.current);gesture.current=null;setDraft(null);}},[muted]);
  const stopRepeat = (g) => {
    clearTimeout(g?.hold);
    clearInterval(g?.repeat);
  };
  useEffect(() => () => stopRepeat(gesture.current), []);
  const finish = (event, cancel = false) => {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    gesture.current = null;
    delete event.currentTarget.dataset.dragging;
    hold(false);
    stopRepeat(g);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    setDraft(null);
    if (cancel || latest.current.disabled||g.scope!==latest.current.scope) return;
    if (g.changed){const final=clampVolume(g.value, latest.current.limit),top=Math.max(0,Math.min(100,latest.current.limit));if(mode!=='circular'&&top)event.currentTarget.style.setProperty('--touch-volume-progress',`${Math.min(final,top)/top*100}%`);sendValue(final);}
    // A tap beside the thumb moves one step towards that spot, never straight to it.
    else if (!g.stepped && g.direction) sendValue(clampVolume(towards(g.startValue, g.tapValue), latest.current.limit));
  };
  const max = Math.max(0, Math.min(100, limit)),
    clipped = clampVolume(shown ?? 0, max);
  const change = (v) => {
    if (!disabled){cancelFade();poke();sendValue(clampVolume(v, max));}
  };
  // 3.26 (owner, 2 December 2026): dragging stops at the safe level (default 60 %); above it only one step at a
  // time. A drag that starts above the level can only go down.
  const cap = Number.isFinite(dragLimit) && dragLimit < max ? Math.max(0, dragLimit) : max;
  const ceiling = (from) => (from > cap ? from : cap);
  const noteCap = () => { setCapNote(true); };
  useEffect(() => { if (!capNote) return; const t = setTimeout(() => setCapNote(false), 2800); return () => clearTimeout(t); }, [capNote]);
  const mute = () => {
    stopRepeat(gesture.current);gesture.current=null;setDraft(null);steps.current?.cancel();onMute?.();
  };
  if(!steps.current)steps.current=new VolumeSteps();
  steps.current.configure({value:shown,scope,disabled,muted,limit:max,cap,muteBusy:muteBusy||muteDisabled,onValue:change,onMute:onMute?mute:null,onCap:noteCap,onHolding:setMuteHolding});
  useEffect(()=>()=>steps.current?.dispose(),[]);
  useEffect(()=>{
    const cancel=()=>{steps.current?.cancel();stopRepeat(gesture.current);gesture.current=null;setDraft(null);};
    const hidden=()=>{if(document.hidden)cancel();};
    window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',hidden);
    return()=>{window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',hidden);};
  },[]);
  const pressStep=(event,delta)=>{
    if(event.button!==0)return;
    event.preventDefault();
    if(steps.current.down(event.pointerId,delta)){try{event.currentTarget.setPointerCapture(event.pointerId);}catch{}hold(true);}
  };
  const releaseStep=(event,cancel=false)=>{
    steps.current.up(event.pointerId,cancel);
    if(touching.current)hold(false);
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const Readout=popup||onMute?'button':'div';
  const feedback=muteHolding?'Hold…':popup&&open?'':draft!==null||target!==null||footerFeedback&&muteBusy?'Adjusting volume':actual===null?'Niet beschikbaar':actual>max?`Speler · limiet ${max}%`:muted?footerFeedback?'Muted':'Gedempt · waarde behouden':footerFeedback?'':'Volume';
  const above = cap < max && (shown ?? 0) > cap;
  const tapStep = 5;
  const towards = (from, to) => (to > from ? Math.min(to, from + tapStep) : Math.max(to, from - tapStep));
  // 3.28.5: one line in the pop-up: the drag cap, a loudness warning above the safe level, or the control limit.
  const popupNote=!popup?null:capNote?{kind:'warn',text:translateFormat('Above {level}% only step by step with +',{level:cap})}
    :actual>max?{kind:'limit',text:translateFormat('Player · limit {level}%',{level:max})}
    :above?{kind:'warn',text:translateFormat('Loud: above {level}%',{level:cap})}
    :max<100&&shown>=max?{kind:'limit',text:translateFormat('Maximum {level}% reached',{level:max})}
    :muted?{kind:'muted',text:tr('Muted')}:null;
  const sliderEl = (
<div
        className="touch-volume-slider"
        role="slider"
        aria-label={tr(label)}
        aria-orientation={mode === "vertical" ? "vertical" : "horizontal"}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clipped}
        aria-valuetext={`${shown ?? "Onbekend"} procent${muted ? ", gedempt" : ""}${target !== null ? ", wordt verstuurd" : ""}${actual > max ? `, bedieningslimiet ${max} procent` : ""}`}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        style={{
          // 3.30.5: while a finger drags, the thumb keeps its exact place; a re-render must not snap it to a whole percent.
          "--touch-volume-progress": `${max ? ((gesture.current?.changed && mode !== "circular" ? Math.max(0, Math.min(max, gesture.current.value)) : clipped) / max) * 100 : 0}%`,
          "--touch-volume-angle": `${max ? (clipped / max) * 270 - 135 : -135}deg`,
        }}
        onPointerDown={(e) => {
          if (disabled || gesture.current || !e.isPrimary || e.button !== 0)
            return;
          const rect = e.currentTarget.getBoundingClientRect(),
            angle = knobAngle(e.clientX, e.clientY, rect);
          const scale = rect.width / e.currentTarget.offsetWidth;
          // 3.30.5: measure the real track (its inset differs per place: 12, 18 or 28 px), so the thumb stays under the finger.
          const track = e.currentTarget.querySelector('.touch-volume-track')?.getBoundingClientRect();
          const inset = mode === "vertical" || !track?.width ? 12 * scale : Math.max(0, track.left - rect.left);
          const span = mode === "vertical" || !track?.width ? null : track.width;
          const centerDrag =
            mode === "circular" &&
            Math.hypot(
              e.clientX - (rect.left + rect.width / 2),
              e.clientY - (rect.top + rect.height / 2),
            ) <
              rect.width * .22;
          // A tap never chooses an absolute loudness: move from the current value.
          const v = clampVolume(shown ?? 0, max);
          cancelFade();
          const along = mode === "vertical"
            ? (rect.bottom - inset - e.clientY) / Math.max(1, rect.height - 2 * inset)
            : (e.clientX - rect.left - inset) / Math.max(1, span ?? rect.width - 2 * inset);
          const tapValue = mode === "circular" ? v : clampVolume(Math.max(0, Math.min(1, along)) * max, max);
          const direction = Math.abs(tapValue - v) < Math.max(2, max * 0.03) ? 0 : Math.sign(tapValue - v);
          gesture.current = {
            scope,
            id: e.pointerId,
            centerDrag,
            scale,
            inset,
            span,
            startY: e.clientY,
            startX: e.clientX,
            startValue: v,
            rect,
            angle,
            value: v,
            changed: false,
            // A straight slider stays under the finger (3.30.5); only the knob and vertical modes may be gentle.
            gain: sensitivity==='gentle'&&mode!=='linear'?.5:1,
            sentAt: 0,
            tapValue,
            direction,
            stepped: false,
          };
          const g = gesture.current;
          // Holding beside the thumb keeps stepping towards that spot, like a scroll track.
          if (direction) g.hold = setTimeout(() => {
            g.repeat = setInterval(() => {
              if (gesture.current !== g || g.changed || latest.current.disabled||g.scope!==latest.current.scope) return stopRepeat(g);
              const next = clampVolume(towards(g.value, g.tapValue), max);
              if (next > ceiling(g.startValue)) { stopRepeat(g); noteCap(); return; }
              g.value = next; g.stepped = true; setDraft(next); sendValue(next);
              if (next === g.tapValue) stopRepeat(g);
            }, 220);
          }, 380);
          e.currentTarget.setPointerCapture(e.pointerId);
          // 3.30.7: the thumb grows while a finger holds the slider (CSS only; React does not own this attribute).
          e.currentTarget.dataset.dragging='';
          hold(true);
          setDraft(v);
        }}
        onPointerMove={(e) => {
          const g = gesture.current;
          if (!g || g.id !== e.pointerId||g.scope!==latest.current.scope) return;
          if(!g.changed&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<4*g.scale)return;
          if(!g.changed){stopRepeat(g);if(g.stepped){g.startValue=g.value;g.startX=e.clientX;g.startY=e.clientY;}}
          const a = knobAngle(e.clientX, e.clientY, g.rect);
          g.value = g.centerDrag
            ? Math.max(
                0,
                Math.min(
                  max,
                  g.startValue + (g.startY - e.clientY) / (1.5 * g.scale) * g.gain,
                ),
              )
            : mode === "circular"
              ? rotateVolume(g.value, g.angle, a, max, g.gain)
              : mode === "vertical"
                ? Math.max(0,Math.min(max,g.startValue+(g.startY-e.clientY)/Math.max(1,g.rect.height-2*g.inset)*max*g.gain))
                : Math.max(0,Math.min(max,g.startValue+(e.clientX-g.startX)/Math.max(1,g.span??g.rect.width-2*g.inset)*max*g.gain));
          if (g.value > ceiling(g.startValue)) { g.value = ceiling(g.startValue); if (!g.capped) { g.capped = true; noteCap(); } }
          g.angle = a;
          g.changed = true;
          // The thumb follows the finger continuously (no 1 % jumps); React only re-renders when the whole number changes.
          if(mode!=='circular'&&max)e.currentTarget.style.setProperty('--touch-volume-progress',`${Math.max(0,Math.min(max,g.value))/max*100}%`);
          const whole=clampVolume(g.value, max);if(whole!==g.shownWhole){g.shownWhole=whole;setDraft(whole);}
          // Keep one serialized request in flight and coalesce intermediate moves.
          if(performance.now()-g.sentAt>=80){g.sentAt=performance.now();onValue(whole);}
        }}
        onPointerUp={(e) => finish(e)}
        onPointerCancel={(e) => finish(e, true)}
        onLostPointerCapture={(e) => finish(e, true)}
        onKeyDown={(e) => {
          if (disabled) return;
          const delta = {
            ArrowUp: step,
            ArrowRight: step,
            ArrowDown: -step,
            ArrowLeft: -step,
            PageUp: 5,
            PageDown: -5,
          }[e.key];
          if (delta !== undefined || ["Home", "End"].includes(e.key)) {
            e.preventDefault();poke();
            change(
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? max
                  : (shown ?? 0) + delta,
            );
          }
        }}
      >
        {mode === "circular" ? (
          <>
            <svg viewBox="0 0 64 64" aria-hidden="true">
              <path
                className="touch-volume-arc"
                d="M12.2 51.8a28 28 0 1 1 39.6 0"
              />
              <path
                className="touch-volume-arc-fill"
                pathLength="100"
                strokeDasharray={`${max ? (clipped / max) * 100 : 0} 100`}
                d="M12.2 51.8a28 28 0 1 1 39.6 0"
              />
            </svg>
            <span className="touch-volume-needle" />
          </>
        ) : (
          <span className="touch-volume-track">
            <span />
            {/* 3.30.7: the level shows inside the enlarged thumb while dragging in the pop-up. */}
            <i>{popup&&<b aria-hidden="true">{shown ?? ""}</b>}</i>
          </span>
        )}
      </div>
  );
  return (
    <div ref={rootRef} className={`touch-volume touch-volume-${mode}`} data-popup={popup||undefined} data-popup-open={popup&&open||undefined} data-muted={muted} data-compact={compact || undefined} data-footer-feedback={footerFeedback||undefined} data-above-cap={above || undefined} data-mute-holding={muteHolding||undefined} data-three-digits={shown>=100||undefined} style={cap < max ? { "--touch-volume-cap": `${max ? (cap / max) * 100 : 100}%` } : undefined}>
      {!popup&&<>
      <Readout className="touch-volume-readout" {...(popup?{type:'button','aria-label':translateFormat(muted?'Volume {level}%, muted. Show the volume slider':'Volume {level}%. Show the volume slider',{level:shown??'—'}),'aria-expanded':open,'aria-controls':popupId,onClick:()=>open?(clearTimeout(popupTimer.current),setOpen(false)):poke()}:onMute?{type:'button','aria-label':tr(muted?'Geluid aan':'Dempen'),'aria-pressed':!!muted,'aria-busy':muteBusy,disabled:muteBusy||muteDisabled,title:tr('Hold − and + to mute, or tap the volume'),onClick:mute}:{})} aria-describedby={footerFeedback&&feedback&&!capNote?statusId:undefined}>
        <strong aria-busy={target!==null}>
          {tr(shown ?? "—")}
          <small>%</small>
          <p className="touch-volume-popup-note" role="status" data-kind={popupNote?.kind}>{popupNote?.text||tr(label)}</p>
          {slow&&<span className="ui-spinner" aria-hidden="true"/>}
        </strong>
        {!footerFeedback&&<span>{muted&&<Icon name="mute" size={16}/>}{tr(feedback)}</span>}
      </Readout>
      </>}
      {footerFeedback&&<span id={statusId} className="touch-volume-status" role="status" aria-atomic="true">{!capNote&&feedback&&<>{muted&&!muteBusy&&<Icon name="mute" size={24}/>}<span>{tr(feedback)}</span></>}</span>}
      {!popup && capNote && <p className="touch-volume-note" role="status">{translateFormat('Above {level}% only step by step with +',{level:cap})}</p>}
      {!popup && !compact && sliderEl}
      <button
        className="touch-volume-step"
        aria-label={tr(`${label} lager`)}
        disabled={disabled}
        onPointerDown={e=>pressStep(e,-step)}
        onPointerUp={e=>releaseStep(e)} onPointerLeave={e=>releaseStep(e,true)} onPointerCancel={e=>releaseStep(e,true)} onLostPointerCapture={e=>releaseStep(e,true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); change((shown ?? 0) - step); } }}
      >
        {popup?<Icon name="volume-down" size={40}/>:"−"}
      </button>
      <button
        className="touch-volume-step"
        aria-label={tr(`${label} hoger`)}
        disabled={disabled}
        onPointerDown={e=>pressStep(e,step)}
        onPointerUp={e=>releaseStep(e)} onPointerLeave={e=>releaseStep(e,true)} onPointerCancel={e=>releaseStep(e,true)} onLostPointerCapture={e=>releaseStep(e,true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); change((shown ?? 0) + step); } }}
      >
        {popup?<Icon name="volume-up" size={40}/>:"+"}
      </button>
      {/* 3.30.7: a quiet level line under the footer buttons, so the volume is visible without opening the pop-up. */}
      {popup&&<span className="touch-volume-level" aria-hidden="true" style={{"--touch-volume-level":`${max&&shown!=null?Math.max(0,Math.min(1,shown/max))*100:0}%`}}><i/></span>}
            {popup&&disabled&&onMute&&<button type="button" className="touch-volume-mute-fallback" aria-label={tr(muted?'Geluid aan':'Dempen')} aria-pressed={!!muted} aria-busy={muteBusy} disabled={muteBusy||muteDisabled} onClick={mute}><Icon name={muted?'mute':'volume'} size={36}/></button>}
      {popup&&<div id={popupId} ref={popupRef} className="touch-volume-popup" role="group" aria-label={tr(label)} data-open={open||undefined} data-warning={popupNote?.kind==='warn'||undefined} aria-hidden={!open} inert={!open}>
        <div className="touch-volume-popup-head">
          <Icon name={muted?'mute':'volume'} size={34}/>
          <p className="touch-volume-popup-note" role="status" data-kind={popupNote?.kind}>{popupNote?.text||tr(label)}</p>
          {slow&&<span className="ui-spinner" aria-hidden="true"/>}
          {onMute&&<button type="button" className="touch-volume-popup-mute" aria-pressed={!!muted} aria-busy={muteBusy} disabled={muteBusy||muteDisabled} onClick={()=>{poke();mute();}}><Icon name={muted?'volume':'mute'} size={28}/>{tr(muted?'Geluid aan':'Dempen')}</button>}
        </div>
        {sliderEl}
      </div>}
    </div>
  );
}
