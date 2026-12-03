import {createConnection} from 'node:net';
import {fileURLToPath} from 'node:url';

/** Local IPC only: restore a bounded amplifier level before any local player starts. */
export function startupOutputRequest(socketPath='/run/daw-one-manager/control.sock'){
 return new Promise((resolve,reject)=>{
  const socket=createConnection(socketPath);let raw='',done=false;
  const finish=(error,value)=>{if(done)return;done=true;socket.destroy();error?reject(error):resolve(value);};
  socket.setTimeout(1800,()=>finish(Error('Local volume startup timed out')));
  socket.on('connect',()=>socket.write('{"command":"output-start"}\n'));
  socket.on('data',data=>{raw+=data;if(raw.length>4096)return finish(Error('Invalid local volume response'));if(!raw.includes('\n'))return;
   try{const response=JSON.parse(raw.split('\n')[0]);if(response.ok!==true)throw Error('Local volume startup was not confirmed');finish(null,response.result);}catch(e){finish(e);}
  });
  socket.on('error',()=>finish(Error('Local volume service is not ready')));
  socket.on('end',()=>{if(!done)finish(Error('Incomplete local volume response'));});
 });
}
export async function initializeOutput({request=startupOutputRequest,sleep=ms=>new Promise(r=>setTimeout(r,ms)),attempts=8}={}){
 for(let i=0;i<attempts;i++){
  try{
   const state=await request();
   if(state?.supported===true&&Number.isInteger(state.raw)&&state.raw>=0&&state.raw<=103&&Number.isInteger(state.value)&&Number.isInteger(state.limit)&&state.limit>=0&&state.limit<=100&&state.value>=0&&state.value<=state.limit)return state;
  }catch{}
  if(i+1<attempts)await sleep(250);
 }
 throw Error('The local amplifier startup level could not be checked. The local player stays stopped.');
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 initializeOutput().then(()=>console.log('Local amplifier startup level checked.')).catch(e=>{console.error(e.message);process.exitCode=1;});
}
