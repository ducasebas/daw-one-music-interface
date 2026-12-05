import React,{lazy,Suspense} from 'react';
import './wizards.css';
import {setupJourneys,setupConnectionStatus} from '../shared/setup-journeys.js';
import {tr} from '../shared/i18n.js';
import {Icon} from './Icon.jsx';
import {WizardShell} from './WizardShell.jsx';
import {NetworkWizard} from './NetworkWizard.jsx';
import {BluetoothReceiver} from './BluetoothReceiver.jsx';
import {RemoteWizard} from './RemoteSetup.jsx';
const MusicWizard=lazy(()=>import('./MusicAssistantWizard.jsx').then(m=>({default:m.MusicAssistantWizard})));
const SpotifyWizard=lazy(()=>import('./SourceSetup.jsx').then(m=>({default:m.SpotifyWizard})));
const SoundWizard=lazy(()=>import('./SoundWizard.jsx').then(m=>({default:m.SoundWizard})));
const RoomCorrectionWizard=lazy(()=>import('./RoomCorrectionWizard.jsx').then(m=>({default:m.RoomCorrectionWizard})));
const SyncWizard=lazy(()=>import('./SyncWizard.jsx').then(m=>({default:m.SyncWizard})));
export function SetupCards({snapshot,network,ids,onOpen}){
 const state=setupConnectionStatus(snapshot,network),ready={network:state.network,bluetooth:state.bluetoothConnected,spotify:state.spotify,music:state.music,'music-local':state.music&&/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::|\/)/.test(snapshot.musicAssistant?.serverUrl||''),sound:state.automaticSound,sync:state.sync,remote:state.remote};
 return <div className="setup-cards" aria-label={tr('Independent setup options')}>{setupJourneys.filter(j=>!ids||ids.includes(j.id)).map(j=><button key={j.id} onClick={()=>onOpen(j.id)}><Icon name={j.icon} size={38}/><strong>{tr(j.title)}</strong><span>{tr(ready[j.id]?'Connected / configured':'Optional · set up now or later')}</span></button>)}</div>;
}
export function SetupJourney({id,snapshot,offline=false,onClose,onComplete,advanced=false}){
 const props={snapshot,offline,advanced,onClose,onComplete:onComplete||onClose};
 if(id==='network')return <WizardShell title="Wi-Fi & network" steps={['Connection','Ready']} onClose={onClose} onNext={onComplete||onClose} nextLabel="Return to setup"><NetworkWizard offline={offline} onContinue={onComplete||onClose}/></WizardShell>;
 if(id==='remote')return <RemoteWizard {...props}/>;
 if(id==='bluetooth'){const connected=snapshot.bluetooth?.devices?.some(d=>d.connected);return <WizardShell title="Bluetooth" steps={['Switch on','Pair','Listen']} step={connected?2:snapshot.bluetooth?.active?1:0} done={connected} onClose={onClose} onNext={onComplete||onClose} nextLabel={connected?'Done':'Return to setup'}><BluetoothReceiver {...props}/></WizardShell>;}
 return <Suspense fallback={<WizardShell title="Setup" busy steps={['Opening setup…']} onClose={onClose}><p>{tr('Opening setup…')}</p></WizardShell>}>{id==='spotify'?<SpotifyWizard {...props}/>:id==='music'?<MusicWizard {...props}/>:['music-local','music-local-connect'].includes(id)?<MusicWizard {...props} suggestedUrl="http://127.0.0.1:8095" localSetup={id==='music-local'}/>:id==='sound'?<SoundWizard {...props}/>:id==='sync'?<SyncWizard {...props}/>:id==='room'?<RoomCorrectionWizard {...props}/>:null}</Suspense>;
}
