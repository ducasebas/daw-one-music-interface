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
}) {
  const statusId=useId();
  const [fade,setFade]=useState(null),fadeFrame=useRef(null),lastShown=useRef(value);
  const [draft, setDraft] = useState(null),
    [capNote, setCapNote] = useState(false),
    [muteHolding,setMuteHolding] = useState(false),
    gesture = useRef(null),
    steps = useRef(null),
    latest = useRef({ value, disabled, limit,scope });
  latest.current = { value, disabled, limit,scope };
  const actual = Number.isFinite(value) ? value : null,
    shown = draft ?? target ?? fade ?? actual;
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
    stopRepeat(g);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    setDraft(null);
    if (cancel || latest.current.disabled||g.scope!==latest.current.scope) return;
    if (g.changed) onValue(clampVolume(g.value, latest.current.limit));
    // A tap beside the thumb moves one step towards that spot, never straight to it.
    else if (!g.stepped && g.direction) onValue(clampVolume(towards(g.startValue, g.tapValue), latest.current.limit));
  };
  const max = Math.max(0, Math.min(100, limit)),
    clipped = clampVolume(shown ?? 0, max);
  const change = (v) => {
    if (!disabled){cancelFade();onValue(clampVolume(v, max));}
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
    if(steps.current.down(event.pointerId,delta))event.currentTarget.setPointerCapture(event.pointerId);
  };
  const releaseStep=(event,cancel=false)=>{
    steps.current.up(event.pointerId,cancel);
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const Readout=onMute?'button':'div';
  const feedback=muteHolding?'Hold…':draft!==null||target!==null||footerFeedback&&muteBusy?'Adjusting volume':actual===null?'Niet beschikbaar':actual>max?`Speler · limiet ${max}%`:muted?footerFeedback?'Muted':'Gedempt · waarde behouden':footerFeedback?'':'Volume';
  const above = cap < max && (shown ?? 0) > cap;
  const tapStep = 5;
  const towards = (from, to) => (to > from ? Math.min(to, from + tapStep) : Math.max(to, from - tapStep));
  return (
    <div className={`touch-volume touch-volume-${mode}`} data-muted={muted} data-compact={compact || undefined} data-footer-feedback={footerFeedback||undefined} data-above-cap={above || undefined} data-mute-holding={muteHolding||undefined} data-three-digits={shown>=100||undefined} style={cap < max ? { "--touch-volume-cap": `${max ? (cap / max) * 100 : 100}%` } : undefined}>
      <Readout className="touch-volume-readout" {...(onMute?{type:'button','aria-label':tr(muted?'Geluid aan':'Dempen'),'aria-pressed':!!muted,'aria-busy':muteBusy,disabled:muteBusy||muteDisabled,title:tr('Hold − and + to mute, or tap the volume'),onClick:mute}:{})} aria-describedby={footerFeedback&&feedback&&!capNote?statusId:undefined}>
        <strong aria-busy={target!==null}>
          {tr(shown ?? "—")}
          <small>%</small>
          {(target!==null||muteBusy)&&<span className="ui-spinner" aria-hidden="true"/>}
        </strong>
        {!footerFeedback&&<span>{muted&&<Icon name="mute" size={16}/>}{tr(feedback)}</span>}
      </Readout>
      {footerFeedback&&<span id={statusId} className="touch-volume-status" role="status" aria-atomic="true">{!capNote&&feedback&&<>{muted&&!muteBusy&&<Icon name="mute" size={24}/>}<span>{tr(feedback)}</span></>}</span>}
      {capNote && <p className="touch-volume-note" role="status">{translateFormat('Above {level}% only step by step with +',{level:cap})}</p>}
      {!compact && <div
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
          "--touch-volume-progress": `${max ? (clipped / max) * 100 : 0}%`,
          "--touch-volume-angle": `${max ? (clipped / max) * 270 - 135 : -135}deg`,
        }}
        onPointerDown={(e) => {
          if (disabled || gesture.current || !e.isPrimary || e.button !== 0)
            return;
          const rect = e.currentTarget.getBoundingClientRect(),
            angle = knobAngle(e.clientX, e.clientY, rect);
          const scale = rect.width / e.currentTarget.offsetWidth;
          const inset = 12 * scale;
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
            : (e.clientX - rect.left - inset) / Math.max(1, rect.width - 2 * inset);
          const tapValue = mode === "circular" ? v : clampVolume(Math.max(0, Math.min(1, along)) * max, max);
          const direction = Math.abs(tapValue - v) < Math.max(2, max * 0.03) ? 0 : Math.sign(tapValue - v);
          gesture.current = {
            scope,
            id: e.pointerId,
            centerDrag,
            scale,
            inset,
            startY: e.clientY,
            startX: e.clientX,
            startValue: v,
            rect,
            angle,
            value: v,
            changed: false,
            gain: sensitivity==='gentle'?.5:1,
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
              g.value = next; g.stepped = true; setDraft(next); onValue(next);
              if (next === g.tapValue) stopRepeat(g);
            }, 220);
          }, 380);
          e.currentTarget.setPointerCapture(e.pointerId);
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
                : Math.max(0,Math.min(max,g.startValue+(e.clientX-g.startX)/Math.max(1,g.rect.width-2*g.inset)*max*g.gain));
          if (g.value > ceiling(g.startValue)) { g.value = ceiling(g.startValue); if (!g.capped) { g.capped = true; noteCap(); } }
          g.angle = a;
          g.changed = true;
          setDraft(clampVolume(g.value, max));
          // Keep one serialized request in flight and coalesce intermediate moves.
          if(performance.now()-g.sentAt>=80){g.sentAt=performance.now();onValue(clampVolume(g.value,max));}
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
            e.preventDefault();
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
            <i />
          </span>
        )}
      </div>}
      <button
        className="touch-volume-step"
        aria-label={tr(`${label} lager`)}
        disabled={disabled}
        onPointerDown={e=>pressStep(e,-step)}
        onPointerUp={e=>releaseStep(e)} onPointerLeave={e=>releaseStep(e,true)} onPointerCancel={e=>releaseStep(e,true)} onLostPointerCapture={e=>releaseStep(e,true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); change((shown ?? 0) - step); } }}
      >
        −
      </button>
      <button
        className="touch-volume-step"
        aria-label={tr(`${label} hoger`)}
        disabled={disabled}
        onPointerDown={e=>pressStep(e,step)}
        onPointerUp={e=>releaseStep(e)} onPointerLeave={e=>releaseStep(e,true)} onPointerCancel={e=>releaseStep(e,true)} onLostPointerCapture={e=>releaseStep(e,true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); change((shown ?? 0) + step); } }}
      >
        +
      </button>
    </div>
  );
}
