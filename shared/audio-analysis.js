export const FFT_SIZE=4096,DB_FLOOR=-96,BAND_COUNT=32;
/** 3.28.4: the light bars analyse at most ten times a second instead of every packet (about 30 per second). */
export const lightAnalysisMs=100,LIGHT_BARS=12;
export const bandEdges=Object.freeze(Array.from({length:BAND_COUNT+1},(_,i)=>20*Math.pow(1000,i/BAND_COUNT)));
export const amplitudeDb=value=>value>0?Math.max(DB_FLOOR,Math.min(0,20*Math.log10(value))):DB_FLOOR;
/** Stereo power spectrum, not L+R folding: out-of-phase music must remain visible. */
export class PcmAnalyser{
 constructor(){
  this.window=Float64Array.from({length:FFT_SIZE},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(FFT_SIZE-1)));
  this.windowPower=this.window.reduce((sum,x)=>sum+x*x,0)/FFT_SIZE;
  this.re=new Float64Array(FFT_SIZE);this.im=new Float64Array(FFT_SIZE);
 }
 spectrum(samples,channel,rate){
  const re=this.re,im=this.im;im.fill(0);
  for(let i=0;i<FFT_SIZE;i++)re[i]=samples.readInt16LE(i*4+channel*2)/32768*this.window[i];
  for(let i=1,j=0;i<FFT_SIZE;i++){let bit=FFT_SIZE>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){const value=re[i];re[i]=re[j];re[j]=value;}}
  for(let length=2;length<=FFT_SIZE;length<<=1){const angle=-2*Math.PI/length,wr=Math.cos(angle),wi=Math.sin(angle);for(let start=0;start<FFT_SIZE;start+=length){let ur=1,ui=0;for(let j=0;j<length/2;j++){const a=start+j,b=a+length/2,tr=ur*re[b]-ui*im[b],ti=ur*im[b]+ui*re[b];re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;const next=ur*wr-ui*wi;ui=ur*wi+ui*wr;ur=next;}}}
  const powers=[];
  // Integrate the overlap of each logarithmic band with each FFT bin's width.
  // At 44.1/48 kHz a narrow bass band can contain no bin centre; a centre-only
  // assignment left a permanent gap. Fractional bin power preserves energy and
  // shows honest finite-resolution band estimates without inventing extra bins.
  const width=rate/FFT_SIZE;
  for(let band=0;band<BAND_COUNT;band++){
   const low=bandEdges[band],high=Math.min(rate/2,bandEdges[band+1]);
   if(low>=high){powers.push(null);continue;}
   const from=Math.max(1,Math.floor(low/width-.5)),to=Math.min(FFT_SIZE/2,Math.ceil(high/width+.5));
   let energy=0;
   for(let k=from;k<=to;k++){
    const overlap=Math.max(0,Math.min(high,(k+.5)*width)-Math.max(low,(k-.5)*width))/width;
    energy+=(re[k]*re[k]+im[k]*im[k])*(k===FFT_SIZE/2?1:2)*overlap;
   }
   powers.push(energy/(FFT_SIZE*FFT_SIZE*this.windowPower));
  }
  return powers;
 }
 analyse(samples,rate,{spectrum=true}={}){
  if(!Buffer.isBuffer(samples)||samples.length!==FFT_SIZE*4||!Number.isInteger(rate)||rate<8000||rate>1536000)throw Error('Unsupported stereo PCM frame');
  const channels=[];
  for(let channel=0;channel<2;channel++){let squares=0,peak=0,clipped=0;for(let i=0;i<FFT_SIZE;i++){const raw=samples.readInt16LE(i*4+channel*2),value=raw/32768;squares+=value*value;peak=Math.max(peak,Math.abs(value));if(raw===32767||raw===-32768)clipped++;}channels.push({rmsDb:amplitudeDb(Math.sqrt(squares/FFT_SIZE)),peakDb:amplitudeDb(peak),clippedSamples:clipped});}
  if(!spectrum)return {channels,bandsDb:Array(BAND_COUNT).fill(null),spectrumComputed:false,sampleRate:rate,windowFrames:FFT_SIZE,windowMs:1000*FFT_SIZE/rate,silent:channels.every(c=>c.peakDb===DB_FLOOR)};
  const left=this.spectrum(samples,0,rate),right=this.spectrum(samples,1,rate);
  return {channels,bandsDb:left.map((power,i)=>power===null||right[i]===null?null:amplitudeDb(Math.sqrt((power+right[i])/2))),sampleRate:rate,windowFrames:FFT_SIZE,windowMs:1000*FFT_SIZE/rate,silent:channels.every(c=>c.peakDb===DB_FLOOR)};
 }
}
