import React,{Suspense,lazy} from 'react';
import {tr} from '../shared/i18n.js';

function LoadingPanel(){
 return <section className="deferred-panel" role="status" aria-label={tr('Loading…')}><span className="ui-spinner"/>{tr('Loading…')}</section>;
}
class PanelBoundary extends React.Component{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<section className="deferred-panel" role="alert"><p>{tr('This screen could not load.')}</p><button onClick={()=>location.reload()}>{tr('Try again')}</button></section>:this.props.children;}
}
// 3.30.5: once a panel's code has been preloaded (idle-preload.js), it renders directly: no Suspense round with a
// "Loading…" frame and a second render when Settings opens.
function deferred(load,name){
 let ready=null,pending=null;
 const fetch=()=>pending||=load().then(module=>{ready=module[name];return {default:ready};});
 const Component=lazy(fetch);
 // The choice is made once per mount, so a panel that opened before its code arrived never remounts (and keeps edits).
 const Panel=props=>{const [direct]=React.useState(()=>ready);return <PanelBoundary>{direct?React.createElement(direct,props):<Suspense fallback={<LoadingPanel/>}><Component {...props}/></Suspense>}</PanelBoundary>;};
 Panel.preload=()=>fetch().then(()=>{});
 return Panel;
}
export const SettingsPages=deferred(()=>import('./SettingsPages.jsx'),'SettingsPages');
export const TestWorkbench=deferred(()=>import('./TestWorkbench.jsx'),'TestWorkbench');
export const FirstStartWizard=deferred(()=>import('./FirstStartWizard.jsx'),'FirstStartWizard');
