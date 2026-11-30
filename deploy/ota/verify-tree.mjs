import {readFileSync,readdirSync,lstatSync,existsSync,realpathSync,openSync,closeSync,fsyncSync,writeFileSync,renameSync,symlinkSync} from 'node:fs';
import {join,basename,dirname} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const roots=['dist','server','shared','deploy','docs','package.json','package-lock.json','LICENSE','THIRD_PARTY_NOTICES.md'];
export function verifyTree(root,release){
 const raw=readFileSync(join(root,'release-manifest.json'),'utf8');if(raw.length>1048576)throw Error('Manifest too large');const m=JSON.parse(raw);
 if(m.schema!==1||m.release!==release||!Array.isArray(m.files)||!m.files.length||m.files.length>4000)throw Error('Invalid release inventory');
 const paths=[];const walk=(relative)=>{const p=join(root,relative),s=lstatSync(p);if(s.isSymbolicLink())throw Error('Symlink in signed payload');if(s.isDirectory())for(const n of readdirSync(p))walk(relative+'/'+n);else if(s.isFile())paths.push(relative);else throw Error('Special file in payload');};roots.forEach(walk);
 const entries=new Map(m.files.map(f=>[f.path,f.sha256]));if(entries.size!==m.files.length||paths.length!==entries.size||paths.some(p=>!entries.has(p)))throw Error('Inventory mismatch');
 for(const p of paths)if(createHash('sha256').update(readFileSync(join(root,p))).digest('hex')!==entries.get(p))throw Error('Payload hash mismatch');
 const js=paths.filter(p=>p.startsWith('dist/assets/')&&p.endsWith('.js'));if(!js.some(p=>readFileSync(join(root,p),'utf8').includes(release)))throw Error('Frontend release mismatch');return m;
}

/**
 * Runtime integrity for the active release slot (GUI 3.17.2, moved into this existing updater file in 3.17.3 so that
 * it arrives through the light update-tools refresh instead of full system maintenance).
 *
 * Owner's Pi, 28 November 2026: power was lost shortly after a successful update. ext4 left files that npm and the
 * updater had just written as zero-length (node_modules/express/package.json, deployment-ota.json), so the app
 * could no longer start. These functions find such damage and repair what can be rebuilt locally:
 *  - node_modules: rebuilt with the same unprivileged `npm ci` the updater uses (prepareRuntime);
 *  - deployment-ota.json: rewritten from the updater's own installed.json when it names this slot.
 * Signed release files cannot be rebuilt without a download; if they are damaged, or a repair does not hold, the
 * previous release slot is activated when that one is intact. Everything written is flushed to the card.
 *//**
 * Signed files as listed in release-manifest.json: present and with the signed hash. Unlike verifyTree (used at
 * install), files that appear later — such as a Python __pycache__ — are not a reason to roll back a running release.
 */
export function signedFileCheck(slot){
 const m=readJson(join(slot,'release-manifest.json'));
 if(m.schema!==1||!Array.isArray(m.files)||!m.files.length)throw Error('Invalid release inventory');
 for(const f of m.files){
  if(typeof f?.path!=='string'||f.path.includes('..')||f.path.startsWith('/'))throw Error('Invalid release inventory');
  let data;try{data=readFileSync(join(slot,f.path));}catch{throw Error(`Missing signed file ${f.path}`);}
  if(createHash('sha256').update(data).digest('hex')!==f.sha256)throw Error(`Damaged signed file ${f.path}`);
 }
}

const commitPattern=/^[a-f0-9]{40}$/;
const readJson=path=>JSON.parse(readFileSync(path,'utf8'));

