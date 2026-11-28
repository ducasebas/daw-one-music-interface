#!/usr/bin/env node
/** Runs before every start of daw-one.service (as root, skipped while an update holds the lock). Never blocks the start. */
import {execFileSync} from 'node:child_process';
import {repairRuntime} from './runtime-integrity.mjs';
import {prepareRuntime} from './prepare-runtime.mjs';
const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'pipe',timeout:240000});
const log=value=>console.log(JSON.stringify({component:'tunebox-runtime-integrity',...value}));
try{const result=repairRuntime({run,prepare:prepareRuntime,log});if(result.status!=='ok')log({result:result.status});}
catch(error){log({status:'error',error:String(error.message).slice(0,160)});}
process.exit(0);
