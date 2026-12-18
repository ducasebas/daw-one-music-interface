import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {createHash,randomBytes} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {saveSpotifyArchive,fetchSpotifyArchive,soloistDownload} from '../server/spotify-archive.js';

/** A minimal POSIX tar with one regular file. */
function tar(name,body){
 const head=Buffer.alloc(512);head.write(name,0);head.write('0000644\0',100);head.write('0000000\0',108);head.write('0000000\0',116);
 head.write(body.length.toString(8).padStart(11,'0')+'\0',124);head.write('00000000000\0',136);head.write('        ',148);head.write('0',156);head.write('ustar\x0000',257);
 let sum=0;for(const b of head)sum+=b;head.write(sum.toString(8).padStart(6,'0')+'\0 ',148);
 return Buffer.concat([head,body,Buffer.alloc((512-body.length%512)%512),Buffer.alloc(1024)]);
}
const binary=Buffer.concat([Buffer.from([0x7f,0x45,0x4c,0x46,2,1]),randomBytes(4000)]);
const sha=b=>createHash('sha256').update(b).digest('hex');

test('3.30.2: a .tar.gz download is stored unchanged with its checksum',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tb-spotify-'));try{
  const gz=gzipSync(tar('soloist',binary)),saved=await saveSpotifyArchive(Readable.from([gz]),dir);
  assert.deepEqual(readFileSync(join(dir,'spotify.tar.gz')),gz);assert.equal(saved.sha256,sha(gz));assert.equal(saved.converted,false);
  assert.deepEqual(readdirSync(dir),['spotify.tar.gz']);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('3.30.2: a plain .tar from a phone is compressed for the importer and the checksum covers the stored file',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tb-spotify-'));try{
  const plain=tar('soloist_release/soloist',binary),saved=await saveSpotifyArchive(Readable.from([plain]),dir),stored=readFileSync(join(dir,'spotify.tar.gz'));
  assert.equal(saved.converted,true);assert.deepEqual(gunzipSync(stored),plain);assert.equal(saved.sha256,sha(stored));assert.deepEqual(readdirSync(dir),['spotify.tar.gz']);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('3.30.2: other files are refused and leave nothing behind',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tb-spotify-'));try{
  await assert.rejects(saveSpotifyArchive(Readable.from([Buffer.alloc(4096,1)]),dir),/not Spotify's Soloist download/);assert.deepEqual(readdirSync(dir),[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('3.30.2: TuneBox fetches only Spotify\'s official ARM64 build and reports an unavailable download',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tb-spotify-'));try{
  const gz=gzipSync(tar('soloist',binary)),urls=[];
  const saved=await fetchSpotifyArchive(dir,{fetch:async url=>{urls.push(url);return new Response(gz,{status:200});}});
  assert.deepEqual(urls,['https://soloist-builds.spotifycdn.com/soloist_release_arm64.tar.gz']);assert.equal(soloistDownload,urls[0]);assert.equal(saved.sha256,sha(gz));
  await assert.rejects(fetchSpotifyArchive(dir,{fetch:async()=>new Response('no',{status:404})}),/not available/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