/** Every problem found in a release slot; an empty list means it can start. */
export function runtimeProblems(slot,{verify=signedFileCheck}={}){
 const problems=[];
 let release=null;
 try{release=readJson(join(slot,'release-manifest.json')).release;verify(slot,release);}catch(error){problems.push({kind:'signed-files',detail:String(error.message).slice(0,120)});}
 try{const v=readJson(join(slot,'deployment-ota.json'));if(!commitPattern.test(v?.commit||''))throw Error('no commit');}
 catch{if(existsSync(join(slot,'deployment-ota.json'))||commitPattern.test(basename(slot)))problems.push({kind:'deployment',detail:'deployment-ota.json is empty or invalid'});}
 problems.push(...nodeModuleProblems(slot));
 return problems;
}
/** Packages from package-lock.json whose package.json is missing, empty or not JSON. */
export function nodeModuleProblems(slot){
 let lock;try{lock=readJson(join(slot,'package-lock.json'));}catch{return [{kind:'node_modules',detail:'package-lock.json unreadable'}];}
 const wanted=Object.entries(lock.packages||{}).filter(([path,info])=>path.startsWith('node_modules/')&&!info.dev&&!info.optional&&!info.devOptional).map(([path])=>path);
 const problems=[];
 for(const path of wanted){
  const file=join(slot,path,'package.json');
  try{const text=readFileSync(file,'utf8');if(!text.trim())throw Error('empty');JSON.parse(text);}
  catch(error){problems.push({kind:'node_modules',detail:`${path}: ${error.code==='ENOENT'?'missing':String(error.message).slice(0,40)}`});if(problems.length>=20)break;}
 }
 return problems;
}
function writeFlushed(path,text,mode=0o644){
 const tmp=`${path}.${randomUUID()}.tmp`,fd=openSync(tmp,'wx',mode);
 try{writeFileSync(fd,text);fsyncSync(fd);}finally{closeSync(fd);}
 renameSync(tmp,path);const dir=openSync(dirname(path),'r');try{fsyncSync(dir);}finally{closeSync(dir);}
}
/**
 * Check and, where possible, repair the active slot (run by the updater at boot and on its timer). Returns what happened. `run` executes a command
 * (execFileSync-like); `prepare` rebuilds node_modules (prepareRuntime).
 */
export function repairRuntime({app='/opt/daw-one',installedPath='/var/lib/daw-one-updater/installed.json',run,prepare,verify=signedFileCheck,log=()=>{}}){
 const slot=realpathSync(app);let problems=runtimeProblems(slot,{verify});
 if(!problems.length)return {status:'ok',slot};
 log({status:'damaged',slot,problems});
 let installed={};try{installed=readJson(installedPath);}catch{}
 const kinds=new Set(problems.map(p=>p.kind));
 if(kinds.has('deployment')&&installed.commit===basename(slot)&&commitPattern.test(installed.commit)){writeFlushed(join(slot,'deployment-ota.json'),JSON.stringify({commit:installed.commit})+'\n');log({status:'repaired',part:'deployment-ota.json'});}
 if(kinds.has('node_modules')&&!kinds.has('signed-files')){
  try{prepare(slot,run);run('sync',[]);log({status:'repaired',part:'node_modules'});}catch(error){log({status:'repair-failed',part:'node_modules',error:String(error.message).slice(0,160)});}
 }
 problems=runtimeProblems(slot,{verify});
 if(!problems.length)return {status:'repaired',slot};
 // Not repairable here: fall back to the previous release when that one is intact.
 const previous=typeof installed.previous==='string'?installed.previous:null;
 if(previous&&existsSync(previous)&&!lstatSync(previous).isSymbolicLink()&&realpathSync(previous)!==slot&&!runtimeProblems(previous,{verify}).length){
  const tmp=join(dirname(app),'.daw-one-'+randomUUID());symlinkSync(previous,tmp);renameSync(tmp,app);
  // Record the slot that now runs, so the updater offers (and can cleanly reinstall) the newer release again.
  let release=null;try{release=readJson(join(previous,'release-manifest.json')).release;}catch{}
  const name=basename(previous);writeFlushed(installedPath,JSON.stringify({...installed,commit:commitPattern.test(name)?name:null,release,previous:null,recoveredFrom:basename(slot)})+'\n',0o600);
  run('sync',[]);
  log({status:'rolled-back',from:slot,to:previous,problems});return {status:'rolled-back',slot:previous,problems};
 }
 log({status:'unrepaired',slot,problems});return {status:'unrepaired',slot,problems};
}

/**
 * 3.17.6 (owner's request, 29 November 2026): Chromium draws with the GPU again for smoother scrolling. The device's
 * own kiosk.sh is carried into every new release slot; the updater sets its GPU flag there, so no system maintenance is
 * needed. A later release can set KIOSK_GPU=false to restore --disable-gpu (against v3d ring-buffer hangs).
 */
export const KIOSK_GPU=true;
export function kioskGpuText(text,gpu=KIOSK_GPU){
 return gpu?text.replace(' --kiosk --disable-gpu \\',' --kiosk \\'):text.includes(' --disable-gpu')?text:text.replace(' --kiosk \\',' --kiosk --disable-gpu \\');
}

