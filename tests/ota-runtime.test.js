import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,statSync,symlinkSync,rmSync,chmodSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {prepareRuntime,writeDeployment,checkRuntime} from '../deploy/ota/prepare-runtime.mjs';

const commit='a'.repeat(40);
function runtimeFixture(run){
  const root=mkdtempSync(join(tmpdir(),'tunebox-runtime-check-'));
  try{
    const dependency=join(root,'node_modules','runtime-fixture');mkdirSync(dependency,{recursive:true});
    writeFileSync(join(root,'package.json'),JSON.stringify({type:'module',dependencies:{'runtime-fixture':'1.0.0'}}));
    writeFileSync(join(dependency,'package.json'),JSON.stringify({name:'runtime-fixture',type:'module',exports:{import:'./index.js',require:'./require.cjs'}}));
    writeFileSync(join(dependency,'index.js'),'export default 42;\n');
    writeFileSync(join(dependency,'require.cjs'),'module.exports = 42;\n');
    writeDeployment(root,commit);
    const calls=[];
    const execute=(command,args)=>{
      assert.equal(command,'runuser');assert.deepEqual(args.slice(0,8),['-u','dawone','--','env','-i','PATH=/usr/bin:/bin','NODE_ENV=production','/bin/bash']);
      calls.push([command,args]);return execFileSync('/bin/bash',args.slice(8),{stdio:'pipe'});
    };
    run({root,dependency,execute,calls});
  }finally{rmSync(root,{recursive:true,force:true});}
}

test('runtime preflight really imports ESM dependencies without starting the backend',()=>runtimeFixture(({root,execute,calls})=>{
  checkRuntime(root,execute,commit);assert.equal(calls.length,1);
  assert.deepEqual(readdirSync(root).sort(),['deployment-ota.json','node_modules','package.json']);
}));
test('preflight refuses truncated dependency metadata and broken ESM entrypoints before activation',()=>runtimeFixture(({root,dependency,execute})=>{
  const file=join(dependency,'package.json'),before=readFileSync(file);
  writeFileSync(file,'');
  assert.throws(()=>checkRuntime(root,execute,commit),error=>error.stderr.toString().includes('ERR_INVALID_PACKAGE_CONFIG'));
  writeFileSync(file,before);writeFileSync(join(dependency,'index.js'),'export default ;\n');
  assert.throws(()=>checkRuntime(root,execute,commit),error=>error.stderr.toString().includes('SyntaxError'));
}));
test('a readable dependency set is insufficient without the exact readable deployment marker',()=>runtimeFixture(({root,execute})=>{
  writeDeployment(root,'b'.repeat(40));assert.throws(()=>checkRuntime(root,execute,commit),/Command failed/);
  writeFileSync(join(root,'deployment-ota.json'),'');assert.throws(()=>checkRuntime(root,execute,commit),/Command failed/);
  rmSync(join(root,'deployment-ota.json'));assert.throws(()=>checkRuntime(root,execute,commit),/Command failed/);
}));
test('application preflight refuses unreadable deployment metadata',{skip:process.getuid?.()===0},()=>runtimeFixture(({root,execute})=>{
  chmodSync(join(root,'deployment-ota.json'),0);assert.throws(()=>checkRuntime(root,execute,commit),error=>error.stderr.toString().includes('EACCES'));
}));
test('deployment identity is atomic and public under private umask, refuses links and never overwrites the link target',()=>runtimeFixture(({root})=>{
  const before=process.umask(0o077);
  try{writeDeployment(root,commit);}finally{process.umask(before);}
  assert.equal(statSync(join(root,'deployment-ota.json')).mode&0o777,0o644);
  assert.equal(JSON.parse(readFileSync(join(root,'deployment-ota.json'))).commit,commit);
  const target=join(root,'untouched');writeFileSync(target,'keep');
  rmSync(join(root,'deployment-ota.json'));symlinkSync(target,join(root,'deployment-ota.json'));
  assert.throws(()=>writeDeployment(root,commit),/Invalid deployment marker/);
  assert.equal(readFileSync(target,'utf8'),'keep');
  assert.equal(readdirSync(root).some(name=>name.endsWith('.tmp')),false);
  assert.throws(()=>writeDeployment(root,'not-a-commit'),/Invalid deployment commit/);
}));

