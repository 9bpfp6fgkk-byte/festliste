// Spracherkennung zum Diktieren, läuft als Worker ganz auf dem Gerät (Kroko ASR Deutsch, Zipformer-Transducer, onnxruntime-web).
// Eingang: {rate} beginnt ein Diktat, Float32Array = Ton, null = Ende. Ausgang: {bereit}, {text} (laufend), {ende:text} oder {fehler}.
{const M=WebAssembly.Memory;WebAssembly.Memory=function(o){for(let m=o.maximum;;m>>=1)try{return self.speicherWasm=new M(m?{...o,maximum:m}:o)}catch(e){if(!m||m<=8192)throw e}};WebAssembly.Memory.prototype=M.prototype}
importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
const opt={executionProviders:['wasm'],enableCpuMemArena:false,enableMemPattern:false},T=141,VOR=128,BINS=80,FFT=512;
let enc,dec,join,Z,zu;
/* Merkmale wie Kaldi fbank: 25 ms Fenster, 10 ms Schritt, 80 Mel-Bänder von 20 bis 7600 Hz */
const FEN=Float32Array.from({length:400},(_,i)=>Math.pow(.5-.5*Math.cos(2*Math.PI*i/399),.85)),COS=new Float32Array(FFT/2),SIN=new Float32Array(FFT/2);
for(let i=0;i<FFT/2;i++){COS[i]=Math.cos(2*Math.PI*i/FFT);SIN[i]=-Math.sin(2*Math.PI*i/FFT)}
const mel=f=>1127*Math.log(1+f/700),BAND=(()=>{const a=mel(20),d=(mel(7600)-a)/(BINS+1);return Array.from({length:BINS},(_,b)=>{const l=a+b*d,m=l+d,r=m+d,w=[];let s=-1;for(let k=0;k<FFT/2;k++){const x=mel(k*16000/FFT);if(x>l&&x<r){if(s<0)s=k;w.push(x<=m?(x-l)/d:(r-x)/d)}}return{s,w}})})();
const re=new Float32Array(FFT),im=new Float32Array(FFT);
function fft(){for(let i=1,j=0;i<FFT;i++){let b=FFT>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let l=2;l<=FFT;l<<=1){const h=l>>1,s=FFT/l;for(let i=0;i<FFT;i+=l)for(let k=0;k<h;k++){const c=COS[k*s],d=SIN[k*s],p=i+k,q=p+h,x=re[q]*c-im[q]*d,y=re[q]*d+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}}
function merkmal(hol,out,o){let m=0;for(let i=0;i<400;i++)m+=re[i]=hol(i);m/=400;for(let i=0;i<400;i++)re[i]-=m;for(let i=399;i>0;i--)re[i]-=.97*re[i-1];re[0]-=.97*re[0];for(let i=0;i<400;i++)re[i]*=FEN[i];re.fill(0,400);im.fill(0);fft();
  for(let b=0;b<BINS;b++){const{s,w}=BAND[b];let e=0;for(let k=0;k<w.length;k++){const q=s+k;e+=w[k]*(re[q]*re[q]+im[q]*im[q])}out[o+b]=Math.log(Math.max(e,1.1920929e-7))}}
/* Ton auf 16 kHz bringen */
function wandler(rate){const v=rate/16000;if(v===1)return x=>x;const g=Math.min(1,1/v)*.92,H=Math.ceil(16/g);let rest=new Float32Array(H),pos=H;
  return x=>{const b=new Float32Array(rest.length+x.length);b.set(rest);b.set(x,rest.length);const o=[];for(;pos+H+1<b.length;pos+=v){const c=Math.floor(pos),f=pos-c;let s=0;for(let k=-H+1;k<=H;k++){const t=k-f,a=Math.PI*t*g;s+=b[c+k]*(Math.abs(t)<1e-9?g:Math.sin(a)/(Math.PI*t))*(.5+.5*Math.cos(Math.PI*t/(H+1)))}o.push(s)}
    const weg=Math.max(0,Math.floor(pos)-H);rest=b.slice(weg);pos-=weg;return Float32Array.from(o)}}
async function laden(){if(enc)return;const hol=async f=>{const r=await fetch(f);if(!r.ok)throw new Error(f);return new Uint8Array(await r.arrayBuffer())};
  Z=new TextDecoder().decode(await hol('hoeren-zeichen.txt')).trim().split('\n').map(l=>l.slice(0,l.lastIndexOf(' ')));
  dec=await ort.InferenceSession.create(await hol('hoeren-dec.onnx'),opt);join=await ort.InferenceSession.create(await hol('hoeren-join.onnx'),opt);enc=await ort.InferenceSession.create(await hol('hoeren-enc.onnx'),opt)}
async function decode(){const y=new ort.Tensor('int64',BigInt64Array.from(zu.hyp.slice(-2).map(BigInt)),[1,2]);zu.dout=(await dec.run({y})).decoder_out}
function anfang(){const s={};for(const m of enc.inputMetadata){if(m.name==='x')continue;const d=m.shape.map(v=>typeof v==='number'?v:1),n=d.reduce((a,b)=>a*b,1);s[m.name]=new ort.Tensor(m.type,m.type==='int64'?new BigInt64Array(n):new Float32Array(n),d)}return s}
async function beginn(rate){await laden();zu={st:anfang(),ton:new Float32Array(0),ab:0,F:[],f0:0,nf:0,hyp:[-1,0],w:wandler(rate)};await decode()}
const text=()=>zu.hyp.slice(2).map(i=>Z[i]).join('').replace(/▁/g,' ').trim();
async function ton(x){
  x=zu.w(x);const t=new Float32Array(zu.ton.length+x.length);t.set(zu.ton);t.set(x,zu.ton.length);zu.ton=t;const ende=zu.ab+t.length;
  for(;zu.nf*160+280<=ende;zu.nf++){const s=zu.nf*160-120-zu.ab,o=new Float32Array(BINS);merkmal(i=>{const q=s+i;return t[q<0&&!zu.ab?-q-1:q]||0},o,0);zu.F.push(o)}
  const weg=Math.min(t.length,Math.max(0,zu.nf*160-120-zu.ab));if(weg&&zu.nf*160>400){zu.ton=t.slice(weg);zu.ab+=weg}
  while(zu.F.length>=T){const a=new Float32Array(T*BINS);for(let i=0;i<T;i++)a.set(zu.F[i],i*BINS);zu.F.splice(0,VOR);
    const r=await enc.run({x:new ort.Tensor('float32',a,[1,T,BINS]),...zu.st}),eo=r.encoder_out,[,n,d]=eo.dims;for(const k in zu.st)zu.st[k]=r['new_'+k];
    let neu=false;for(let i=0;i<n;i++){const l=(await join.run({encoder_out:new ort.Tensor('float32',eo.data.slice(i*d,(i+1)*d),[1,d]),decoder_out:zu.dout})).logit.data;let b=0;for(let k=1;k<l.length;k++)if(l[k]>l[b])b=k;if(b&&b!==2){zu.hyp.push(b);await decode();neu=true}}
    if(neu)postMessage({text:text()})}
}
let kette=Promise.resolve();
onmessage=e=>{const d=e.data;kette=kette.then(async()=>{
  if(d&&d.rate){await beginn(d.rate);postMessage({bereit:1,mb:Math.round((self.speicherWasm?.buffer.byteLength||0)/1048576)})}
  else if(!d){zu.w=x=>x;await ton(new Float32Array(16000*1.5));postMessage({ende:text()})}
  else await ton(d)}).catch(x=>{postMessage({fehler:String(x?.message||x)})})};
