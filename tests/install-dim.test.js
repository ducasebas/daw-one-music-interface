import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {InstallDim,installBrightness} from '../server/install-dim.js';

function store(display){let value={revision:1,display:{timeoutSeconds:120,...display}};return {get:()=>value,save:(rev,patch)=>{if(rev!==value.revision)throw Error('stale');value={...value,...patch,revision:rev+1};return value;}};}
const dir=t=>{const d=mkdtempSync(join(tmpdir(),'tunebox-dim-'));t.after(()=>rmSync(d,{recursive:true,force:true}));return d;};

test('3.25: the screen dims while the updater works and the owner\'s brightness comes back after',t=>{
 const directory=dir(t),prefs=store({brightnessMode:'manual',brightness:72});let changes=0;
 const dim=new InstallDim({directory,preferences:prefs,onChange:()=>changes++});
 dim.update('checking');assert.equal(prefs.get().display.brightness,72,'checking is light: no dim');
 dim.update('downloading');assert.equal(prefs.get().display.brightness,installBrightness);assert.equal(prefs.get().display.brightnessMode,'manual');
 dim.update('installing');dim.update('restarting');assert.equal(changes,1,'dimmed once');
 dim.update('installed');assert.equal(prefs.get().display.brightness,72);assert.equal(prefs.get().display.timeoutSeconds,120,'other display settings untouched');
 assert.equal(existsSync(join(directory,'install-dim.json')),false);assert.equal(changes,2);
});
test('3.25: automatic brightness is restored, also by a new process after a restart or power cut mid-install',t=>{
 const directory=dir(t),prefs=store({brightnessMode:'auto',brightness:60});
 new InstallDim({directory,preferences:prefs}).update('preparing');
 assert.equal(prefs.get().display.brightnessMode,'manual');assert.equal(existsSync(join(directory,'install-dim.json')),true);
 const after=new InstallDim({directory,preferences:prefs});assert.equal(after.active,true);
 after.update('installed');assert.equal(prefs.get().display.brightnessMode,'auto');assert.equal(prefs.get().display.brightness,60);
 after.update('error');assert.equal(prefs.get().display.brightness,60,'nothing more to restore');
});
test('3.25: an error or an idle state restores at once; a damaged record is ignored',t=>{
 const directory=dir(t),prefs=store({brightnessMode:'manual',brightness:40}),dim=new InstallDim({directory,preferences:prefs});
 dim.update('verifying');dim.update('error');assert.equal(prefs.get().display.brightness,40);
 const damaged=new InstallDim({directory,preferences:prefs,read:()=>({schema:1,brightnessMode:'loud',brightness:'x'})});assert.equal(damaged.active,false);
});