test('OTA dependencies created under private umask become readable by the app without world write or external-link changes', {skip:process.platform!=='linux'},()=>{
  const root=mkdtempSync(join(tmpdir(),'tunebox-runtime-'));
  try{
    const dest=join(root,'candidate'),source=join(root,'fixture'),outside=join(root,'outside');
    mkdirSync(dest);mkdirSync(source);mkdirSync(outside,{mode:0o700});
    writeFileSync(join(source,'package.json'),JSON.stringify({name:'tunebox-runtime-fixture',version:'1.0.0',main:'index.js'}));
    writeFileSync(join(source,'index.js'),'module.exports = 42;\n',{mode:0o644});
    execFileSync('tar',['-czf',join(dest,'fixture.tgz'),'--transform=s,^,package/,','-C',source,'package.json','index.js']);
    writeFileSync(join(dest,'package.json'),JSON.stringify({name:'tunebox-runtime-install',version:'1.0.0',dependencies:{'tunebox-runtime-fixture':'file:fixture.tgz'}}));
    // Keep this test offline: its only dependency is a locally packed fixture.
    const npm=process.env.npm_execpath;
    assert.ok(npm,'Run through npm test so the tested npm executable is known');
    const env={...process.env,NPM_CONFIG_CACHE:join(root,'cache'),NPM_CONFIG_OFFLINE:'true'};
    execFileSync(process.execPath,[npm,'install','--prefix',dest,'--package-lock-only','--ignore-scripts','--no-audit','--no-fund'],{env,stdio:'pipe'});
    const external=join(outside,'private');writeFileSync(external,'outside\n',{mode:0o600});
    let modesBefore;
    prepareRuntime(dest,(command,args)=>{
      if(command==='chown')return; // The integration test does not need root.
      if(command==='runuser'){
        const tail=args.slice(args.indexOf('npm')+1);
        execFileSync(process.execPath,['--input-type=module','-e',
          'import {spawnSync} from "node:child_process";process.umask(0o077);const r=spawnSync(process.execPath,process.argv.slice(1),{stdio:"inherit"});process.exit(r.status??1);',
          npm,...tail],{env,stdio:'pipe'});
        const dependency=join(dest,'node_modules','tunebox-runtime-fixture');
        modesBefore=[statSync(dependency).mode&0o777,statSync(join(dependency,'index.js')).mode&0o777];
        symlinkSync(outside,join(dest,'node_modules','outside-link'));
        writeFileSync(join(dest,'runtime-tool'),'#!/bin/sh\n',{mode:0o777});
        return;
      }
      execFileSync(command,args,{stdio:'pipe'});
    });
    assert.deepEqual(modesBefore,[0o700,0o600]);
    const dependency=join(dest,'node_modules','tunebox-runtime-fixture');
    assert.equal(statSync(dependency).mode&0o777,0o755);
    assert.equal(statSync(join(dependency,'index.js')).mode&0o777,0o644);
    assert.equal(statSync(join(dest,'runtime-tool')).mode&0o777,0o755);
    assert.equal(statSync(outside).mode&0o777,0o700);
    assert.equal(statSync(external).mode&0o777,0o600);
    assert.match(readFileSync(join(dependency,'index.js'),'utf8'),/42/);
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('failed dependency installation never reaches runtime promotion',()=>{
  const calls=[];
  assert.throws(()=>prepareRuntime('/candidate',(command,args)=>{
    calls.push([command,args]);if(command==='runuser')throw Error('install failed');
  }),/install failed/);
  assert.equal(calls.some(([command,args])=>command==='chown'&&args.includes('root:root')),false);
  assert.equal(calls.some(([command])=>command==='chmod'),false);
});
