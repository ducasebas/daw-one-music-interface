/**
 * 3.30.4: reordering the Music Assistant queue from TuneBox (owner, 27 December 2026: "Wachtrij herschikken" and
 * "En een betere shuffle die via ma loopt").
 *
 * The balanced shuffle spreads the songs of each artist evenly over the order (with a random offset and some jitter),
 * so the same artist rarely plays twice in a row, and songs of one album are spread within that artist. Songs heard
 * recently go to the back. Music Assistant keeps the queue: TuneBox only moves existing items with
 * `player_queues/move_item`, so nothing is added, removed or resolved again.
 */
export const shuffleWindow=100,shuffleRead=500;

/** A small seeded random generator (mulberry32) for tests. */
export function seeded(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const keyOf=v=>String(v||'').trim().toLocaleLowerCase('en')||null;
function shuffled(list,random){const out=list.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}

/** Spread one group's items evenly over [0,1): a random offset, then equal steps with a little jitter. */
function spread(groups,random,place){
 for(const group of groups){
  const n=group.length,step=1/n,offset=random()*step;
  group.forEach((item,i)=>place(item,offset+i*step+(random()-.5)*step*.2));
 }
}

/**
 * Items: [{id, artist, album, key}]. Returns the ids in a balanced random order. Items whose `key` is in `recent`
 * (recently heard) come after all others, in their own balanced order.
 */
export function balancedOrder(items,{random=Math.random,recent=new Set()}={}){
 const order=list=>{
  const byArtist=new Map();
  for(const item of list){const k=keyOf(item.artist)||'#'+item.id;if(!byArtist.has(k))byArtist.set(k,[]);byArtist.get(k).push(item);}
  // Within an artist, interleave albums so one album is not played back to back either.
  const groups=[...byArtist.values()].map(songs=>{
   const byAlbum=new Map();for(const s of shuffled(songs,random)){const k=keyOf(s.album)||'#'+s.id;if(!byAlbum.has(k))byAlbum.set(k,[]);byAlbum.get(k).push(s);}
   const albums=shuffled([...byAlbum.values()],random),out=[];
   for(let i=0;out.length<songs.length;i++)for(const a of albums)if(a[i])out.push(a[i]);
   return out;
  });
  const placed=[];spread(groups,random,(item,at)=>placed.push({item,at}));
  placed.sort((a,b)=>a.at-b.at);
  const result=placed.map(p=>p.item);
  // Repair: where two neighbours share an artist, swap in the nearest later item by another artist.
  for(let i=1;i<result.length;i++){
   const a=keyOf(result[i-1].artist);if(!a||keyOf(result[i].artist)!==a)continue;
   // The item from k goes to i (its new neighbours: i-1 and i+1); the item from i goes to k (neighbours k-1, k+1).
   const ok=k=>{const x=keyOf(result[k].artist);if(x===a)return false;if(i+1<result.length&&i+1!==k&&keyOf(result[i+1].artist)===x)return false;
    const left=k-1===i?x:keyOf(result[k-1].artist),right=k+1<result.length?keyOf(result[k+1].artist):null;return left!==a&&right!==a;};
   let j=-1;for(let k=i+1;k<result.length;k++)if(ok(k)){j=k;break;}
   if(j>i)[result[i],result[j]]=[result[j],result[i]];
  }
  return result;
 };
 const fresh=items.filter(i=>!i.key||!recent.has(i.key)),heard=items.filter(i=>i.key&&recent.has(i.key));
 return [...order(fresh),...order(heard)].map(i=>i.id);
}

/**
 * Moves that put `front` (ids, in order) at the start of `ids`, keeping the other ids in their present order.
 * Each move is {id, shift}: a negative shift moves the item up, as `player_queues/move_item` expects.
 */
export function frontMoves(ids,front){
 const work=ids.slice(),moves=[];
 front.forEach((id,p)=>{const i=work.indexOf(id);if(i<0)throw Error('Queue item missing');if(i!==p){work.splice(i,1);work.splice(p,0,id);moves.push({id,shift:p-i});}});
 return moves;
}

/** 3.30.5: a move by dragging, any number of places up (negative) or down; at most the read window. */
export const validShift=n=>Number.isInteger(n)&&n!==0&&Math.abs(n)<=shuffleRead;
