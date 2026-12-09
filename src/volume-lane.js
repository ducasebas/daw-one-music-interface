/** One request and the newest pending value, bound to the gesture's original room. */
export class VolumeLane{
  constructor(onTarget){this.onTarget=onTarget;this.epoch=0;this.next=null;this.running=false;this.alive=true;}
  configure(send,scope){if(scope!==this.scope){this.epoch++;this.next=null;this.scope=scope;}this.send=send;}
  dispose(){this.alive=false;this.epoch++;this.next=null;}
  async request(value){
    if(!this.alive)return;
    const entry={value,send:this.send,scope:this.scope,epoch:this.epoch};
    // 3.28.12: while a request is in flight only the latest wish is kept; the shown target changes once per real send,
    // not on every drag move, so the whole shell is not re-rendered many times a second.
    this.next=entry;
    if(this.running)return;
    this.running=true;
    try{
      while(this.next&&this.alive){
        const job=this.next;this.next=null;
        if(job.epoch!==this.epoch)continue;
        this.onTarget({value:job.value,scope:job.scope});
        const ok=await job.send({type:'volume',value:job.value});
        if(ok===false&&job.epoch===this.epoch)this.next=null;
      }
    }finally{this.running=false;if(this.alive)this.onTarget({value:null,scope:this.scope});}
  }
}
