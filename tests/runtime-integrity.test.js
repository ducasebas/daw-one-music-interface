import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,symlinkSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runtimeProblems,repairRuntime} from '../deploy/ota/runtime-integrity.mjs';
const A='a'.repeat(40),B='b'.repeat(40);
function slot(root,commit,{express='{"name":"express"}',deployment=`{"commit":"${commit}"}`}={}){
 const dir=join(root,'releases',commit);mkdirSync(join(dir,'node_modules/express'),{recursive:true});mkdirSync(join(dir,'node_modules/qs'),{recursive:true});
 writeFileSync(join(dir,'release-manifest.json'),JSON.stringify({schema:1,release:'r-'+commit.slice(0,4),files:[]}));
 writeFileSync(join(dir,'package-lock.json'),JSON.stringify({packages:{'':{},'node_modules/express':{},'node_modules/qs':{},'node_modules/vite':{dev:true}}}));
 writeFileSync(join(dir,'node_modules/express/package.json'),express);writeFileSync(join(dir,'node_modules/qs/package.json'),'{"name":"qs"}');
 if(deployment!==null)writeFileSync(join(dir,'deployment-ota.json'),deployment);return dir;
}
function setup(){const root=mkdtempSync(join(tmpdir(),'tunebox-integrity-'));const app=join(root,'daw-one'),installed=join(root,'installed.json');return {root,app,installed};}
const okVerify=()=>{};
test('an intact release needs nothing; dev packages are ignored',()=>{
 const {root,app,installed}=setup();try{const s=slot(root,A);symlinkSync(s,app);
  assert.deepEqual(runtimeProblems(s,{verify:okVerify}),[]);
  const calls=[];assert.equal(repairRuntime({app,installedPath:installed,run:(c)=>calls.push(c),prepare:()=>calls.push('prepare'),verify:okVerify}).status,'ok');assert.deepEqual(calls,[]);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('the owner case: empty express package.json and empty deployment-ota.json are repaired and flushed',()=>{
 const {root,app,installed}=setup();try{const s=slot(root,A,{express:'',deployment:''});symlinkSync(s,app);writeFileSync(installed,JSON.stringify({commit:A,release:'r-aaaa',previous:join(root,'releases',B)}));
  const kinds=runtimeProblems(s,{verify:okVerify}).map(p=>p.kind);assert.deepEqual(kinds,['deployment','node_modules']);
  const calls=[],logs=[];
  const result=repairRuntime({app,installedPath:installed,verify:okVerify,log:v=>logs.push(v.status),run:(c)=>calls.push(c),prepare:(dir)=>{calls.push('prepare');writeFileSync(join(dir,'node_modules/express/package.json'),'{"name":"express"}');}});
  assert.equal(result.status,'repaired');assert.deepEqual(calls,['prepare','sync']);
  assert.deepEqual(JSON.parse(readFileSync(join(s,'deployment-ota.json'),'utf8')),{commit:A});assert.equal(realpathSync(app),s);
  assert.deepEqual(logs,['damaged','repaired','repaired']);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('damaged signed files fall back to an intact previous release and record it for the updater',()=>{
 const {root,app,installed}=setup();try{const s=slot(root,A),p=slot(root,B);symlinkSync(s,app);writeFileSync(installed,JSON.stringify({commit:A,release:'r-aaaa',previous:p,sequence:7}));
  const verify=dir=>{if(dir===s)throw Error('Payload hash mismatch');};const calls=[];
  const result=repairRuntime({app,installedPath:installed,verify,run:c=>calls.push(c),prepare:()=>calls.push('prepare')});
  assert.equal(result.status,'rolled-back');assert.equal(realpathSync(app),p);assert.ok(!calls.includes('prepare'),'signed files are never "repaired" locally');
  assert.deepEqual(JSON.parse(readFileSync(installed,'utf8')),{commit:B,release:'r-bbbb',previous:null,sequence:7,recoveredFrom:A});
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('a failed repair without an intact previous release leaves the slot as it is and says so',()=>{
 const {root,app,installed}=setup();try{const s=slot(root,A,{express:''}),p=slot(root,B,{express:''});symlinkSync(s,app);writeFileSync(installed,JSON.stringify({commit:A,previous:p}));
  const result=repairRuntime({app,installedPath:installed,verify:okVerify,run:()=>{},prepare:()=>{throw Error('offline');}});
  assert.equal(result.status,'unrepaired');assert.equal(realpathSync(app),s);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('the updater flushes before activation and after install, and the app unit runs the check before every start',()=>{
 const update=readFileSync('deploy/ota/update.mjs','utf8'),ota=readFileSync('deploy/install-ota.sh','utf8');
 const sync=update.indexOf("run('sync',[]);"),activate=update.indexOf('await activate(host,manifest,report);');
 assert.ok(sync>0&&sync<activate,'sync before activation');assert.match(update,/run\('sync',\[\]\);recordDuration\(\);report\('installed'\);/);
 assert.match(ota,/runtime-integrity\.mjs,repair-runtime\.mjs/);assert.match(ota,/check-imports\.mjs" "\$stage" update\.mjs repair-runtime\.mjs/);
 assert.match(ota,/ExecStartPre=-\+\/bin\/sh -c '\/usr\/bin\/sha256sum --strict --check --quiet \/usr\/local\/lib\/daw-one-updater\/updater\.sha256 && exec \/usr\/bin\/flock -n \/run\/daw-one-update\.lock \/usr\/bin\/node \/usr\/local\/lib\/daw-one-updater\/repair-runtime\.mjs'/);
 assert.match(ota,/\/etc\/systemd\/system\/daw-one\.service\.d\/runtime-integrity\.conf/);
});
test('the start check hashes the signed files but tolerates files that appear later (for example __pycache__)',async()=>{
 const {signedFileCheck}=await import('../deploy/ota/runtime-integrity.mjs');const {createHash}=await import('node:crypto');
 const root=mkdtempSync(join(tmpdir(),'tunebox-signed-'));
 try{mkdirSync(join(root,'server'));writeFileSync(join(root,'server/index.js'),'ok');
  const sha=createHash('sha256').update('ok').digest('hex');writeFileSync(join(root,'release-manifest.json'),JSON.stringify({schema:1,release:'r',files:[{path:'server/index.js',sha256:sha}]}));
  mkdirSync(join(root,'deploy/__pycache__'),{recursive:true});writeFileSync(join(root,'deploy/__pycache__/x.pyc'),'x');
  assert.doesNotThrow(()=>signedFileCheck(root));
  writeFileSync(join(root,'server/index.js'),'');assert.throws(()=>signedFileCheck(root),/Damaged signed file server\/index\.js/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
