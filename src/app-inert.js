/** Preparation and shutdown surfaces can overlap. Each holds its own claim;
 * one surface disappearing must not unlock an application another still owns. */
const claims=new WeakMap();
export function holdAppInput(app){
 if(!app)return ()=>{};
 let claim=claims.get(app);
 if(!claim){claim={count:0,previous:app.inert};claims.set(app,claim);}
 claim.count++;app.inert=true;let released=false;
 return ()=>{if(released)return;released=true;if(--claim.count===0){app.inert=claim.previous;claims.delete(app);}};
}
