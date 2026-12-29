'use strict';
// Speicher auf dem Gerät (IndexedDB "festliste"). Nichts davon verlässt das Gerät.
{
let con=null;
const open=()=>con||(con=new Promise((res,rej)=>{const q=indexedDB.open('festliste',1);q.onupgradeneeded=()=>{q.result.createObjectStore('docs');q.result.createObjectStore('fotos')};
  q.onsuccess=()=>{const d=q.result;d.onclose=()=>con=null;d.onversionchange=()=>{d.close();con=null};res(d)};q.onerror=()=>{con=null;rej(q.error)}}));
const once=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{let out;const t=d.transaction(st,mode);t.oncomplete=()=>res(out);t.onerror=t.onabort=()=>rej(t.error||new Error('abgebrochen'));fn(t.objectStore(st),v=>out=v)})};
// iOS trennt die Verbindung manchmal im Hintergrund: einmal neu verbinden
const tx=async(...a)=>{try{return await once(...a)}catch(e){if(e?.name==='QuotaExceededError')throw e;con=null;return once(...a)}};
let reihe=Promise.resolve();const nach=f=>{const p=reihe.then(f);reihe=p.catch(()=>{});return p}; // Schreibvorgänge nacheinander
window.speicher={
  lesen:()=>tx('docs','readonly',(s,set)=>{const o={};s.openCursor().onsuccess=e=>{const c=e.target.result;if(c){o[c.key]=c.value;c.continue()}else set(o)}}),
  schreiben:w=>nach(()=>tx('docs','readwrite',s=>{for(const k in w)w[k]===null?s.delete(k):s.put(w[k],k)})),
  foto:id=>tx('fotos','readonly',(s,set)=>{s.get(id).onsuccess=e=>{const v=e.target.result;set(v?new Blob([v.buf],{type:v.type}):null)}}),
  fotos:async l=>{const a=[];for(const [id,b] of l)a.push([id,{buf:await b.arrayBuffer(),type:b.type}]);if(a.length)await nach(()=>tx('fotos','readwrite',s=>{for(const [id,v] of a)s.put(v,id)}))},
  aufraeumen:ids=>nach(()=>tx('fotos','readwrite',s=>{s.getAllKeys().onsuccess=e=>{for(const k of e.target.result)if(!ids.has(k))s.delete(k)}})),
};
}
