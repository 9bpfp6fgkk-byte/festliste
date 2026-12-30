'use strict';
// Macht aus gelesenen Zeilen eine Artikelliste. Kennt Kassenbons und Großmarkt-Rechnungen mit Artikelnummern.
window.zettel=(()=>{
const U={PA:'Packung',PK:'Packung',GS:'Packung',SC:'Packung',KT:'Packung',BX:'Packung',ST:'Stück',SK:'Stück',BT:'Beutel',FT:'Schale',NZ:'Netz',DS:'Dose',FL:'Flasche',TF:'Tafel',GL:'Glas',KG:'kg',KI:'Kasten',BD:'Bund'};
const VOR={WU:'fleisch',FF:'fleisch',FD:'kuehl',TK:'tk',SW:'snack',NM:'vorrat',KO:'vorrat',GT:'drink',WS:'drink'};
const ENDE=/^\W*(s\s?u\s?m\s?m\s?e|zu\s?zahlen|gesamt|total|endbetrag|rechnungsbetrag|zahlbetrag|betrag\b|geg(eben|\.)|bar\b|ec\b|girocard|kartenzahl|visa|mastercard|r(ü|ue|u)ckgeld)/i;
const WEG=/pfand|übertrag|leergut|einweg|mehrweg|rabatt|coupon|nachlass|nachlaß|gutschein|treue|payback|bonus|preisvorteil|aktion\b|ersparnis|storno|zwischensumme|^\W*(eur|preis|tel|ust|uid|datum|bon|kasse|markt|filiale|steuer|mwst|netto|brutto|posten|artikel|handeingabe)\b/i;
const zahl=s=>parseFloat(s.replace(/\s/g,'').replace(/\.(?=\d{3}[.,])/g,'').replace(',','.'));
const GELD=/(-?\s?\d{1,4}\s?[.,]\s?\d{2})(-)?\s*(?:€|EUR)?\s*[A-Z0-9*]{0,2}\s*[*€]?$/i;
const UML=[[/fruecht/gi,'frücht'],[/wuerf/gi,'würf'],[/wuerz/gi,'würz'],[/wuerst/gi,'würst'],[/kaese/gi,'käse'],[/haehn/gi,'hähn'],[/huehn/gi,'hühn'],[/broet/gi,'bröt'],[/moehr/gi,'möhr'],[/aepfel/gi,'äpfel'],[/suess/gi,'süß'],[/nuess/gi,'nüss'],[/kuehl/gi,'kühl'],[/gemuese/gi,'gemüse'],[/muesli/gi,'müsli'],[/gruen/gi,'grün'],[/kraeut/gi,'kräut'],[/roest/gi,'röst'],[/tueb/gi,'tüb'],[/buern/gi,'bürn'],[/oel\b/gi,'öl'],[/truebe?\b/gi,'trüb'],[/faersen/gi,'färsen'],[/kuehne/gi,'kühne'],[/baer\b/gi,'bär'],[/straehl/gi,'strähl'],[/spiess/gi,'spieß'],[/eiswuerf/gi,'eiswürf'],[/knoedel/gi,'knödel'],[/spuel/gi,'spül'],[/muell/gi,'müll']];
function huebsch(n){ // GROSSE KASSENSCHRIFT lesbar machen
  n=n.replace(/[*_|]+/g,' ').replace(/\s+/g,' ').replace(/^[\s.,:;-]+|[\s.,:;×-]+$|\s+x$/gi,'');
  const gross=n===n.toUpperCase();for(const [a,b] of UML)n=n.replace(a,gross?b.toUpperCase():m=>m[0]===m[0].toUpperCase()?b[0].toUpperCase()+b.slice(1):b);
  if(gross)n=n.toLowerCase().replace(/(^|[\s.\-/&(])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase());
  return n;
}
const GR=/(?:ca\.?\s?)?((?:\d+\s?[x×]\s?|\d+-)?\d+(?:[.,]\d+)?)\s?(kg|g|ml|cl|ltr|l|stk|st)\b\.?/gi;
function groesse(n){n=n.replace(/(\d\s?[x×]\s?\d[.,]\d)[1I]\b/,'$1l');let m,l=null;GR.lastIndex=0;while((m=GR.exec(n)))l=m;if(!l||l.index<3)return[n,''];const u=l[2].toLowerCase();return[(n.slice(0,l.index)+' '+n.slice(l.index+l[0].length)).replace(/\s+/g,' ').trim(),l[1].replace('.',',').replace(/\s?[x×]\s?/i,' × ')+' '+(u==='ltr'?'l':/^st/.test(u)?'Stück':u)]}
const ganz=q=>Math.abs(q-Math.round(q))<.02*Math.max(1,q/4)&&Math.round(q)>0?Math.round(q):+q.toFixed(3);
function rechnung(Z){
  const out=[];let summe=null;
  for(const r of Z){const T=r.map(c=>c.t.trim()),alle=T.join('  ');
    const s=alle.match(/([\d.]*\d[.,]\d{2})\s*EUR\s*$/i);if(s&&!/bertrag/i.test(alle)&&!/^\W*\d{5}/.test(alle))summe=zahl(s[1]);
    const m=alle.match(/^\W*(\d{5,10})\s+(?:([A-Z0-9]{2})\s+)?(.+)$/i);if(!m)continue;
    const g=[...m[3].matchAll(/(?<![\d.,])(\d{1,4}[.,]\d{2,3})(?![\d.,]|\s?(?:kg|g|l|ml)\b|%)/gi)];if(g.length<2)continue;
    const ges=zahl(g[g.length-1][1]);let pr=zahl(g[g.length-2][1]);
    const kopf=m[3].slice(0,g[g.length-2].index),teile=kopf.split(/\s{2,}/);let name=teile[0],rest=teile.slice(1).join(' ');if(!/\p{L}{3}/u.test(name)&&teile[1]){name=teile[1];rest=teile.slice(2).join(' ')}
    const u=[...(rest.toUpperCase().matchAll(/(?:^|[\s\d])([A-Z]{2})(?=\s|\d|$)/g))].map(x=>x[1]).filter(x=>U[x]).pop();
    if(!/\p{L}{3}/u.test(name)||!pr||!ges)continue;
    const vor=name.match(/^([A-Z]{2})\s/)?.[1],cat=VOR[vor];if(cat)name=name.slice(3);
    let unit=U[u]||'Stück',q=ges/pr;if(unit==='kg')q=+q.toFixed(3);else q=ganz(q);
    name=name.replace(/\s(BT|FT|GS|PA|ST|NZ|FP|KT|DS|FL|GL)$/,'');const roh=name;let gr='';[name,gr]=groesse(name);const obst=!cat&&/\bI{1,2}\b|\b(DE|ES|IT|FR|ZA|NA|TN|DZ|EU|AR|PL|NL)I?\b/.test(name);if(obst)name=name.replace(/\b(GR|I{1,3}|DE|ES|IT|FR|ZA|NA|TN|DZI?|EU|AR|PL|NL|GQBY|RGG|S\d{3})\b/g,' ');
    out.push({roh,name:huebsch(name),qty:q,unit,size:unit==='kg'?'':gr,price:pr,cat:cat||(obst?'obst':'')})}
  return{artikel:out,summe,netto:true};
}
// Rechnung mit Spalten: Pos | Artikelnr Bezeichnung | Menge Einheit | Ko. | Einzelpreis € | Netto € | Steuerkennzeichen
const SPALTEN=/^(.*?)(?:\s{2,}\d)?\s+(\d{1,4}(?:[.,]\d{1,3})?)\s*(kg|st|stk|koa|kt|pa|fl|ka|ki)\s+(?:([a-z][a-z0-9])\s+)?(\d[\d.]*,\d{2,3})\s*€?\s*(\/\s?kg)?\s+(\d[\d.]*,\d{2})\s*€?(?:\s+([12]))?\s*$/i;
const zeile=r=>r.map(c=>c.t.trim()).join('  ').trim();
function spalten(Z){
  const out=[];let summe=null,davor='';
  for(const r of Z){const t=zeile(r),z=t.match(/(?:zahlart|gesamtbetrag|zu zahlen).*?(\d[\d.]*,\d{2})\s*€?\s*$/i);if(z)summe=zahl(z[1]);
    const m=('  '+t).match(SPALTEN);if(!m){davor=/^\W*\d{1,3}\s{2,}.*\p{L}{3}/u.test(t)&&!/€/.test(t)?t.replace(/\s{2,}\d$/,''):'';continue}
    let kopf=/\p{L}{3}/u.test(m[1])?m[1]:davor;davor='';if(!kopf||/pfand|leergut/i.test(kopf))continue;
    kopf=kopf.replace(/^\W*(?:pos\.?\s+)?(?:\d{1,3}\s{2,})?(?:\d{5,10}\w?\s+)?/i,'').replace(/[º°]/g,'').replace(/\s+\d$/,'').trim();if(!/\p{L}{3}/u.test(kopf))continue;
    const pr=zahl(m[5]),ges=zahl(m[7]),kg=/kg/i.test(m[3])||!!m[6];let q=zahl(m[2]);if(!pr)continue;if(Math.abs(q*pr-ges)>.03)q=kg?+(ges/pr).toFixed(3):ganz(ges/pr);
    const vor=kopf.match(/^(WU|FF|FD|TK|SW|NM|KO|GT|WS)\s/)?.[1];let name=vor?kopf.slice(3):kopf,cat=VOR[vor]||'',gr='',unit=kg?'kg':/koa|kt/i.test(m[3])?'Packung':'Stück';
    const g=name.match(/\s(BT|FT|GS|PA|NZ|FP|KT|DS|FL|GL|KF)$/i);if(g){name=name.slice(0,g.index);if(!kg)unit={FP:'Packung',KF:'Packung'}[g[1].toUpperCase()]||U[g[1].toUpperCase()]||unit}
    const roh=name;name=name.replace(/\b[Il1]{1,2}(?=\d{3}\s?g\b)/g,' ').replace(/(\p{L})(\d+(?:[.,]\d+)?\s?(?:kg|g|ml|l)\b)/giu,'$1 $2').replace(/\s?ca\.?\s?(?=\d)/i,' ');
    [name,gr]=groesse(name);if(!vor){cat='obst';name=name.replace(/\b(GQ-?BY(DE)?|(DE|ES|IT|FR|ZA|TN|MA|NA|PE|CR|PL|NL)?\s?I{1,3}|[A-Z]{2}|TNI|NAI|MAI|\d)\b/g,x=>/^(SL|KG)$/.test(x)?x:' ').replace(/(\p{Ll})(DE|ES|IT|FR)$/u,'$1')}
    out.push({roh,name:huebsch(name),qty:q,unit,size:kg?'':gr,price:pr,cat,mwst:m[8]?(m[8]==='2'?19:7):0})}
  return{artikel:out,summe,netto:true};
}
function bon(Z){
  const out=[];let summe=null,offen=null,letzte='';
  for(const r of Z){let t=r.map(c=>c.t.trim()).join('  ').trim();if(!t)continue;
    if(ENDE.test(t)&&(out.length||/summe|zahlen|total/i.test(t))){const g=t.match(GELD);if(g&&summe==null){summe=zahl(g[1])}if(out.length)break;continue}
    if(/zwischensumme/i.test(t))continue;
    // Mengenzeile ohne Namen: „2 Stk x 0,99“, „0,606 kg x 1,79 EUR/kg“
    const q=t.match(/^\W*(\d{1,3}(?:[.,]\d{1,3})?)\s*(stk\.?|st\.?|stück|kg|)\s*[x×*à]\s*(\d{1,4}[.,]\d{2})/i);
    if(q&&!/\p{L}{4}/u.test(t.slice(q[0].length).replace(/eur\/?kg|euro/ig,''))){const n=zahl(q[1]),p=zahl(q[3]),kg=/kg/i.test(q[2]),v=out[out.length-1];
      if(v&&!v.fest&&Math.abs(v.ges-n*p)<.03){v.qty=n;v.price=p;v.unit=kg?'kg':v.unit;v.fest=1}else offen={n,p,kg};continue}
    const g=t.match(GELD);
    if(!g){if(/\p{L}{3}/u.test(t)&&!WEG.test(t)&&!/\d{4,}|:|www|str\.|tel/i.test(t))letzte=t;else letzte='';continue}
    let ges=zahl(g[1]);if(g[2]||ges<=0){letzte='';continue}
    let name=t.slice(0,g.index).trim(),n=1,p=ges,kg=false,fest=0;
    const i=name.match(/\s(\d{1,4}[.,]\d{2})\s*(?:€|EUR)?\s*[x×*]\s*(\d{1,3}(?:[.,]\d{1,3})?)\s*(kg)?\s*$/i)||null,j=name.match(/^(\d{1,3})\s*[x×*]\s+(?=\p{L})/iu)||name.match(/\s(\d{1,3})\s*[x×*]\s*(\d{1,4}[.,]\d{2})\s*$/i);
    const passt=(a,b)=>Math.abs(a*b-ges)<.03;
    if(i&&passt(zahl(i[1]),zahl(i[2]))){p=zahl(i[1]);n=zahl(i[2]);kg=!!i[3]||n%1>0;name=name.slice(0,i.index);fest=1}
    else if(j&&(!j[2]||passt(+j[1],zahl(j[2])))){n=zahl(j[1]);p=j[2]?zahl(j[2]):ges/n;name=j[2]?name.slice(0,j.index):name.slice(j[0].length);fest=1}
    if(WEG.test(t)){letzte='';continue}
    if(!/\p{L}{2}/u.test(name)){if(letzte)name=letzte;else continue}letzte='';
    name=name.replace(/^\d{6,14}\s+/,'').trim();
    if(offen&&Math.abs(offen.n*offen.p-ges)<.03){n=offen.n;p=offen.p;kg=offen.kg;fest=1}offen=null;
    const roh=name;let gr='';[name,gr]=groesse(name);name=huebsch(name);if(name.length<2)continue;
    out.push({roh,name,qty:n,unit:kg?'kg':'Stück',size:kg?'':gr,price:p,cat:'',ges,fest})}
  return{artikel:out.map(({ges,fest,...o})=>o),summe,netto:false};
}
function lesen(Z){if(Z.filter(r=>{const t=zeile(r);return SPALTEN.test(t)&&/€/.test(t)&&/\d,\d{3}\s*€/.test(t)}).length>1)return spalten(Z);const n=Z.filter(r=>/^\W*\d{5,10}\s/.test(r.map(c=>c.t).join('  '))&&(r.map(c=>c.t).join('  ').match(/\d[.,]\d{2}/g)||[]).length>1).length;return n>2?rechnung(Z):bon(Z)}
function text(s){ // eingefügter Text; Apple kopiert Namen und Preise manchmal getrennt untereinander
  const L=s.split(/\r?\n/).map(l=>l.trim()).filter(Boolean),r=lesen(L.map(t=>[{x:0,t:t.replace(/\t/g,'  ')}]));if(r.artikel.length>1)return r;
  const nurGeld=/^-?\d{1,4}[.,]\d{2}\s*(€|EUR)?\s*[A-Z*]{0,2}$/i,N=[],G=[];for(const l of L){if(ENDE.test(l)&&N.length)break;if(nurGeld.test(l))G.push(l);else if(/\p{L}{3}/u.test(l)&&!WEG.test(l)&&!/\d{5,}|www|:/.test(l))N.push(l)}
  for(const l of L.slice(L.findIndex(l=>ENDE.test(l))+1||L.length))if(nurGeld.test(l))G.push(l);
  const paar=G.length>=N.length&&G.length>0;
  return{artikel:N.map((l,i)=>{const m=l.match(/^(\d{1,3})\s*[x×]?\s+(?=\p{L})/u),q=m?+m[1]:1,[n,g]=groesse(m?l.slice(m[0].length):l);return{roh:n,name:huebsch(n),qty:q,unit:'Stück',size:g,price:paar&&G.length===N.length?zahl(G[i])/q:0,cat:''}}),summe:null,netto:false};
}
return{lesen,text};
})();
