/** One request and the newest pending value, bound to the gesture's original room. */
export class VolumeLane{
  constructor(onTarget){this.onTarget=onTarget;this.epoch=0;this.next=null;this.running=false;this.alive=true;}
  configure(send,scope){if(scope!==this.scope){this.epoch++;this.next=null;this.scope=scope;}this.send=send;}
  dispose(){this.alive=false;this.epoch++;this.next=null;}
  async request(value){
    if(!this.alive)return;
    const entry={value,send:this.send,scope:this.scope,epoch:this.epoch};
    this.next=entry;this.onTarget({value,scope:entry.scope});
    if(this.running)return;
    this.running=true;
    try{
      while(this.next&&this.alive){
        const job=this.next;this.next=null;
        if(job.epoch!==this.epoch)continue;
        const ok=await job.send({type:'volume',value:job.value});
        if(ok===false&&job.epoch===this.epoch)this.next=null;
      }
    }finally{this.running=false;if(this.alive)this.onTarget({value:null,scope:this.scope});}
  }
}