/**
 * 3.17.7: lighter installs. When the signed package-lock.json is byte-identical to the running release's and that
 * release's runtime packages are intact, the new slot reuses them as hard links instead of running `npm ci`.
 * That replaces thousands of file writes, a recursive chown and the CPU burst of npm with a cheap link pass. Updates
 * stopped at exactly that point on the owner's Pi, with the 5 V rail dipping (red LED). Returns false whenever
 * reuse is not provably safe; the caller then builds node_modules as before.
 */
export function reusableRuntime(activeSlot,dest){
 try{
  const before=readFileSync(join(activeSlot,'package-lock.json')),after=readFileSync(join(dest,'package-lock.json'));
  if(!before.equals(after)||!existsSync(join(activeSlot,'node_modules'))||lstatSync(join(activeSlot,'node_modules')).isSymbolicLink())return false;
  return nodeModuleProblems(activeSlot).length===0;
 }catch{return false;}
}
/** Build the slot's runtime the light way when possible. `run` executes a command; `prepare` is prepareRuntime. */
export function prepareSlotRuntime({activeSlot,dest,run,prepare,log=()=>{}}){
 if(reusableRuntime(activeSlot,dest)){
  try{
   // Permissions first (the updater runs with UMask=0077), on the few hundred release files only; then link.
   run('nice',['-n','19','chown','-R','root:root',dest]);
   run('nice',['-n','19','chmod','-R','a+rX,go-w',dest]);
   run('nice',['-n','19','cp','-al',join(activeSlot,'node_modules'),join(dest,'node_modules')]);
   if(nodeModuleProblems(dest).length===0){log({runtime:'reused'});return 'reused';}
  }catch(error){log({runtime:'reuse-failed',error:String(error.message).slice(0,120)});}
  try{run('rm',['-rf',join(dest,'node_modules')]);}catch{}
 }
 prepare(dest,run);log({runtime:'built'});return 'built';
}

/**
 * 3.17.8: cap the CPU clock while an install does its heavy work and the screen restarts. On the owner's Pi the 5 V
 * rail (HAT regulator, rated 3 A, shared with a 0.6 A display) dipped under combined peaks during installs (red LED).
 * A lower clock lowers both the current spikes and the voltage the SoC asks for. Returns a restore function that is
 * safe to call more than once; values are only lowered, never raised, and a reboot restores them anyway.
 */
export function calmCpu({root='/sys/devices/system/cpu/cpufreq',limitKhz=1000000,list=readdirSync,read=readFileSync,write=writeFileSync}={}){
 const changed=[];
 try{
  for(const name of list(root).filter(n=>/^policy\d+$/.test(n))){
   const path=join(root,name,'scaling_max_freq'),before=String(read(path,'utf8')).trim();
   if(/^\d+$/.test(before)&&Number(before)>limitKhz){write(path,String(limitKhz));changed.push([path,before]);}
  }
 }catch{}
 let restored=false;
 return ()=>{if(restored)return;restored=true;for(const [path,before] of changed){try{write(path,before);}catch{}}};
}

/** 3.19: small, continuous writeback during an install. The owner's card hung on large write bursts and an
 * install passed with these limits (30 November 2026). Returns a restore function; never throws. */
export function calmWrites({root='/proc/sys/vm',backgroundBytes=1048576,limitBytes=4194304,read=readFileSync,write=writeFileSync}={}){
 const keys=['dirty_background_bytes','dirty_bytes','dirty_background_ratio','dirty_ratio'],before={};
 try{for(const k of keys)before[k]=String(read(join(root,k),'utf8')).trim();}catch{return ()=>{};}
 if(!keys.every(k=>/^\d+$/.test(before[k])))return ()=>{};
 let changed=false;
 try{write(join(root,'dirty_bytes'),String(limitBytes));write(join(root,'dirty_background_bytes'),String(backgroundBytes));changed=true;}catch{}
 let restored=false;
 return ()=>{if(restored||!changed)return;restored=true;
  // Writing a *_bytes value zeroes its *_ratio twin and the reverse, so restore whichever was in use.
  for(const [bytes,ratio] of [['dirty_bytes','dirty_ratio'],['dirty_background_bytes','dirty_background_ratio']]){try{if(before[bytes]!=='0')write(join(root,bytes),before[bytes]);else write(join(root,ratio),before[ratio]);}catch{}}
 };
}
