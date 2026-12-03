export const searchHistoryKey='tunebox.search-history.v1';
function term(value){if(typeof value!=='string')return null;const q=value.trim().replace(/\s+/g,' ');return q.length>=3&&q.length<=120&&!/[\x00-\x1f\x7f]/.test(q)?q:null;}
export function readSearchHistory(raw){
 if(typeof raw!=='string'||raw.length>4096)return [];
 try{const values=JSON.parse(raw);if(!Array.isArray(values))return [];const seen=new Set(),out=[];for(const value of values){const q=term(value),key=q?.toLowerCase();if(q&&!seen.has(key)){out.push(q);seen.add(key);}if(out.length===5)break;}return out;}catch{return [];}
}
export function rememberSearch(history,value){const q=term(value);return q?readSearchHistory(JSON.stringify([q,...history.filter(s=>typeof s==='string'&&s.toLowerCase()!==q.toLowerCase())].slice(0,6))):history;}
