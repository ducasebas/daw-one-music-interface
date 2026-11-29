import test from 'node:test';
import assert from 'node:assert/strict';
test('3.17.6: Now Playing is clean by default; the widget look is an explicit choice',async()=>{
 const {settings}=await import('../shared/settings.js');
 assert.equal(settings({}).nowPlayingLook,'clean');assert.equal(settings({nowPlayingLook:'widgets'}).nowPlayingLook,'widgets');assert.equal(settings({nowPlayingLook:'x'}).nowPlayingLook,'clean');
});
