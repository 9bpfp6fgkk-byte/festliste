// Texterkennung für Kassenzettel, läuft als Worker ganz auf dem Gerät (PaddleOCR PP-OCRv5 mobile, onnxruntime-web).
// Eingang: {w,h,buf} (RGBA). Ausgang: {p:0..1} als Fortschritt, dann {zeilen:[[{x,t}]]} oder {fehler}.
// Manche iPhones lehnen den großen Speicherwunsch der Bibliothek ab: dann mit kleinerer Obergrenze
{const M=WebAssembly.Memory;WebAssembly.Memory=function(o){for(let m=o.maximum;;m>>=1)try{return self.speicherWasm=new M(m?{...o,maximum:m}:o)}catch(e){if(!m||m<=8192)throw e}};WebAssembly.Memory.prototype=M.prototype}
importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
const opt={executionProviders:['wasm'],enableCpuMemArena:false,enableMemPattern:false};
let rec=null,Z=null;
const laden=async f=>{const r=await fetch(f);if(!r.ok)throw new Error(f);return r};
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length?a[a.length>>1]:0};
function drehen(b){const {w,h,d}=b,o=new Uint32Array(w*h),s=new Uint32Array(d.buffer);for(let y=0;y<h;y++)for(let x=0;x<w;x++)o[x*h+h-1-y]=s[y*w+x];return{w:h,h:w,d:new Uint8ClampedArray(o.buffer)}}
async function finden(b){ // Textzeilen suchen
  const {w,h,d}=b,k=Math.min(1920/Math.max(w,h),Math.sqrt(1.7e6/(w*h)),1.5),W=Math.max(32,Math.round(w*k/32)*32),H=Math.max(32,Math.round(h*k/32)*32),N=W*H,x=new Float32Array(3*N),sx=w/W,sy=h/H,M=[.406,.456,.485],S=[.225,.224,.229];
  for(let j=0;j<H;j++){const y0=Math.floor(j*sy),y1=Math.max(y0+1,Math.min(h,Math.floor((j+1)*sy)));for(let i=0;i<W;i++){const a0=Math.floor(i*sx),a1=Math.max(a0+1,Math.min(w,Math.floor((i+1)*sx)));let r=0,g=0,u=0,n=0;for(let y=y0;y<y1;y++)for(let a=a0;a<a1;a++){const p=(y*w+a)*4;r+=d[p];g+=d[p+1];u+=d[p+2];n++}
    const q=j*W+i;x[q]=(u/n/255-M[0])/S[0];x[N+q]=(g/n/255-M[1])/S[1];x[2*N+q]=(r/n/255-M[2])/S[2]}}
  const det=await ort.InferenceSession.create('lesen-det.onnx',opt),out=await det.run({[det.inputNames[0]]:new ort.Tensor('float32',x,[1,3,H,W])}),P=out[det.outputNames[0]].data;
  const seen=new Uint8Array(N),st=new Int32Array(N),K=[];
  for(let s=0;s<N;s++)if(P[s]>.3&&!seen[s]){let n=0,t=1;st[0]=s;seen[s]=1;while(n<t){const q=st[n++],i=q%W;for(const v of[i?q-1:-1,i<W-1?q+1:-1,q-W,q+W])if(v>=0&&v<N&&!seen[v]&&P[v]>.3){seen[v]=1;st[t++]=v}}
    if(t<12)continue;let mx=0,my=0,xx=0,yy=0,xy=0;for(let i=0;i<t;i++){mx+=st[i]%W;my+=st[i]/W|0}mx/=t;my/=t;for(let i=0;i<t;i++){const a=st[i]%W-mx,c=(st[i]/W|0)-my;xx+=a*a;yy+=c*c;xy+=a*c}
    K.push({px:st.slice(0,t),mx,my,an:.5*Math.atan2(2*xy,xx-yy),lang:Math.sqrt((xx+yy+Math.hypot(xx-yy,2*xy))/Math.max(1e-6,xx+yy-Math.hypot(xx-yy,2*xy)))})}
  await det.release();
  const L=K.filter(c=>c.lang>3),hoch=L.filter(c=>Math.abs(c.an)>Math.PI/4).length>L.length/2,an0=med(L.filter(c=>Math.abs(c.an)<.6).map(c=>c.an));
  const B=K.map(c=>{const an=c.lang>3&&Math.abs(c.an-an0)<.2?c.an:an0,co=Math.cos(an),si=Math.sin(an);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of c.px){const X=q%W-c.mx,Y=(q/W|0)-c.my,a=X*co+Y*si,b=Y*co-X*si;if(a<a0)a0=a;if(a>a1)a1=a;if(b<b0)b0=b;if(b>b1)b1=b}
    let l=a1-a0+1,g=b1-b0+1;const m=(a0+a1)/2,n=(b0+b1)/2,e=l*g*1.6/(2*(l+g));l+=2*e;g+=2*e;return{x:(c.mx+m*co-n*si+.5)*sx,y:(c.my+m*si+n*co+.5)*sy,an,l:l*sx,h:g*sy}}).filter(c=>c.h>6&&c.l>6);
  return{B,hoch};
}
async function wort(b,c,um){ // eine Zeile lesen
  const {w,h,d}=b,T=Math.min(3200,Math.max(16,Math.round(48*c.l/c.h))),x=new Float32Array(3*48*T).fill(1),co=Math.cos(c.an),si=Math.sin(c.an),N=48*T,f=um?-1:1;
  for(let j=0;j<48;j++)for(let i=0;i<T;i++){const a=((i+.5)/T-.5)*c.l*f,v=((j+.5)/48-.5)*c.h*f,X=c.x+a*co-v*si-.5,Y=c.y+a*si+v*co-.5,x0=Math.floor(X),y0=Math.floor(Y);if(x0<0||y0<0||x0>=w-1||y0>=h-1)continue;const u=X-x0,t=Y-y0,p=(y0*w+x0)*4,q=p+w*4;
    for(let k=0;k<3;k++){const e=2-k;x[k*N+j*T+i]=((d[p+e]*(1-u)+d[p+4+e]*u)*(1-t)+(d[q+e]*(1-u)+d[q+4+e]*u)*t)/127.5-1}}
  const o=(await rec.run({[rec.inputNames[0]]:new ort.Tensor('float32',x,[1,3,48,T])}))[rec.outputNames[0]],[,n,m]=o.dims,y=o.data;let s='',v=0,z=0,sum=0;
  for(let i=0;i<n;i++){let b=0,g=-1;for(let k=0;k<m;k++)if(y[i*m+k]>g){g=y[i*m+k];b=k}if(b&&b!==v){s+=Z[b]??'';sum+=g;z++}v=b}
  return{t:s.trim(),c:z?sum/z:0};
}
function zeilen(L){ // Wortstücke zu Zeilen verbinden, auch bei schiefem oder gewelltem Papier
  const R=[];for(const c of L.sort((a,b)=>a.x-a.l/2-b.x+b.l/2)){const li=c.x-c.l/2;let best=null,bd=1;for(const r of R){const q=r[r.length-1],y=q.y+(Math.tan(q.an)*q.l+Math.tan(c.an)*c.l)/(q.l+c.l)*(li-q.x),yc=c.y-Math.tan(c.an)*c.l/2,D=Math.abs(y-yc)/(Math.min(q.h,c.h)*.5);if(li>q.x&&D<bd){bd=D;best=r}}best?best.push(c):R.push([c])}
  return R.sort((a,b)=>(a[0].y-Math.tan(a[0].an)*a[0].x)-(b[0].y-Math.tan(b[0].an)*b[0].x)).map(r=>r.map(c=>({x:Math.round(c.x-c.l/2),t:c.t})));
}
onmessage=async e=>{try{
  let b={w:e.data.w,h:e.data.h,d:new Uint8ClampedArray(e.data.buf)};
  if(!Z)Z=['',...(await(await laden('lesen-zeichen.txt')).text()).split('\n').slice(0,836),' '];
  let F=await finden(b);if(F.hoch){b=drehen(b);F=await finden(b)}postMessage({p:.2});
  if(!rec)rec=await ort.InferenceSession.create('lesen-rec.onnx',opt);postMessage({p:.25});
  const pr=[...F.B].filter(c=>c.l/c.h>3).sort((a,b)=>b.l-a.l).slice(0,16).filter((_,i)=>i%2);let a=0,u=0;for(const c of pr){a+=(await wort(b,c)).c;u+=(await wort(b,c,1)).c} // steht das Foto auf dem Kopf?
  if(u>a*1.05){b.d=new Uint8ClampedArray(new Uint32Array(b.d.buffer).reverse().buffer);for(const c of F.B){c.x=b.w-c.x;c.y=b.h-c.y}}
  const L=[];for(let i=0;i<F.B.length;i++){const r=await wort(b,F.B[i]);if(r.t&&r.c>.5)L.push({...F.B[i],t:r.t});if(i%5===0)postMessage({p:.25+.75*i/F.B.length})}
  postMessage({zeilen:zeilen(L),mb:Math.round((self.speicherWasm?.buffer.byteLength||0)/1e6)});
}catch(x){postMessage({fehler:String(x?.message||x)})}};
