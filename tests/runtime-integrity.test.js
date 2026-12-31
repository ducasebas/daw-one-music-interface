import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,symlinkSync,realpathSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runtimeProblems,repairRuntime,signedFileCheck} from '../deploy/ota/verify-tree.mjs';
import {systemPayload,maintenancePlan,maintenanceBody} from '../deploy/ota/maintenance.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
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
test('the updater flushes before activation and after install, and checks the active release at every run',()=>{
 const update=readFileSync('deploy/ota/update.mjs','utf8');
 const sync=update.indexOf("run('sync',[]);"),activate=update.indexOf('await activate(host,manifest,report);');
 assert.ok(sync>0&&sync<activate,'sync before activation');assert.match(update,/run\('sync',\[\]\);restoreCpu\(\);restoreWrites\(\);recordDuration\(\);report\('installed'\);/);
 const recover=update.indexOf("if(process.argv.includes('--recover'))process.exit(0);"),repair=update.indexOf('repairRuntime({app,'),maintenance=update.indexOf('const interrupted=interruptedMaintenance();');
 assert.ok(recover>0&&recover<repair&&repair<maintenance,'after the activation journal, before anything that could stop the run');
 assert.match(update,/import \{verifyTree,repairRuntime,kioskGpuText,prepareSlotRuntime,calmCpu,calmWrites\} from '\.\/verify-tree\.mjs';/);
});
test('the accepted READY release used the light path; LOCAL explicitly requires only its declared volume-service changes',()=>{
 // 3.17.2's new updater files made the installed planner choose full system maintenance, during which the owner's
 // Pi reset (28 November 2026). 3.26.0 was a deliberate system update; from it on, hotfixes take the light path again.
 // The installed planner decides, so compare against the published payload of 3.26.0 (installed on 2 December 2026).
 const earlier=JSON.parse(readFileSync('tests/fixtures/ota-3.26.0/host-payload.json','utf8'));
 const before=JSON.parse(readFileSync('tests/fixtures/ota-3.27.0/host-payload.json','utf8'));
 assert.equal(maintenancePlan(earlier,before).kind,'update-tools','preserve the historical light-path check');
 const local=JSON.parse(readFileSync('tests/fixtures/ota-3.27.3/host-payload.json','utf8'));
 const comparable=p=>({...p,files:p.files.filter(([path])=>!path.startsWith('dist/')&&path!=='deploy/ota/public.pem')});
 const plan=maintenancePlan(comparable(before),comparable(local));
 assert.equal(plan.kind,'system');
 assert.deepEqual(plan.changed,['deploy/install-manager.sh','deploy/manager/bluetooth.mjs','deploy/manager/output-boot.mjs','deploy/manager/output-volume.mjs','deploy/manager/root-adapter.mjs','shared/device-manager.js','shared/volume.js']);
 assert.equal(before.bodyHash,local.bodyHash);assert.equal(before.service,local.service);assert.equal(before.timer,local.timer);
});
for(const version of ['3.27.2','3.27.3'])test('published FOOTER preserved accepted '+version+' host payload',()=>{
 const before=JSON.parse(readFileSync(`tests/fixtures/ota-${version}/host-payload.json`,'utf8')),after=JSON.parse(readFileSync('tests/fixtures/ota-3.27.4/host-payload.json','utf8'));
 assert.deepEqual(maintenancePlan(before,after),{kind:'none',changed:[],progress:false});
});
test('published SOURCES required system maintenance and retained the accepted installer body and units',()=>{
 const before=JSON.parse(readFileSync('tests/fixtures/ota-3.27.4/host-payload.json','utf8')),after=JSON.parse(readFileSync('tests/fixtures/ota-3.28.0/host-payload.json','utf8')),plan=maintenancePlan(before,after);
 assert.equal(plan.kind,'system');assert.ok(plan.changed.includes('deploy/manager/spotify.mjs'));assert.ok(plan.changed.includes('deploy/install-sources.sh'));assert.ok(plan.changed.includes('deploy/manager/root-adapter.mjs'));
 assert.equal(before.bodyHash,after.bodyHash);assert.equal(before.service,after.service);assert.equal(before.timer,after.timer);
});
test('the offline maintenance repair declares a changed preflight while preserving every later install phase',()=>{
 const before=JSON.parse(readFileSync('tests/fixtures/ota-3.28.0/host-payload.json','utf8')),root=mkdtempSync(join(tmpdir(),'tunebox-offline-plan-'));
 try{
  for(const d of ['deploy','shared','server'])symlinkSync(join(process.cwd(),d),join(root,d));
  const files=execFileSync('git',['ls-files','deploy','shared','server'],{encoding:'utf8'}).trim().split('\n').map(path=>({path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')}));
  writeFileSync(join(root,'release-manifest.json'),JSON.stringify({schema:1,release:'candidate',files}));const after=systemPayload(root),plan=maintenancePlan(before,after);
  assert.equal(plan.kind,'system');assert.ok(plan.changed.includes('deploy/update-appliance.sh'));assert.ok(plan.changed.includes('deploy/ota/policy.mjs'));
  assert.notEqual(before.bodyHash,after.bodyHash);assert.equal(before.service,after.service);assert.equal(before.timer,after.timer);
  const withoutPreflight=text=>maintenanceBody(text).replace(/node --input-type=module - "\$repo" <<'JS'\n[\s\S]*?\nJS/g,block=>block.includes('localHttp')?'__EXPLICIT_REQUEST_PREFLIGHT__':block);
  assert.equal(withoutPreflight(readFileSync('deploy/update-appliance.sh','utf8')),withoutPreflight(readFileSync('tests/fixtures/ota-3.28.0/update-appliance.sh','utf8')));
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('power recovery deliberately refreshes its declared host dependencies from installed SOURCES without changing install pacing or units',()=>{
 const before=JSON.parse(readFileSync('tests/fixtures/ota-3.28.1/host-payload.json','utf8')),root=mkdtempSync(join(tmpdir(),'tunebox-recovery-plan-'));
 try{
  for(const d of ['deploy','shared','server'])symlinkSync(join(process.cwd(),d),join(root,d));
  const files=execFileSync('git',['ls-files','deploy','shared','server'],{encoding:'utf8'}).trim().split('\n').map(path=>({path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')}));
  writeFileSync(join(root,'release-manifest.json'),JSON.stringify({schema:1,release:'candidate',files}));
  const after=systemPayload(root),plan=maintenancePlan(before,after);
  assert.equal(plan.kind,'system');
  assert.deepEqual(plan.changed,['deploy/display/control.py','deploy/manager/dsp.mjs','deploy/manager/output-volume.mjs','deploy/manager/power-telemetry.mjs','deploy/manager/progress.html','deploy/manager/root-adapter.mjs','deploy/ota/maintenance.mjs','deploy/ota/policy.mjs','deploy/ota/update.mjs','deploy/power/pd_request.py','shared/device-manager.js','shared/dsp-settings.js','shared/volume.js']);
  assert.equal(before.bodyHash,after.bodyHash);assert.equal(before.service,after.service);assert.equal(before.timer,after.timer);
  assert.equal(readFileSync('deploy/update-appliance.sh','utf8'),readFileSync('tests/fixtures/ota-3.28.1/update-appliance.sh','utf8'));
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('the start check hashes the signed files but tolerates files that appear later (for example __pycache__)',()=>{
 const root=mkdtempSync(join(tmpdir(),'tunebox-signed-'));
 try{mkdirSync(join(root,'server'));writeFileSync(join(root,'server/index.js'),'ok');
  const sha=createHash('sha256').update('ok').digest('hex');writeFileSync(join(root,'release-manifest.json'),JSON.stringify({schema:1,release:'r',files:[{path:'server/index.js',sha256:sha}]}));
  mkdirSync(join(root,'deploy/__pycache__'),{recursive:true});writeFileSync(join(root,'deploy/__pycache__/x.pyc'),'x');
  assert.doesNotThrow(()=>signedFileCheck(root));
  writeFileSync(join(root,'server/index.js'),'');assert.throws(()=>signedFileCheck(root),/Damaged signed file server\/index\.js/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('3.17.6: after an install the updater keeps only the running and the previous release, and drops the archive',()=>{
 const update=readFileSync('deploy/ota/update.mjs','utf8');
 assert.match(update,/e\.name!==manifest\.commit&&e\.name!==previous\)spares\.add\(e\.name\)/);
 assert.match(update,/run\('nice',\['-n','19','ionice','-c','3','python3',new URL\('\.\/safe-extract\.py',import\.meta\.url\)\.pathname,archive,dest\]\);rmSync\(archive,\{force:true\}\);/);
});
test('3.26: the GPU is on in the host kiosk script itself, and the updater keeps the choice after system maintenance',async()=>{
 const {kioskGpuText,KIOSK_GPU}=await import('../deploy/ota/verify-tree.mjs');
 // Owner, 2 December 2026: "zeker weten gpu aan!". 3.26 is a deliberate system update, so the host script changes too.
 const original=readFileSync('deploy/kiosk.sh','utf8');assert.match(original,/ --kiosk \\\n/);assert.doesNotMatch(original,/--disable-gpu/);
 assert.equal(KIOSK_GPU,true);assert.equal(kioskGpuText(original,true),original,'nothing to remove');
 const off=kioskGpuText(original,false);assert.match(off,/ --kiosk --disable-gpu \\/);assert.equal(kioskGpuText(off,true),original,'reversible');
 const update=readFileSync('deploy/ota/update.mjs','utf8');
 const copy=update.indexOf("copyFileSync(app+'/'+file,dest+'/'+file)"),gpu=update.indexOf("kioskGpu(dest+'/kiosk.sh')"),sync=update.indexOf("run('sync',[]);");
 assert.ok(copy>0&&copy<gpu&&gpu<sync,'set in the new slot after copying and before the flush and activation');
 // System maintenance (update-appliance.sh) installs kiosk.sh from the release; the choice is applied again after it.
 const maintain=update.indexOf('const applianceChanged=maintainAppliance('),again=update.indexOf("kioskGpu(dest+'/kiosk.sh')",maintain),activate=update.indexOf('await activate(host,manifest,report);');
 assert.ok(maintain>0&&maintain<again&&again<activate);
});
test('3.17.7: an unchanged, intact runtime is linked instead of rebuilt; anything else still runs npm ci',async()=>{
 const {reusableRuntime,prepareSlotRuntime}=await import('../deploy/ota/verify-tree.mjs');
 const {cpSync,existsSync}=await import('node:fs');
 const root=mkdtempSync(join(tmpdir(),'tunebox-reuse-'));
 try{
  const active=slot(root,A),dest=join(root,'releases',B);mkdirSync(dest,{recursive:true});
  writeFileSync(join(dest,'package-lock.json'),readFileSync(join(active,'package-lock.json')));
  assert.equal(reusableRuntime(active,dest),true);
  const calls=[],run=(cmd,args)=>{calls.push([cmd,...args].join(' '));if(args[2]==='cp')cpSync(args[4],args[5],{recursive:true});};
  assert.equal(prepareSlotRuntime({activeSlot:active,dest,run,prepare:()=>assert.fail('npm ci must not run')}),'reused');
  assert.ok(existsSync(join(dest,'node_modules/express/package.json')));
  assert.deepEqual(calls.map(c=>c.split(' ').slice(0,3).join(' ')),['nice -n 19','nice -n 19','nice -n 19']);
  assert.match(calls[2],/cp -al .*node_modules .*node_modules/);
  // A different lock, or damaged packages in the running release, fall back to the full build.
  const other=join(root,'releases','c'.repeat(40));mkdirSync(other,{recursive:true});writeFileSync(join(other,'package-lock.json'),'{"packages":{}}');
  assert.equal(reusableRuntime(active,other),false);let built=0;
  assert.equal(prepareSlotRuntime({activeSlot:active,dest:other,run:()=>{},prepare:()=>built++}),'built');assert.equal(built,1);
  writeFileSync(join(active,'node_modules/express/package.json'),'');const again=join(root,'releases','d'.repeat(40));mkdirSync(again,{recursive:true});writeFileSync(join(again,'package-lock.json'),readFileSync(join(active,'package-lock.json')));
  assert.equal(reusableRuntime(active,again),false,'an empty package.json in the running release is not copied forward');
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('3.17.7: the updater uses the light runtime step',()=>{
 assert.match(readFileSync('deploy/ota/update.mjs','utf8'),/report\('preparing'\);prepareSlotRuntime\(\{activeSlot:realpathSync\(app\),dest,run,prepare:prepareRuntime/);
});
test('3.17.8: installs cap the CPU clock until after the screen restart, and always restore it',async()=>{
 const {calmCpu}=await import('../deploy/ota/verify-tree.mjs');
 const files=new Map([['/c/policy0/scaling_max_freq','1800000\n'],['/c/policy1/scaling_max_freq','900000\n']]);
 const restore=calmCpu({root:'/c',list:()=>['policy0','policy1','cpuidle'],read:p=>files.get(p),write:(p,v)=>files.set(p,v)});
 assert.equal(files.get('/c/policy0/scaling_max_freq'),'1000000');assert.equal(files.get('/c/policy1/scaling_max_freq'),'900000\n','never raised');
 restore();restore();assert.equal(files.get('/c/policy0/scaling_max_freq'),'1800000');
 assert.doesNotThrow(()=>calmCpu({root:'/missing',list:()=>{throw Error('no cpufreq');}})(),'no cpufreq: nothing happens');
 const update=readFileSync('deploy/ota/update.mjs','utf8');
 const cap=update.indexOf("const restoreWrites=calmWrites(),restoreCpu=calmCpu({limitKhz:stepCpuKhz});process.on('exit',restoreCpu);process.on('exit',restoreWrites);"),prep=update.indexOf("report('downloading',{percent:0})"),kiosk=update.indexOf("run('systemctl',['restart','daw-one-kiosk.service'])"),back=update.indexOf('restoreCpu();restoreWrites();recordDuration()');
 assert.ok(cap>0&&cap<prep&&kiosk<back,'3.19: capped before the download, restored after the screen restart');
});
test('3.19: installs use small writeback and restore the previous mode; stale slots cannot block an install',async()=>{
 const {calmWrites}=await import('../deploy/ota/verify-tree.mjs');
 const files=new Map([['/vm/dirty_background_bytes','0'],['/vm/dirty_bytes','0'],['/vm/dirty_background_ratio','10'],['/vm/dirty_ratio','20']]);
 const restore=calmWrites({root:'/vm',read:p=>files.get(p),write:(p,v)=>files.set(p,v)});
 assert.equal(files.get('/vm/dirty_bytes'),'4194304');assert.equal(files.get('/vm/dirty_background_bytes'),'1048576');
 restore();restore();assert.equal(files.get('/vm/dirty_ratio'),'20');assert.equal(files.get('/vm/dirty_background_ratio'),'10');
 assert.doesNotThrow(()=>calmWrites({root:'/missing',read:()=>{throw Error('no proc');}})());
 const update=readFileSync('deploy/ota/update.mjs','utf8'),prune=update.indexOf('slots left by interrupted attempts'),full=update.indexOf("throw Error('Release storage full");
 assert.ok(prune>0&&prune<full,'stale slots are removed before the storage check');
 assert.match(update,/name!==active&&name!==previous&&name!==manifest\.commit/);
});
test('3.24: the updater installs in steps: a 900 MHz cap, a pause after each heavy step, extraction at the lowest priority',()=>{
 const update=readFileSync('deploy/ota/update.mjs','utf8');
 assert.match(update,/const stepCpuKhz=900000,stepPauseMs=3000/);
 const at=label=>update.indexOf(label);
 const cap=at('calmCpu({limitKhz:stepCpuKhz})'),download=at("report('downloading',{percent:0})"),verify=at("report('verifying')"),prepare=at("report('preparing')"),display=update.lastIndexOf('await prepareDisplay()');
 assert.ok(cap>0&&cap<download&&download<verify&&verify<prepare&&prepare<display);
 const pauses=[...update.matchAll(/await settle\(stepPauseMs\)/g)].map(m=>m.index);
 assert.ok(pauses.some(i=>i>cap&&i<download),'a pause after the cap, before the download');
 assert.ok(pauses.some(i=>i>download&&i<verify),'a pause after the download');
 assert.ok(pauses.some(i=>i>verify&&i<prepare),'a pause after the extraction');
 assert.ok(pauses.some(i=>i>prepare&&i<display),'a pause before activation');
 assert.match(readFileSync('server/manual-update.js','utf8'),/if\(paused\)await this\.sleep\(3000\);/);
});
test('source host files after installed 3.28.3 match its pinned helper dependencies and complete installer',()=>{
 const before=JSON.parse(readFileSync('tests/fixtures/ota-3.28.3/host-payload.json','utf8')),root=mkdtempSync(join(tmpdir(),'tunebox-3283-plan-'));
 try{
  for(const d of ['deploy','shared','server'])symlinkSync(join(process.cwd(),d),join(root,d));
  const files=execFileSync('git',['ls-files','deploy','shared','server'],{encoding:'utf8'}).trim().split('\n').map(path=>({path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')}));
  writeFileSync(join(root,'release-manifest.json'),JSON.stringify({schema:1,release:'candidate',files}));
  const plan=maintenancePlan(before,systemPayload(root));
  // 3.30.9 is a deliberate system update (owner's Pi, 31 December 2026: standby/Bluetooth deadlock, power actions,
  // PD retry). 3.30.11 adds the low-volume analog/digital split in the amplifier lane (owner's tick test, 31 December
  // 2026). Exactly these four host files change; installer, pacing and units stay as installed.
  assert.equal(plan.kind,'system');
  assert.deepEqual(plan.changed,['deploy/manager/dsp.mjs','deploy/manager/output-volume.mjs','deploy/manager/root-adapter.mjs','deploy/power/pd_request.py']);
  assert.equal(readFileSync('deploy/update-appliance.sh','utf8'),readFileSync('tests/fixtures/ota-3.28.3/update-appliance.sh','utf8'));
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('copied progress assets match the original signed installed baseline as well as the source helpers',()=>{
 const progress=JSON.parse(readFileSync('tests/fixtures/ota-3.28.3/progress-assets.json','utf8'));
 assert.deepEqual(progress.files.map(([path])=>path).sort(),['dist/appliance.css','dist/appliance.js']);
 for(const [path,sha256] of progress.files)assert.equal(createHash('sha256').update(readFileSync(path.replace(/^dist\//,'public/'))).digest('hex'),sha256,path);
});
