import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {selectRelease} from './releases.mjs';
import {repository} from './policy.mjs';
import {release} from '../../shared/release.js';

/** Check the public inventory through the same selector used by installed devices. */
export async function checkChannel({expectedCommit,key,download,channel='preview'}) {
 if(!/^[a-f0-9]{40}$/.test(expectedCommit))throw Error('Expected release commit required');
 const inventory=JSON.parse((await download('https://api.github.com/repos/'+repository+'/releases?per_page=30',1048576)).toString());
 const selected=await selectRelease(inventory,{channel,key,download});
 if(!selected||selected.failures.length||selected.manifest.commit!==expectedCommit||selected.manifest.release!==release.id)throw Error('Public channel does not select the expected verified release');
 return {commit:selected.manifest.commit,release:selected.manifest.release,sequence:selected.manifest.sequence};
}
/** Retry a check; the last failure is thrown. */
async function retry(run,attempts,waitMs,sleep){
 let failure;
 for(let attempt=0;attempt<attempts;attempt++){
  try{return await run();}catch(error){failure=error;if(attempt<attempts-1)await sleep(waitMs);}
 }
 throw failure;
}
/** 3.20: the authenticated release list is fresh, so it must select the release within a minute (hard check).
 * The anonymous list that devices read can lag for hours behind GitHub's cache; it gets two hours, and a lag
 * beyond that is reported as such instead of as a broken release. Without a token, the anonymous list must pass. */
export async function confirmChannel({check,authenticated=null,anonymous,sleep=ms=>new Promise(r=>setTimeout(r,ms)),authAttempts=6,authWaitMs=10000,publicAttempts=25,publicWaitMs=300000}){
 const verified=authenticated?await retry(()=>check(authenticated),authAttempts,authWaitMs,sleep):null;
 try{return {...await retry(()=>check(anonymous),verified?publicAttempts:authAttempts,verified?publicWaitMs:authWaitMs,sleep),public:'visible'};}
 catch(error){if(!verified)throw error;return {...verified,public:'lagging',reason:error.message};}
}
function downloader(token){
 return async function download(url,maxBytes){
 const auth=token&&url.startsWith('https://api.github.com/')?{Authorization:'Bearer '+token}:{};
 const response=await fetch(url,{headers:{'User-Agent':'TuneBox-channel-check',...auth},signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error('Public channel HTTP '+response.status);
 const chunks=[];let bytes=0;
 for await(const chunk of response.body){bytes+=chunk.length;if(bytes>maxBytes)throw Error('Public channel response too large');chunks.push(chunk);}
 return Buffer.concat(chunks);
 };
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const key=readFileSync(new URL('./public.pem',import.meta.url)),token=process.env.GH_TOKEN||'';
 const check=download=>checkChannel({expectedCommit:process.argv[2],key,download});
 const result=await confirmChannel({check,authenticated:token?downloader(token):null,anonymous:downloader('')});
 console.log(JSON.stringify({component:'tunebox-channel-check',...result}));
 if(result.public==='lagging')console.log('::warning title=Anonymous release list lags::The signed release is published and selected by the authenticated list; the anonymous list that devices read had not caught up after two hours. Devices will see it once GitHub refreshes that list.');
}
