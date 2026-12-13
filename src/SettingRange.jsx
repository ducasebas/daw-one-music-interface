import React,{useEffect,useRef} from 'react';
import './setting-range.css';

/** A settings slider must not take a vertical scroll gesture. Pointer changes start only
 * after a deliberate horizontal movement and are relative to the starting value, so a
 * touch elsewhere on the rail cannot jump the setting. Native keyboard access remains. */
export function SettingRange({value,min=0,max=100,step=1,onChange,onCommit,disabled=false,className='',onPointerUp,onKeyUp,...props}){
 const gesture=useRef(null),keyboard=useRef(null),input=useRef(null),callbacks=useRef(null);
 callbacks.current={onChange,onCommit,onPointerUp};
 const end=()=>{const current=gesture.current;gesture.current=null;if(current?.node.hasPointerCapture(current.id))current.node.releasePointerCapture(current.id);return current;};
 function cancel(){const g=end();if(g?.changed&&input.current){input.current.value=String(g.start);callbacks.current.onChange?.({type:'change',target:input.current,currentTarget:input.current});}}
 useEffect(()=>()=>{gesture.current=null;},[]);
 // A mouse can leave the control before horizontal capture begins. Finish there too,
 // otherwise a scroll/abandoned touch could block the next adjustment. Refs retain
 // fresh callbacks without reinstalling listeners while a drag changes the value.
 useEffect(()=>{const up=event=>{if(gesture.current?.id===event.pointerId)finish(event);},abort=event=>{if(gesture.current?.id===event.pointerId)cancel();};window.addEventListener('pointerup',up);window.addEventListener('pointercancel',abort);return()=>{window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',abort);};},[]);
 useEffect(()=>{if(disabled)end();},[disabled]);
 function begin(event){
  if(disabled||input.current?.matches(':disabled')||gesture.current||!event.isPrimary||event.button!==0)return;
  event.preventDefault();
  input.current?.focus({preventScroll:true});
  gesture.current={id:event.pointerId,node:event.currentTarget,x:event.clientX,y:event.clientY,start:Number(value),last:Number(value),width:Math.max(1,event.currentTarget.getBoundingClientRect().width-28),phase:'waiting',changed:false};
 }
 function move(event){
  const g=gesture.current;if(!g||g.id!==event.pointerId||g.phase==='scroll')return;
  if(input.current?.matches(':disabled')){end();return;}
  const x=event.clientX-g.x,y=event.clientY-g.y;
  if(g.phase==='waiting'){
   if(Math.abs(y)>=10&&Math.abs(y)>=Math.abs(x)){g.phase='scroll';return;}
   if(Math.abs(x)<10||Math.abs(x)<Math.abs(y)*1.3)return;
   g.phase='adjusting';event.currentTarget.setPointerCapture(event.pointerId);
  }
  event.preventDefault();
  const increment=Number(step)||1,low=Number(min),high=Number(max);
  const next=Number(Math.max(low,Math.min(high,low+Math.round((g.start+x/g.width*(high-low)-low)/increment)*increment)).toFixed(8));
  if(next===g.last)return;g.last=next;g.changed=true;
  // Keep the native input as the accessible/focusable control, including its value.
  input.current.value=String(next);
  onChange?.({type:'change',target:input.current,currentTarget:input.current,nativeEvent:event.nativeEvent});
 }
 function finish(event){const g=end();if(g?.id===event.pointerId&&g.phase==='adjusting'&&g.changed&&!input.current?.matches(':disabled')){callbacks.current.onCommit?.(g.last);callbacks.current.onPointerUp?.(event);}}
 return <span className="setting-range-control"><input {...props} ref={input} className={'setting-range '+className} type="range" min={min} max={max} step={step} value={value} disabled={disabled}
  onClick={event=>event.preventDefault()}
  onChange={event=>{keyboard.current=Number(event.target.value);onChange?.(event);}}
  onKeyUp={event=>{if(keyboard.current!==null){onCommit?.(keyboard.current);keyboard.current=null;}onKeyUp?.(event);}}/>
  <span className="setting-range-gesture" aria-hidden="true" onPointerDown={begin} onPointerMove={move} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel} onClick={event=>event.preventDefault()}/>
 </span>;
}
