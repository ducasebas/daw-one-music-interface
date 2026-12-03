/** Scroll is kept outside React state; it never schedules a render or request while a finger moves. */
export function browseContext({view,kind,q='',offset=0,parent,source='all',favorite=false,searchType='all'}){
 return JSON.stringify([view,kind,String(q).trim().toLowerCase(),offset,parent?.id||null,source,!!favorite,searchType]);
}
export function createBrowseMemory(limit=40){
 const entries=new Map();
 return {
  get(key){return entries.get(key)??0;},
  remember(key,top){if(typeof key!=='string'||!Number.isFinite(top)||top<0)return;entries.delete(key);entries.set(key,Math.min(top,1e7));while(entries.size>limit)entries.delete(entries.keys().next().value);},
  get size(){return entries.size;},
 };
}
