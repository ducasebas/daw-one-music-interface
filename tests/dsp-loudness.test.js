import test from 'node:test';
import assert from 'node:assert/strict';
import {voicingLevelDrop} from '../shared/dsp-loudness.js';
// 3.28.9: the owner heard the volume sag when automatic sound switched on. The voicing only cuts (up to 3 dB), which
// also lowers the overall level; the wizard now says by about how much. Estimates, never used to raise a level.
test('the cuts-only voicing estimate explains the quieter sound and grows with strength',()=>{
 assert.equal(voicingLevelDrop('neutral',1),0);
 assert.equal(voicingLevelDrop('warm',.7),1.3);assert.equal(voicingLevelDrop('bass',.7),1.8);
 assert.ok(voicingLevelDrop('vocal',.7)<.5);
 for(const p of ['warm','bass','vocal'])assert.ok(voicingLevelDrop(p,1)>=voicingLevelDrop(p,.4));
 assert.equal(voicingLevelDrop('boost',1),null);assert.equal(voicingLevelDrop('warm',2),null);
});
