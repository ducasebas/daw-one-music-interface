import {openSync,writeFileSync,readFileSync,closeSync,fsyncSync,fchmodSync,renameSync,rmSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

/** The public identity must be readable despite the updater's private umask. */
export function writeDeployment(destination,commit){
  if(typeof commit!=='string'||!/^[a-f0-9]{40}$/.test(commit))throw Error('Invalid deployment commit');
  const target=join(destination,'deployment-ota.json');
  try{if(!lstatSync(target).isFile())throw Error('Invalid deployment marker');}catch(error){if(error.code!=='ENOENT')throw error;}
  const temporary=join(destination,'.deployment-'+randomUUID()+'.tmp');let fd;
  try{
    fd=openSync(temporary,'wx',0o644);fchmodSync(fd,0o644);
    writeFileSync(fd,JSON.stringify({commit})+'\n');fsyncSync(fd);closeSync(fd);fd=undefined;
    renameSync(temporary,target);
    const parent=openSync(destination,'r');try{fsyncSync(parent);}finally{closeSync(parent);}
    if(JSON.parse(readFileSync(target,'utf8')).commit!==commit)throw Error('Deployment marker verification failed');
  }finally{if(fd!==undefined)closeSync(fd);rmSync(temporary,{force:true});}
}

/** Use the same ESM loader and unprivileged user as the real backend, without
 * starting listeners, connecting to Music Assistant or operating any hardware. */
export function checkRuntime(destination,run,commit){
  if(typeof commit!=='string'||!/^[a-f0-9]{40}$/.test(commit))throw Error('Invalid runtime check commit');
  const code=`import {readFileSync} from 'node:fs';
const pkg=JSON.parse(readFileSync('./package.json','utf8'));
for(const name of Object.keys(pkg.dependencies||{}))await import(name);
if(JSON.parse(readFileSync('./deployment-ota.json','utf8')).commit!==process.argv[2])throw Error('Deployment identity is unreadable or does not match');
console.log('Runtime packages and deployment identity verified as application user');`;
  run('runuser',['-u','dawone','--','env','-i','PATH=/usr/bin:/bin','NODE_ENV=production',
    '/bin/bash','--noprofile','--norc','-c','cd -- "$1" && exec "$4" --input-type=module -e "$2" "$1" "$3"',
    'tunebox-runtime-check',destination,code,commit,process.execPath]);
}

/** Build dependencies without privilege, then expose runtime code read-only to
 * the application user. The updater's private umask must not hide node_modules.
 * GNU chmod -R does not follow symlinks encountered inside the candidate tree.
 */
export function prepareRuntime(destination, run) {
  run('chown', ['-R', 'dawupdatebuild:dawupdatebuild', destination]);
  run('runuser', [
    '-u', 'dawupdatebuild', '--', 'env', '-i', 'PATH=/usr/bin:/bin',
    'HOME=/var/lib/daw-one-update-build', 'npm', 'ci', '--prefix', destination,
    '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund',
  ]);
  run('chown', ['-R', 'root:root', destination]);
  run('chmod', ['-R', 'a+rX,go-w', destination]);
}
