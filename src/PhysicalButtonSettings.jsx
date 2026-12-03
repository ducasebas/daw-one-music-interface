import React from 'react';
import {buttonShortActions,buttonLongActions} from '../shared/button-settings.js';
import {tr} from '../shared/i18n.js';
import {Icon} from './Icon.jsx';

export function PhysicalButtonSettings({shortAction,longAction,onShort,onLong}) {
  const choices=(label,value,items,change)=><div className="physical-button-choices" role="radiogroup" aria-label={tr(label)}>
    <h4>{tr(label)}</h4>
    {items.map(([id,text])=><button key={id} type="button" role="radio" aria-checked={id===value} onClick={()=>change(id)}>
      <Icon name={id==='power-off'?'power':id==='local-standby'?'mute':id==='none'?'close':'moon'} size={26}/>
      <span>{tr(text)}</span>{id===value&&<Icon name="check" size={24}/>}
    </button>)}
  </div>;
  return <section className="physical-button-settings" aria-label={tr('Physical power button')}>
    <h4>{tr('Physical power button')}</h4>
    <p>{tr('A short press from standby always opens Now Playing. Music does not start automatically.')}</p>
    {choices('Short physical press',shortAction,buttonShortActions,onShort)}
    {choices('Hold for 3 seconds',longAction,buttonLongActions,onLong)}
    <p>{tr('Starting after shutdown needs a compatible wake circuit. The button settings do not configure wiring.')}</p>
  </section>;
}
