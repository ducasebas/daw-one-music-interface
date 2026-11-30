import test from 'node:test';
import assert from 'node:assert/strict';
import {spotifyTrackUrl,trackShareLink,validPlaylistUrl,shareSettings} from '../shared/share.js';
import {settings} from '../shared/settings.js';
import {normalizeMusic} from '../server/ma-service.js';

const id='4uLU6hMCjMI75M1A2tKUQC';
test('3.19 share: Spotify track links come from the URI or provider mappings only',()=>{
 assert.equal(spotifyTrackUrl({media_item:{uri:'spotify://track/'+id}}),'https://open.spotify.com/track/'+id);
 assert.equal(spotifyTrackUrl({media_item:{uri:'library://track/9',provider_mappings:[{provider_domain:'tidal',item_id:'1'},{provider_domain:'spotify',item_id:id}]}}),'https://open.spotify.com/track/'+id);
 assert.equal(spotifyTrackUrl({media_item:{uri:'tidal://track/1',provider_mappings:[{provider_domain:'spotify',item_id:'bad id'}]}}),null);
 const track=normalizeMusic({player:{player_id:'pi',current_media:{uri:'spotify:track:'+id,title:'Song'}},queue:null}).queue[0];
 assert.equal(track.spotifyUrl,'https://open.spotify.com/track/'+id);
});
test('3.19 share: other songs become a Spotify search; playlists and messages are validated',()=>{
 assert.deepEqual(trackShareLink({spotifyUrl:'https://open.spotify.com/track/'+id}),{url:'https://open.spotify.com/track/'+id,kind:'track'});
 assert.deepEqual(trackShareLink({title:'Hey Jude',artist:'The Beatles'}),{url:'https://open.spotify.com/search/The%20Beatles%20Hey%20Jude',kind:'search'});
 assert.equal(trackShareLink({title:'',artist:''}),null);
 assert.equal(trackShareLink({spotifyUrl:'https://evil.example/track/'+id,title:'A'}).kind,'search');
 assert.equal(validPlaylistUrl('https://open.spotify.com/intl-nl/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc'),'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M');
 assert.equal(validPlaylistUrl('https://open.spotify.com/album/37i9dQZF1DXcBWIGoYBM5M'),'');
 assert.equal(validPlaylistUrl('javascript:alert(1)'),'');
 assert.deepEqual(shareSettings({message:'Welkom!\nTot ziens'.padEnd(200,'x'),playlistUrl:'nope'}),{message:('Welkom! Tot ziens'.padEnd(200,'x')).slice(0,160),playlistUrl:''});
 assert.deepEqual(settings({}).share,{message:'',playlistUrl:''});
});
