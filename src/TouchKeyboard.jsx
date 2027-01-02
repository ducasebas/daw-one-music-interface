import React,{memo,startTransition,useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Modal} from './Modal.jsx';
import {Icon} from './Icon.jsx';
import {tr,translateFormat} from '../shared/i18n.js';

/*
 * 3.28.8 (owner, 8 December 2026): "Toetsenbord overhaul, maak hem ergonomischer, betere feedback, en moet veel soepeler
 * lopen en strakker voelen. Ook niet zo'n pop-up als nu maar gewoon een virtueel toetsenbord wat omhoog geanimeerd komt
 * en alles behalve het invulveld blurred."
 *
 * The keyboard is docked at the bottom and slides up; the page behind it is blurred, and only the entry field (with the
 * search suggestions) stays sharp above the keys.
 * - A key types on pointerdown, so a tap that moves a few pixels still counts and nothing waits for the click.
 * - A pressed key lights up at once and shows its character in a bubble above the finger.
 * - Holding backspace keeps deleting. Shift types one capital; a double tap locks capitals.
 * - The keys are a memoised block, so typing re-renders only the entry, not every key.
 * - A tap on the blurred page, or dragging the panel down by its handle, closes the keyboard like Escape (no search is saved).
 */

export const repeatDelay=420,repeatEvery=65,closeMs=200,lockWindow=320;
const letters=['1234567890','qwertyuiop','asdfghjkl','zxcvbnm'];
const symbolRows=['1234567890','@#€%&*()-_','.:/\\+!?=;','[]{}<>"\''];
const digits=['123','456','789'];

/** One key. Types on pointerdown; the click only counts when it comes from the keyboard (Enter/Space on a focused key). */
function Key({k,label,className='',wide,onKey,onRelease,children,preview,repeat,...rest}){
 const [down,setDown]=useState(false),timer=useRef(null);
 const stop=()=>{clearTimeout(timer.current);clearInterval(timer.current);timer.current=null;setDown(false);onRelease?.();};
 useEffect(()=>stop,[]);// eslint-disable-line react-hooks/exhaustive-deps
 return <button type="button" className={'tk-key '+className} data-wide={wide||undefined} data-down={down||undefined} data-preview={preview?(children??k):undefined} aria-label={label} data-no-press
  onPointerDown={e=>{if(e.button>0)return;e.preventDefault();setDown(true);onKey(k);
   if(repeat){timer.current=setTimeout(()=>{timer.current=setInterval(()=>onKey(k),repeatEvery);},repeatDelay);}}}
  onPointerUp={stop} onPointerCancel={stop} onPointerLeave={()=>{if(down)stop();}}
  onClick={e=>{if(e.detail===0)onKey(k);}} {...rest}>{children??k}</button>;
}

const Keys=memo(function Keys({numeric,shift,caps,symbols,onKey}){
 const upper=shift||caps;
 const show=key=>upper&&!symbols?key.toUpperCase():key;
 if(numeric)return <div className="keyboard-keys tk-keys numeric-keys">
  {digits.map(row=><div className="keyboard-row" key={row}>{[...row].map(key=><Key key={key} k={key} label={tr(`Key ${key}`)} onKey={onKey} preview>{key}</Key>)}</div>)}
  <div className="keyboard-row"><Key k="Backspace" label={tr('Backspace')} className="tk-fn" onKey={onKey} repeat><Icon name="backspace" size={30}/></Key><Key k="0" label={tr('Key 0')} onKey={onKey} preview>0</Key><Key k="Done" label={tr('Done typing')} className="tk-done" onKey={onKey}><Icon name="check" size={28}/>{tr('Done')}</Key></div>
 </div>;
 const rows=symbols?symbolRows:letters;
 return <div className="keyboard-keys tk-keys">
  {rows.slice(0,3).map((row,i)=><div className="keyboard-row" data-row={i} key={row}>{[...row].map(key=><Key key={key} k={show(key)} label={tr(`Key ${key}`)} onKey={onKey} preview>{show(key)}</Key>)}</div>)}
  <div className="keyboard-row" data-row="3">
   <Key k="Shift" label={tr('Shift')} className="tk-fn" wide="1.5" aria-pressed={upper} data-caps={caps||undefined} onKey={onKey}><Icon name="shift" size={28}/></Key>
   {[...rows[3]].map(key=><Key key={key} k={show(key)} label={tr(`Key ${key}`)} onKey={onKey} preview>{show(key)}</Key>)}
   <Key k="Backspace" label={tr('Backspace')} className="tk-fn" wide="1.5" onKey={onKey} repeat><Icon name="backspace" size={30}/></Key>
  </div>
  <div className="keyboard-row" data-row="4">
   <Key k="Symbols" label={tr(symbols?'Letters':'Symbols')} className="tk-fn" wide="1.5" aria-pressed={symbols} onKey={onKey}>{symbols?'ABC':'#+='}</Key>
   <Key k="," label={tr('Key ,')} onKey={onKey} preview>,</Key>
   <Key k=" " label={tr('Space')} className="keyboard-space" wide="5" onKey={onKey}>{tr('Space')}</Key>
   <Key k="." label={tr('Key .')} onKey={onKey} preview>.</Key>
   <Key k="Done" label={tr('Done typing')} className="tk-done" wide="2" onKey={onKey}><Icon name="check" size={28}/>{tr('Done')}</Key>
  </div>
 </div>;
});

