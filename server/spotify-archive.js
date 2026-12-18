/** 3.30.2: save the owner's Spotify Soloist download for the root importer, which reads only
 * `spotify.tar.gz`. Phones often unpack the download to a plain `.tar` (or cannot pick `.tar.gz`
 * at all), so a plain tar is compressed here at the lowest level first. TuneBox can also fetch the
 * official ARM64 build straight from Spotify's own download server. The checksum always covers the
 * exact file the importer will verify. */
import {createHash,randomUUID} from 'node:crypto';
import {createReadStream,createWriteStream,mkdirSync,openSync,readSync,closeSync,renameSync,rmSync} from 'node:fs';
import {Readable,Transform,Writable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createGzip} from 'node:zlib';

export const spotifyArchiveLimit=64*1024*1024;
export const soloistDownload='https://soloist-builds.spotifycdn.com/soloist_release_arm64.tar.gz';

function limit(max,message){let bytes=0;return new Transform({transform(chunk,_,done){bytes+=chunk.length;if(bytes>max)return done(Error(message));done(null,chunk);}});}

/** 'gzip', 'tar' or null, from the file's first bytes. */
export function archiveKind(path){
 const fd=openSync(path,'r');
 try{const head=Buffer.alloc(262),read=readSync(fd,head,0,262,0);
  if(read>=2&&head[0]===0x1f&&head[1]===0x8b)return 'gzip';
  if(read>=262&&head.toString('latin1',257,262)==='ustar')return 'tar';
  return null;
 }finally{closeSync(fd);}
}

/** Stores `source` (a readable stream) as `<directory>/spotify.tar.gz`; returns its sha256 and size. */
export async function saveSpotifyArchive(source,directory){
 mkdirSync(directory,{recursive:true,mode:0o700});
 const raw=directory+'/'+randomUUID()+'.upload',packed=raw+'.gz',target=directory+'/spotify.tar.gz';
 try{
  await pipeline(source,limit(spotifyArchiveLimit*2,'Spotify archive exceeds 64 MiB.'),createWriteStream(raw,{flags:'wx',mode:0o600}));
  const kind=archiveKind(raw);
  if(!kind)throw Error('This is not Spotify\'s Soloist download.');
  let file=raw;
  if(kind==='tar'){await pipeline(createReadStream(raw),createGzip({level:1}),createWriteStream(packed,{flags:'wx',mode:0o600}));file=packed;}
  const digest=createHash('sha256');let bytes=0;
  await pipeline(createReadStream(file),limit(spotifyArchiveLimit,'Spotify archive exceeds 64 MiB.'),new Writable({write(chunk,_,done){bytes+=chunk.length;digest.update(chunk);done();}}));
  if(bytes<128)throw Error('Spotify archive is empty.');
  renameSync(file,target);
  return {sha256:digest.digest('hex'),bytes,converted:kind==='tar'};
 }finally{rmSync(raw,{force:true});rmSync(packed,{force:true});}
}

/** Downloads the official ARM64 build from Spotify over HTTPS and stores it like an upload. */
export async function fetchSpotifyArchive(directory,{fetch=globalThis.fetch,url=soloistDownload,timeout=180000}={}){
 const response=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(timeout)});
 if(!response.ok||!response.body)throw Error('Spotify\'s download is not available right now.');
 if(Number(response.headers.get('content-length'))>spotifyArchiveLimit)throw Error('Spotify archive exceeds 64 MiB.');
 return saveSpotifyArchive(Readable.fromWeb(response.body),directory);
}
