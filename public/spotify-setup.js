const capability=location.hash.slice(1);history.replaceState(null,'',location.pathname);
const $=s=>document.querySelector(s),status=$('#status'),button=$('#install');
const nl={title:'Spotify op TuneBox',s1:'1 · Je Spotify-sleutel',s1p:'Spotify geeft je een persoonlijke sleutel. Log in, maak de sleutel aan en kopieer hem. Je hebt Spotify Premium nodig.',s1a:'Open Spotify voor de sleutel',s1l:'Plak de sleutel hier',paste:'Plakken',next:'Volgende',back:'Terug',
 s2:'2 · Spotify-download',s2p:'De TuneBox kan de Linux ARM64-versie zelf bij Spotify ophalen. Of kies het bestand dat je hebt gedownload; .tar.gz en .tar werken allebei.',s2c:'Laat de TuneBox het downloaden',s2a:'Download het bestand bij Spotify',s2l:'Of kies het gedownloade bestand',chosenCdn:'De TuneBox haalt Spotify zelf op.',fetching:'De TuneBox downloadt Spotify…',
 s3:'3 · Installeren',s3p:'TuneBox installeert Spotify met de audio-ondersteuning die nodig is. Dit duurt een paar minuten; je kunt deze pagina open laten.',s3n:'Naam in Spotify: TuneBox',s3nl:'Naam',install:'Installeer Spotify op TuneBox',
 done:'Klaar',d1:'Open Spotify op deze telefoon.',d2:'Tik op het luidsprekericoon onder het nummer.',d3:'Kies TuneBox.',d4:'Het TuneBox-volume begint op nul; zet het hoger op de TuneBox.',foot:'Je sleutel blijft op de TuneBox. Deze link werkt 15 minuten.',
 needKey:'Plak eerst je sleutel.',needFile:'Kies het ARM64-bestand van Spotify (.tar.gz of .tar), of laat de TuneBox het downloaden.',saving:'Instellingen opslaan…',uploading:'Bestand uploaden…',starting:'Installatie starten…',installing:'Spotify wordt geïnstalleerd… Laat deze pagina gerust open.',interrupted:'De installatie is onderbroken. Probeer het opnieuw.',fresh:'Scan een nieuwe Spotify-code op de TuneBox.'};
const en={s2l:'Or choose the downloaded file',needKey:'Paste your key first.',needFile:'Choose Spotify\'s ARM64 file (.tar.gz or .tar), or let TuneBox download it.',chosenCdn:'TuneBox will fetch Spotify itself.',fetching:'TuneBox is downloading Spotify…',saving:'Saving your setup…',uploading:'Uploading the file…',starting:'Starting installation…',installing:'Installing Spotify… You can keep this page open.',interrupted:'Installation was interrupted. Try again.',fresh:'Scan a fresh Spotify code on TuneBox.'};
const dutch=/^nl\b/i.test(navigator.language||'');
const t=k=>(dutch?nl[k]:en[k])||k;
if(dutch){document.documentElement.lang='nl';document.querySelectorAll('[data-t]').forEach(e=>{if(nl[e.dataset.t])e.textContent=nl[e.dataset.t];});}
let working=false,poll,fromSpotify=false;
async function api(action,body,raw=false,wait){const r=await fetch('/api/sources/phone/'+action,{method:body===undefined?'GET':'POST',cache:'no-store',headers:{'X-TuneBox-Setup':capability,...(raw?{'Content-Type':'application/gzip'}:body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:raw?body:JSON.stringify(body),signal:AbortSignal.timeout(wait||(raw?180000:30000))});const value=await r.json();if(!r.ok)throw Error(value.error||'Setup could not continue.');return value;}
function show(message,busy=false){status.textContent=message;status.dataset.busy=String(busy);}
function step(n){document.querySelectorAll('section[data-step]').forEach(s=>s.hidden=s.dataset.step!==String(n));document.querySelectorAll('[data-dot]').forEach(d=>d.dataset.on=String(n==='done'||Number(d.dataset.dot)<=Number(n)));show('');}
const keyValue=()=>$('#key').value.trim(),file=()=>$('#archive').files[0],fileOk=f=>f&&f.size>=128&&f.size<=134217728,ready=()=>fromSpotify||fileOk(file());
$('#next1').addEventListener('click',()=>keyValue().length>=16?step(2):show(t('needKey')));
$('#next2').addEventListener('click',()=>ready()?step(3):show(t('needFile')));
$('#cdn').addEventListener('click',()=>{fromSpotify=true;$('#archive').value='';$('#filename').textContent=t('s2l');step(3);show(t('chosenCdn'));});
document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>{if(!working)step(b.dataset.back);}));
$('#archive').addEventListener('change',()=>{const f=file();if(f){fromSpotify=false;$('#filename').textContent=f.name;}show(f&&!fileOk(f)?t('needFile'):'');});
if(navigator.clipboard?.readText){const paste=$('#paste');paste.hidden=false;paste.addEventListener('click',async()=>{try{$('#key').value=(await navigator.clipboard.readText()).trim();}catch{$('#key').focus();}});}
async function follow(){try{const info=await api('status');if(info.software?.busy){step(3);button.disabled=true;show(t('installing'),true);poll=setTimeout(follow,3000);}else if(info.software?.phase==='failed'||info.software?.phase==='interrupted')throw Error(info.software.error||t('interrupted'));else if(info.installed&&info.configured){working=false;step('done');}else{working=false;button.disabled=false;}}catch(e){show(e.message);working=false;button.disabled=false;}}
button.addEventListener('click',async()=>{if(working)return;const f=file();if(keyValue().length<16){step(1);show(t('needKey'));return;}if(!ready()){step(2);show(t('needFile'));return;}
 working=true;button.disabled=true;clearTimeout(poll);
 try{show(t('saving'),true);await api('configure',{name:$('#name').value.trim()||'TuneBox',apiKey:keyValue(),confirmed:true});$('#key').value='';const upload=fromSpotify?(show(t('fetching'),true),await api('fetch',{},false,240000)):(show(t('uploading'),true),await api('upload',f,true));show(t('starting'),true);await api('install',{sha256:upload.sha256,confirmed:true});follow();}
 catch(e){show(e.message);working=false;button.disabled=false;}});
step(1);
if(!/^[a-f0-9]{64}$/.test(capability)){document.querySelectorAll('button').forEach(b=>b.disabled=true);show(t('fresh'));}else follow();
addEventListener('pagehide',()=>clearTimeout(poll));