/** Entry, focus and editing belong to the appliance, including secret fields. */
export function TouchKeyboard({label,value,onChange,onClose,type='text',numeric=false,maxLength=2048,suggestions,suggestionsLoading=false,suggestionsMinimum=0,onSuggestion,recentSearches=[],onCommit,onClearHistory}) {
 const [shift,setShift]=useState(false),[caps,setCaps]=useState(false),[symbols,setSymbols]=useState(false),[closing,setClosing]=useState(false);
 const input=useRef(null),caret=useRef(null),root=useRef(null),lastShift=useRef(0),done=useRef(false);
 const latest=useRef({});latest.current={value,onChange,maxLength,shift,caps,onClose,onCommit};
 useEffect(()=>{input.current?.focus({preventScroll:true});},[]);
 // Put the caret back right after React writes the new value, before the browser paints (no flicker, no frame delay).
 useLayoutEffect(()=>{const at=caret.current;if(at==null||!input.current)return;caret.current=null;input.current.focus({preventScroll:true});input.current.setSelectionRange(at,at);},[value]);
 const secret=type==='password';
 const animated=()=>{const el=root.current;if(!el)return false;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return false;return !el.closest('[data-animations="off"]');};
 /** Slide down, then close. Actions that matter (commit, suggestion) run at once; only unmounting waits. */
 const close=useCallback(()=>{if(done.current)return;done.current=true;if(!animated())return latest.current.onClose();
  // Release the page at once: the dialog stops being modal while it slides away, so the next tap is not lost.
  const dlg=root.current?.closest('dialog');try{if(dlg?.open){dlg.close();dlg.show();}dlg?.setAttribute('inert','');dlg?.setAttribute('aria-hidden','true');}catch{}
  setClosing(true);setTimeout(()=>latest.current.onClose(),closeMs);},[]);
 const finish=useCallback(()=>{latest.current.onCommit?.(latest.current.value);close();},[close]);
 const showRecent=!String(value||'').trim()&&recentSearches.length>0;
 const chooseRecent=query=>{caret.current=query.length;onChange(query);};
 const onKey=useCallback(key=>{
  const {value:current,onChange:change,maxLength:max,shift:once,caps:locked}=latest.current;
  if(key==='Done')return finish();
  if(key==='Symbols'){setSymbols(v=>!v);return;}
  if(key==='Shift'){const now=performance.now();if(locked){setCaps(false);setShift(false);}else if(once&&now-lastShift.current<lockWindow){setCaps(true);setShift(false);}else setShift(v=>!v);lastShift.current=now;return;}
  const text=String(current||''),el=input.current,start=el?.selectionStart??text.length,end=el?.selectionEnd??text.length;
  const back=key==='Backspace';
  const next=back?text.slice(0,Math.max(0,start-(start===end?1:0)))+text.slice(end):text.slice(0,start)+key+text.slice(end);
  if(next.length>max||next===text)return;
  caret.current=back?Math.max(0,start-(start===end?1:0)):start+key.length;
  change(next);
  if(!back&&once&&!locked)setShift(false);
 },[finish]);
 return <Modal label="Touch keyboard" onCancel={close} className={'tk'+(suggestions?' tk-search':'')}>
  <div className="tk-stage" ref={root} data-closing={closing||undefined} onPointerDown={e=>{if(!e.target.closest?.('button,input,a,.keyboard-entry,.tk-panel,.keyboard-history header'))close();}}>
   <div className="tk-top">
    {!suggestions&&<h2 className="tk-label">{tr(label)}</h2>}
    <div className="keyboard-entry"><Icon name={suggestions?'search':secret?'lock':'edit'} size={26}/><input ref={input} aria-label={tr('Keyboard entry')} placeholder={suggestions?tr(label):undefined} value={value??''} type="text" data-private={secret||undefined} style={secret?{WebkitTextSecurity:'disc'}:undefined} inputMode="none" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={maxLength} onChange={e=>onChange(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();finish();}}}/>{String(value??'')!==''&&<button type="button" className="tk-clear" aria-label={tr('Clear')} onPointerDown={e=>e.preventDefault()} onClick={()=>{caret.current=0;onChange('');}}><Icon name="close" size={24}/></button>}</div>
    {suggestions&&<section className="keyboard-suggestions" aria-label={tr('Music suggestions')} aria-busy={suggestionsLoading} data-history={showRecent||undefined}>
     {showRecent?<div className="keyboard-history" role="group" aria-label={tr('Recent searches')}><header><h3>{tr('Recent searches')}</h3><button type="button" aria-label={tr('Clear recent searches')} onClick={onClearHistory}>{tr('Clear')}</button></header><div className="keyboard-history-list">{recentSearches.slice(0,5).map(query=><button type="button" key={query} aria-label={translateFormat('Search for {query}',{query})} onClick={()=>chooseRecent(query)}><Icon name="search" size={24}/><strong>{query}</strong></button>)}</div></div>:<>
      {suggestionsLoading&&suggestions.length>0&&<p className="keyboard-updating" role="status"><i className="ui-spinner" aria-hidden="true"/>{tr('Searching…')}</p>}
      {suggestions.length?suggestions.slice(0,6).map(item=><button type="button" key={item.id} disabled={item.available===false||suggestionsLoading} data-type={item.type} onClick={()=>{onCommit?.(value);close();onSuggestion?.(item);}}><strong>{item.name}</strong><span>{[item.artist,tr(({track:'Song',album:'Album',artist:'Artist',playlist:'Playlist',radio:'Radio'})[item.type]||item.type)].filter(Boolean).join(' · ')}</span><Icon name={['track','radio'].includes(item.type)?'play':'next'} size={26}/></button>):suggestionsLoading?<p role="status"><i className="ui-spinner" aria-hidden="true"/>{tr('Searching…')}</p>:<p>{tr(String(value||'').trim().length<suggestionsMinimum&&String(value||'').trim()?'Type at least 3 characters':value?'No matches yet':'Start typing to find music')}</p>}
     </>}
    </section>}
   </div>
   <div className="tk-panel" onPointerDown={e=>{if(e.target!==e.currentTarget)return;const y=e.clientY,up=ev=>{window.removeEventListener('pointerup',up);if(ev.clientY-y>60)close();};window.addEventListener('pointerup',up);}}><Keys numeric={numeric} shift={shift} caps={caps} symbols={symbols} onKey={onKey}/></div>
  </div>
 </Modal>;
}
export function KeyboardField({label,value:incoming,onChange:report,type='text',numeric=false,keyboard=true,autoOpen=false,commitDelay=0,suggestions,suggestionsLoading,suggestionsMinimum,onSuggestion,recentSearches,onCommit:commit,onClearHistory,...rest}) {
 const [open,setOpen]=useState(false),field=useRef(null);
 // 3.29.2: with commitDelay, keystrokes only redraw the keyboard; the page hears the text once typing pauses.
 const [draft,setDraft]=useState(incoming??''),sent=useRef(incoming??''),timer=useRef(0),latestReport=useRef(report),latestDraft=useRef(draft);
 latestReport.current=report;latestDraft.current=draft;
 useEffect(()=>{const v=incoming??'';if(v!==sent.current){sent.current=v;clearTimeout(timer.current);timer.current=0;setDraft(v);}},[incoming]);
 useEffect(()=>()=>clearTimeout(timer.current),[]);
 const flush=useCallback((v=latestDraft.current)=>{clearTimeout(timer.current);timer.current=0;if(v!==sent.current){sent.current=v;latestReport.current(v);}},[]);
 // 3.30.12 (owner, 2 January 2027: "Keyboard werkt haperig"): a key press first redraws only the keyboard; the page
 // (for example the whole settings hub) hears the new text in a low-priority transition, so a slow page no longer
 // delays the next key or the caret.
 const onChange=useCallback(v=>{latestDraft.current=v;setDraft(v);if(!commitDelay){sent.current=v;startTransition(()=>latestReport.current(v));return;}clearTimeout(timer.current);if(v==='')return flush('');timer.current=setTimeout(()=>flush(v),commitDelay);},[commitDelay,flush]);
 const onCommit=useCallback(v=>{if(commitDelay)flush(v);commit?.(v);},[commitDelay,flush,commit]);
 const value=draft;
 const phone=new URLSearchParams(location.search).get('setup')==='phone';
 useEffect(()=>{if(autoOpen&&keyboard&&!phone)setOpen(true);},[autoOpen,keyboard,phone]);
 const secret=type==='password';
 const closeKeyboard=useCallback(()=>{if(commitDelay)flush();setOpen(false);field.current?.blur();},[commitDelay,flush]);
 return <><label className="touch-field">{tr(label)}<input {...rest} ref={field} type={secret?'text':type} data-private={secret||undefined} style={secret?{WebkitTextSecurity:'disc'}:undefined} autoComplete="off" autoCorrect="off" spellCheck={false} value={value??''} aria-label={tr(label)} inputMode={keyboard&&!phone?'none':numeric?'numeric':undefined} onFocus={()=>{if(keyboard&&!phone)setOpen(true);}} onClick={()=>{if(keyboard&&!phone)setOpen(true);}} onChange={e=>onChange(e.target.value)}/></label>{open&&<TouchKeyboard label={label} type={type} numeric={numeric} value={value} onChange={onChange} suggestions={suggestions} suggestionsLoading={suggestionsLoading} suggestionsMinimum={suggestionsMinimum} onSuggestion={onSuggestion} recentSearches={recentSearches} onCommit={commit||commitDelay?onCommit:undefined} onClearHistory={onClearHistory} maxLength={rest.maxLength} onClose={closeKeyboard}/>}</>;
}
