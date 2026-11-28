/**
 * Runtime integrity for the active release slot, checked before every app start (GUI 3.17.2).
 *
 * Owner's Pi, 28 November 2026: power was lost shortly after a successful update. ext4 left files that npm and the
 * updater had just written as zero-length (node_modules/express/package.json, deployment-ota.json), so the app
 * could no longer start. This module finds such damage and repairs what can be rebuilt locally:
 *  - node_modules: rebuilt with the same unprivileged `npm ci` the updater uses (prepareRuntime);
 *  - deployment-ota.json: rewritten from the updater's own installed.json when it names this slot.
 * Signed release files cannot be rebuilt without a download; if they are damaged, or a repair does not hold, the
 * previous release slot is activated when that one is intact. Everything written is flushed to the card.
 */
import {readFileSync,existsSync,lstatSync,realpathSync,openSync,closeSync,fsyncSync,writeFileSync,renameSync,symlinkSync} from 'node:fs';
import {join,basename,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createHash} from 'node:crypto';
/**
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
 const wanted=Object.entries(lock.packages||{}).filter(([path,info])=>path.startsWith('node_modules/')&&!info.dev&&!info.optional).map(([path])=>path);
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
 * Check and, where possible, repair the active slot. Returns what happened. `run` executes a command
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
