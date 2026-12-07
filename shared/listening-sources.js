/** One source owns transport. Local amplifier volume is independent of every source. */
export function listeningSource(snapshot={}){
 if(snapshot.spotify?.active)return 'spotify';
 if(snapshot.bluetooth?.active)return 'bluetooth';
 if(snapshot.mode==='music-assistant')return 'music-assistant';
 return snapshot.mode==='standalone'?'none':'simulation';
}
export function sourceNavigation(snapshot={}){
 const source=listeningSource(snapshot);
 if(source==='music-assistant'||source==='simulation')return ['playing','discover','library','search','queue','rooms'];
 return source==='spotify'?['playing','queue']:['playing'];
}
export function sourceCan(snapshot,action){
 const source=listeningSource(snapshot),p=snapshot.playback||{};
 if(['volume','mute'].includes(action))return snapshot.outputVolume?.supported===true;
 if(source==='spotify')return snapshot.spotify?.connected===true&&p.capabilities?.includes(action)===true;
 if(source==='bluetooth')return ['play','pause','next','previous'].includes(action)&&snapshot.bluetooth?.devices?.some(d=>d.connected&&d.controls)===true;
 return source==='simulation'||source==='music-assistant'&&snapshot.musicAssistant?.controlEnabled===true&&p.connected===true;
}
export function sourceSession(snapshot={}){
 return snapshot.spotify?.active?snapshot.spotify.sessionId:snapshot.bluetooth?.active?snapshot.bluetooth.sessionId:null;
}
