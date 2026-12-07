import {clampVolume} from '../shared/volume.js';

export const volumeChordMs=650;
const joinWindowMs=120;

/** Two fingers may join before a step is sent. A chord cancels both repeats and fires once. */
export class VolumeSteps {
  constructor(){this.presses=new Map();this.options={};this.repeat=null;this.chord=null;}
  configure(options){this.options=options;}
  valid(press){return !this.options.disabled&&press.scope===this.options.scope;}
  stopRepeat(){clearTimeout(this.repeat?.hold);clearInterval(this.repeat?.timer);this.repeat=null;}
  start(press){
    if(!this.valid(press)||press.blocked)return;
    press.started=true;press.value=this.options.value??0;
    const once=repeating=>{
      if(!this.valid(press)||press.blocked)return this.stopRepeat();
      const next=clampVolume(press.value+press.delta,this.options.limit);
      if(repeating&&press.delta>0&&next>this.options.cap){this.stopRepeat();this.options.onCap?.();return;}
      press.value=next;this.options.onValue(next);
    };
    once(false);
    this.repeat={hold:setTimeout(()=>{if(this.valid(press)&&!press.blocked)this.repeat={timer:setInterval(()=>once(true),160)};},450)};
  }
  down(id,delta){
    if(this.options.disabled||this.presses.has(id)||!this.options.onMute&&this.presses.size||[...this.presses.values()].some(p=>p.delta===delta))return false;
    const press={scope:this.options.scope,delta,started:false,blocked:false};
    this.presses.set(id,press);
    if(this.options.onMute&&this.presses.size===2){
      for(const p of this.presses.values()){clearTimeout(p.join);p.blocked=true;}
      this.stopRepeat();
      const chord={scope:press.scope,muted:this.options.muted};this.chord=chord;
      if(!this.options.muteBusy){
        this.options.onHolding?.(true);
        chord.timer=setTimeout(()=>{
          if(this.chord!==chord)return;
          if(!this.valid(chord)||this.options.muteBusy||this.options.muted!==chord.muted){this.cancel();return;}
          this.options.onHolding?.(false);this.options.onMute?.();
        },volumeChordMs);
      }
    }else if(this.options.onMute){
      press.join=setTimeout(()=>this.start(press),joinWindowMs);
    }else this.start(press);
    return true;
  }
  up(id,cancel=false){
    const press=this.presses.get(id);if(!press)return;
    clearTimeout(press.join);this.presses.delete(id);this.stopRepeat();
    if(this.chord){clearTimeout(this.chord.timer);this.chord=null;this.options.onHolding?.(false);}
    // A quick single-finger tap still sends exactly one step. A released chord never becomes a step.
    if(!cancel&&!press.started&&!press.blocked&&this.valid(press)){this.start(press);this.stopRepeat();}
  }
  cancel(){
    for(const press of this.presses.values())clearTimeout(press.join);
    this.presses.clear();this.stopRepeat();clearTimeout(this.chord?.timer);this.chord=null;this.options.onHolding?.(false);
  }
  dispose(){this.options.onHolding=null;this.cancel();}
}
