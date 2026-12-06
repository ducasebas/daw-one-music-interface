import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const root=process.cwd();
const offline={mode:'music-assistant',musicAssistant:{connected:false},device:{mode:'ready',amplifierEnabled:false,faults:[]},playback:{connected:false,playing:false},activity:{localPlayback:null}};

/** Execute the real signed shell script's Node preflight, with real loopback HTTP and fake read-only ALSA files. */
async function preflight(t,{state=offline,manual='1',ota='1',hardware='closed'}={}){
 const directory=mkdtempSync(join(tmpdir(),'tunebox-maintenance-preflight-'));
 const server=createServer((_q,r)=>{r.setHeader('Content-Type','application/json');r.end(JSON.stringify(state));});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{await new Promise(resolve=>server.close(resolve));rmSync(directory,{recursive:true,force:true});});
 const guard=join(directory,'read-only-fixture.mjs');
 writeFileSync(guard,`import fs from 'node:fs';import http from 'node:http';import {syncBuiltinESMExports} from 'node:module';
 const read=fs.readFileSync,get=http.get;
 fs.readFileSync=(path,...args)=>{if(path==='/proc/asound/pcm')return '01-00: Louder : Louder : playback 1\\n';if(path==='/proc/asound/card1/pcm0p/sub0/status'){if(${JSON.stringify(hardware)}==='missing')throw Error('Missing ALSA proof');return ${JSON.stringify(hardware==='running'?'state: RUNNING\nowner_pid : 111\n':'closed\n')};}return read(path,...args);};
 http.get=(options,...args)=>get(options?.hostname==='127.0.0.1'&&options.port===3001?{...options,port:${server.address().port}}:options,...args);syncBuiltinESMExports();`);
 const blocks=[...readFileSync('deploy/update-appliance.sh','utf8').matchAll(/node --input-type=module - "\$repo" <<'JS'\n([\s\S]*?)\nJS/g)];
 const source=blocks.find(m=>m[1].includes('localHttp')&&m[1].includes('canUpdate'))?.[1];assert.ok(source,'Actual maintenance preflight found');
 const env={...process.env,NODE_OPTIONS:'--import='+guard};delete env.TUNEBOX_APPLIANCE_MANUAL;delete env.TUNEBOX_APPLIANCE_OTA;
 if(manual!==null)env.TUNEBOX_APPLIANCE_MANUAL=manual;if(ota!==null)env.TUNEBOX_APPLIANCE_OTA=ota;
 return await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,['--input-type=module','-',root],{env,stdio:['pipe','pipe','pipe']});let out='',err='';
  const timer=setTimeout(()=>child.kill('SIGKILL'),5000);
  child.stdout.on('data',b=>out+=b);child.stderr.on('data',b=>err+=b);child.once('error',reject);child.once('close',code=>{clearTimeout(timer);resolve({code,out,err});});child.stdin.end(source);
 });
}

test('real maintenance accepts an explicit manual OTA with MA offline and locally proven silence',async t=>{
 const result=await preflight(t);assert.equal(result.code,0,result.err);
});
for(const [name,options] of [
 ['scheduled OTA',{manual:'0'}],
 ['legacy caller without an explicit request context',{manual:null}],
 ['a running ALSA output',{hardware:'running'}],
 ['missing ALSA proof',{hardware:'missing'}],
 ['a device fault',{state:{...offline,device:{...offline.device,faults:['thermal']}}}],
 ['a microphone measurement',{state:{...offline,activity:{...offline.activity,roomMeasurement:true}}}],
 ['Bluetooth audio',{state:{...offline,activity:{...offline.activity,bluetoothActive:true}}}],
 ['Spotify audio',{state:{...offline,activity:{...offline.activity,spotifyActive:true}}}],
 ['source software installation',{state:{...offline,sources:{software:{busy:true}}}}],
])test('real maintenance still refuses '+name+' while MA is offline',async t=>{
 const result=await preflight(t,options);assert.notEqual(result.code,0,result.out);
});
test('an explicit direct root maintenance command can use the same local silence proof',async t=>{
 const result=await preflight(t,{manual:null,ota:null});assert.equal(result.code,0,result.err);
});
test('scheduled maintenance retains the normal connected and paused MA path',async t=>{
 const result=await preflight(t,{manual:'0',state:{...offline,musicAssistant:{connected:true},playback:{connected:true,playing:false},activity:{localPlayback:false}}});assert.equal(result.code,0,result.err);
});
