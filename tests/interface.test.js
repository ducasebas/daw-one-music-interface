import test from 'node:test';
import assert from 'node:assert/strict';
import {relativeTime,settingsAttention,settingsGroups,settingsGroup,settingsSections,settingsPageHints,legacySettingsPage} from '../shared/interface.js';
test('a check age is concise, relative and does not show a negative future age',()=>{
 const now=Date.UTC(2026,10,12,12);assert.equal(relativeTime(now-179999,now),'3 minutes ago');assert.equal(relativeTime(now+30000,now),'Just now');assert.equal(relativeTime(undefined,now),'Not checked yet');assert.equal(relativeTime(now-60000,now,'nl'),'1 minuut geleden');
});
test('all settings pages have one reachable group, a unique legacy route and an explanation',()=>{
 const routes=settingsSections.map(s=>s[3]),ids=settingsSections.map(s=>s[0]);
 assert.equal(new Set(routes).size,routes.length);assert.equal(new Set(ids).size,ids.length);
 const grouped=settingsGroups.flatMap(g=>g.sections);assert.equal(new Set(grouped).size,grouped.length);
 assert.deepEqual([...grouped].sort(),[...ids].sort());
 for(const id of ids)assert.ok(settingsPageHints[id]?.length>20,id);
 for(const [id,index] of [['audio',14],['display',15],['connections',13],['measurement',23]])assert.equal(settingsSections.find(s=>s[0]===id)[3],index);
 const alerts=settingsAttention({mode:'music-assistant',musicAssistant:{connected:false},preferences:{audioEnabled:true},setupStatus:{audioConfigured:false}});
 assert.equal(alerts.find(a=>a.id==='music').section,'music');assert.equal(alerts.find(a=>a.id==='audio').section,'visualizer');
});
test('new settings attention links cannot select an empty older desktop page',()=>{
 for(let index=0;index<=18;index++)assert.equal(legacySettingsPage(index),index);
 for(const section of settingsSections){const index=legacySettingsPage(section[3]);assert.ok(Number.isInteger(index)&&index>=0&&index<=18);}
 assert.equal(legacySettingsPage(33),13);assert.equal(legacySettingsPage(28),14);assert.equal(legacySettingsPage(30),15);
 assert.equal(legacySettingsPage(-1),0);assert.equal(legacySettingsPage(NaN),0);
});
test('attention routes to the correct grouped settings without inventing mandatory calibration or PIN expiry',()=>{
 assert.equal(settingsGroup('measurement').id,'audio');assert.equal(settingsGroup('presence').id,'display');
 for(const section of ['security','language','developer','sensors','date'])assert.equal(settingsGroup(section).id,'system');
 assert.equal(settingsGroup('updates').id,'updates');assert.equal(settingsGroup('video').id,'playback');
 assert.equal(settingsGroups.length,6);
 const items=settingsAttention({mode:'music-assistant',preferences:{setupCompleted:true},setupStatus:{roomProfile:false},musicAssistant:{connected:true},playback:{connected:true}},{available:{release:'new'}},{enabled:true,unlocked:false});
 assert.deepEqual(items.map(x=>x.section),['updates','security','measurement']);
 assert.ok(!items.some(x=>x.title.includes('PIN expired')));
 assert.deepEqual(settingsAttention(),[]);
});
