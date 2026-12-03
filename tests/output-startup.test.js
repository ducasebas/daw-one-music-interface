import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {outputVolumeController,outputRaw,outputRollbackCompatible} from '../deploy/manager/output-volume.mjs';
import {initializeOutput} from '../deploy/manager/output-boot.mjs';

test('startup replaces a driver unity default with the last bounded local level, or zero when no state exists',async()=>{
 for(const saved of [null,{schema:1,value:20,muted:false},{schema:1,value:90,muted:false},{schema:1,value:20,muted:true}]){
  let raw=103;const changes=[];
  const controller=outputVolumeController({read:()=>saved,write:()=>{},limit:async()=>40,run:async(_p,a)=>{
   if(a.includes('cget'))return `numid=1,iface=MIXER,name='Digital Volume'\n ; type=INTEGER,access=rw---R--,values=1,min=0,max=127,step=0\n : values=${raw}\n`;
   raw=Number(a.at(-1));changes.push(raw);return '';
  }});
  const state=await initializeOutput({request:()=>controller.restore()});
  assert.equal(raw,saved?.muted?0:outputRaw(Math.min(saved?.value||0,40)));assert.ok(state.value<=40);assert.ok(changes.every(n=>n<=103));
 }
});
test('a late local card has bounded startup waiting; unknown or excessive output never releases playback',async()=>{
 let calls=0,waits=0;
 const ready={supported:true,raw:55,value:20,limit:40};
 assert.deepEqual(await initializeOutput({request:async()=>{if(++calls<3)throw Error('not ready');return ready;},sleep:async()=>waits++}),ready);assert.equal(calls,3);assert.equal(waits,2);
 for(const bad of [{supported:false},{...ready,raw:127},{...ready,value:90},{...ready,limit:NaN}])await assert.rejects(initializeOutput({request:async()=>bad,sleep:async()=>{},attempts:2}),/player stays stopped/);
});
test('the startup guard is an ordered requirement for local audio and a bounded dependency of the UI',()=>{
 const install=readFileSync('deploy/install-manager.sh','utf8');
 const guard=install.split('cat > "$stage/output-init.service"')[1].split('\nUNIT')[0];
 assert.match(guard,/After=daw-one-manager.service sound.target alsa-restore.service/);assert.match(guard,/Before=tunebox-player.service squeezelite.service daw-one.service/);assert.match(guard,/RemainAfterExit=yes/);assert.match(guard,/TimeoutStartSec=20/);
 const player=install.split('cat > "$stage/output-player.conf"')[1].split('\nUNIT')[0];assert.match(player,/Requires=daw-one-output-init.service/);assert.match(player,/After=daw-one-output-init.service/);
 assert.match(install,/for tunebox_player_unit in tunebox-player.service squeezelite.service/);
 const backend=install.split('cat > "$stage/backend.conf"')[1].split('\nUNIT')[0];assert.match(backend,/Wants=daw-one-manager.service daw-one-output-init.service/);assert.match(backend,/After=daw-one-manager.service daw-one-output-init.service/);
});

test('fixed-input setup never offers manual rollback to a version without local amplifier controls',()=>{
 const setup={schema:1,fixedInput:true};
 assert.equal(outputRollbackCompatible({},'/old',{read:()=>null}),true);
 assert.equal(outputRollbackCompatible(setup,'/old',{read:()=>({schema:1,files:[]})}),false);
 assert.equal(outputRollbackCompatible(setup,'/compatible',{read:()=>({schema:1,files:[{path:'server/output-volume.js'},{path:'deploy/manager/output-volume.mjs'}]})}),true);
});
