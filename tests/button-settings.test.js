import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {physicalButtonAction,buttonSettings} from '../shared/button-settings.js';
import {preferenceDefaults,validatePreferences} from '../shared/preferences.js';
import {PreferencesStore} from '../server/preferences-store.js';

test('a physical short press always wakes standby before applying its configured audio action',()=>{
  for(const buttonAction of ['screen-rest','local-standby']){
    const preferences={...preferenceDefaults(),buttonAction};
    assert.equal(physicalButtonAction('short',preferences,false),'wake');
    assert.equal(physicalButtonAction('short',preferences,true),buttonAction);
    assert.equal(physicalButtonAction('long',preferences,false),'power-off');
  }
});
test('long press settings use bounded named actions and never accept reset, reboot or an arbitrary command',()=>{
  const preferences=preferenceDefaults();
  for(const longPress of ['power-off','screen-rest','local-standby','none']){
    preferences.prefs.button={longPress};
    assert.equal(physicalButtonAction('long',preferences,true),longPress);
    assert.equal(validatePreferences(preferences).prefs.button.longPress,longPress);
  }
  for(const bad of [null,[],{longPress:'reset'},{longPress:'reboot'},{longPress:'shutdown -f'},{gpio:3},{longPress:false}])assert.throws(()=>buttonSettings(bad));
  assert.throws(()=>physicalButtonAction('double',preferences,true));
});
test('the configured physical hold survives saving and restart without new top-level keys that break rollback',()=>{
  const directory=mkdtempSync(join(tmpdir(),'tb-button-settings-'));
  try{
    const store=new PreferencesStore(directory),before=store.get();
    store.save(before.revision,{buttonAction:'local-standby',prefs:{...before.prefs,button:{longPress:'none'}}});
    const saved=JSON.parse(readFileSync(join(directory,'preferences.json'),'utf8'));
    assert.equal(saved.prefs.button.longPress,'none');
    assert.deepEqual(Object.keys(saved).sort(),Object.keys(before).filter(k=>k!=='speakers').sort());
    const restarted=new PreferencesStore(directory);
    assert.equal(restarted.get().prefs.button.longPress,'none');
    assert.equal(restarted.get().buttonAction,'local-standby');
    restarted.reset();assert.equal(restarted.get().prefs.button.longPress,'power-off');
  }finally{rmSync(directory,{recursive:true,force:true});}
});
