'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const CATS={obst:'Obst & Gemüse',fleisch:'Fleisch & Wurst',kuehl:'Kühlregal',tk:'Tiefkühl',brot:'Brot & Backen',vorrat:'Vorrat & Soßen',snack:'Süßes & Knabbern',drink:'Getränke',haus:'Haushalt & Deko',sonst:'Sonstiges'};
const PL={Packung:'Packungen',Flasche:'Flaschen',Dose:'Dosen',Beutel:'Beutel',Glas:'Gläser',Schale:'Schalen',Becher:'Becher',Tüte:'Tüten',Tube:'Tuben',Rolle:'Rollen',Kopf:'Köpfe',Netz:'Netze',Tafel:'Tafeln',Kasten:'Kästen',Bund:'Bund','Stück':'Stück',kg:'kg',g:'g',l:'l',ml:'ml'};
const ALIAS={x:'Stück',stk:'Stück',pck:'Packung',pkg:'Packung',päckchen:'Packung',pack:'Packung',paket:'Packung',pakete:'Packung',stücke:'Stück',tütchen:'Tüte',liter:'l',gramm:'g',kilo:'kg',kisten:'Kasten',kiste:'Kasten'};for(const u in PL){ALIAS[u.toLowerCase()]=u;ALIAS[PL[u].toLowerCase()]=u}
const TYPES=['Silvester','Geburtstag','Trainingslager','Weihnachten','Grillfest','Hochzeit','Sonstiges'];
const nf=n=>(+n).toLocaleString('de-DE',{maximumFractionDigits:2}),eur=n=>n.toLocaleString('de-DE',{style:'currency',currency:'EUR'});
const num=s=>{s=String(s).replace(/[^\d.,]/g,'');if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)&&n>=0?n:0};
const unit=(q,u)=>q>1?PL[u]||u:u,am=(q,u)=>nf(q)+' '+unit(q,u);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const day=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return y?new Date(y,m-1,d||1):null};
const today=()=>{const d=new Date;return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const diff=e=>{const d=day(e.date);return d?Math.round((d-today())/864e5):0};
const CK='<i><svg viewBox="0 0 16 16" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8.5l3.6 3.6 7.4-8"/></svg></i>';

/* Mengen: jeder Artikel merkt sich Menge + Portionen, für die sie galt. Kinder zählen halb, Tage multiplizieren. */
const portions=e=>Math.max(.5,((+e.adults||0)+(+e.kids||0)*.5)*(+e.days||1));
const loose=u=>/^(kg|g|l|ml)$/.test(u);
function round(x,u){
  if(x<=0)return 0;
  if(!loose(u))return Math.max(1,Math.ceil(x-.25-1e-9)); // bis zu einer Viertelpackung wird nicht aufgerundet
  const s=/^(g|ml)$/.test(u)?(x<100?10:50):(x<1?.05:.1);
  return +(Math.ceil(x/s-1e-9)*s).toFixed(2);
}
function need(it,e){const r=it.fixed?1:portions(e)/(it.base||1);return Math.abs(r-1)<1e-9&&loose(it.unit)?+(+it.qty).toFixed(3):round(it.qty*r,it.unit)}
const got=(it,e)=>it.done&&(it.bought||0)>=need(it,e)-1e-6;
function carry(it,e,useRest){ // Bedarf fürs nächste Fest aus Kauf und Resten
  let q=it.qty,base=it.base,hint='';
  if(it.done&&it.bought!=null){
    q=it.bought;base=portions(e);hint='Zuletzt '+am(q,it.unit)+' gekauft';
    if(it.short){hint+=', war zu wenig';if(useRest)q+=loose(it.unit)?q*.25:Math.max(1,q*.25)}
    else if(it.left>0){hint+=', '+am(it.left,it.unit)+' übrig';if(useRest)q=Math.max(0,q-it.left)}
    else if(it.left===0)hint+=', alles verbraucht';
  }
  return {q:+q.toFixed(3),base,hint};
}

/* Daten: im Speicher (D) und dauerhaft auf dem Gerät (speicher.js) */
const COL=['events','items','comments','receipts','settings'];let D=null,dead='';
const bad=e=>{if(e?.name==='QuotaExceededError')toast('Der Speicher auf dem Gerät ist voll. Lösche alte Kassenzettel oder Feste.');else{dead='Speichern hat nicht geklappt. Schließe die App ganz und öffne sie neu.';status()}};
function apply(p,op,data){const [c,id]=p.split('/'),m=D[c];if(op==='del')m.delete(id);else if(op==='set')m.set(id,data);else if(m.has(id))m.set(id,{...m.get(id),...data})}
// mehrere Änderungen auf einmal: [[pfad, 'set'|'up'|'del', daten], …]
function many(ops){for(const o of ops)apply(...o);const w={};for(const [p] of ops){const [c,id]=p.split('/');w[p]=D[c].get(id)??null}render();return speicher.schreiben(w).catch(bad)}
const put=(p,op,data)=>many([[p,op,data]]);
function status(){$('sync').hidden=!dead;$('sync').textContent=dead}

/* Ansicht */
let cur='',tab='buy',hide=false,plates=[0,0],lastEv='',drag=null,zu=new Set;
try{zu=new Set(JSON.parse(localStorage.getItem('fest-zu')||'[]'))}catch{}
try{hide=localStorage.getItem('fest-hide')==='1'}catch{}
const its=id=>[...D.items].filter(([,i])=>i.eid===id).map(([id,i])=>({id,...i})).sort((a,b)=>(a.ord||0)-(b.ord||0));
const evList=()=>[...D.events].map(([id,e])=>({id,...e}));
const catOrd=()=>{const o=(D.settings.get('app')?.cats||[]).filter(c=>c in CATS);return[...o,...Object.keys(CATS).filter(c=>!o.includes(c))]};
const catOf=i=>Object.hasOwn(CATS,i.cat)?i.cat:'sonst';
const byCat=a=>catOrd().map(c=>[c,a.filter(i=>catOf(i)===c)]).filter(x=>x[1].length);
const FARBE={obst:'#d6efae',fleisch:'#ffc9c2',kuehl:'#ffe79a',tk:'#c4e6ff',brot:'#f6d9ae',vorrat:'#ffcb99',snack:'#f8c9e6',drink:'#bdeee4',haus:'#d9d2ff',sonst:'#dde3f6'};
const FEST=Object.keys(CATS),BILD=Object.fromEntries(FEST.map(c=>[c,c]));
const AB='<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5l5 5 5-5"/></svg>',AUF='<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.5l5-5 5 5"/></svg>',PLUS='<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3v12M3 9h12"/></svg>';
// eigene Abteilungen (settings/app.eigene) zu den festen dazunehmen
const eigene=()=>(D.settings.get('app')?.eigene||[]).filter(k=>/^x[a-z0-9]+$/.test(k?.id)&&k.name);
function syncCats(){const E=eigene();for(const c in CATS)if(c[0]==='x'&&!E.some(k=>k.id===c))delete CATS[c];for(const k of E){const b=FEST.includes(k.bild)?k.bild:'sonst';CATS[k.id]=String(k.name);FARBE[k.id]=FARBE[b];BILD[k.id]=b}}
const KORB='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h18l-2 9.5H5zM8 10l3-6M16 10l-3-6M9.5 13.5v3M14.5 13.5v3"/></svg>',MIK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-5 0V6A2.5 2.5 0 0 1 12 3.5zM6 11a6 6 0 0 0 12 0M12 17v3.5"/></svg>',FOTO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const GR='<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 5.5h12M3 9h12M3 12.5h12"/></svg>';
const isZu=c=>zu.has(shown+c)&&!(tab==='buy'&&$('find').value.trim());
const kat=(c,t,grab)=>`<h2 class="kat" style="--k:${FARBE[c]}"><button class="z" id="z-${c}" data-zu="${c}" aria-expanded="${!isZu(c)}"><i class="pf"></i><span>${esc(CATS[c])}<small>${t}</small></span><i class="b" style="background-image:url(${BILD[c]}.webp)"></i></button>${grab?`<button class="pl" id="pl-${c}" data-pl="${c}" aria-label="Artikel bei ${esc(CATS[c])} hinzufügen">${PLUS}</button><button class="g" id="gc-${c}" data-gc="${c}" aria-label="Abteilung ${esc(CATS[c])} verschieben">${GR}</button>`:''}</h2>`;
function html(el,s){if(el._h===s)return;const f=document.activeElement?.id,inn=f&&el.contains(document.activeElement);el._h=s;el.innerHTML=s;if(inn)$(f)?.focus({preventScroll:true})}
const rel=n=>n===0?'heute':n===1?'morgen':n>1?'in '+n+' Tagen':n===-1?'gestern':'vorbei';
const istL=e=>e?.typ==='liste';
const people=e=>istL(e)?'':(e.adults||0)+(e.kids?' + '+e.kids+(e.kids==1?' Kind':' Kinder'):(e.adults==1?' Person':' Personen'))+(e.days>1?', '+e.days+' Tage':'');
function open(id,t){location.hash=id?'event-'+id:'feste';if(t)tab=t;route()}
function route(){const m=location.hash.match(/^#event-([a-z0-9-]+)$/);cur=m?m[1]:'';render()}
addEventListener('hashchange',route);

// von Hand sortierte Feste behalten ihren Platz, neue ordnen sich nach Datum ein
function reih(L,r){const a=L.filter(e=>e.ord!=null).sort((x,y)=>x.ord-y.ord);for(const e of L.filter(e=>e.ord==null)){const i=a.findIndex(x=>(diff(x)-diff(e))*r>0);a.splice(i<0?a.length:i,0,e)}return a}
let edit=false,art='';try{art=localStorage.getItem('fest-art')||''}catch{}
function bereich(a){art=a;try{localStorage.setItem('fest-art',a)}catch{}if(cur)open('');else render()}
function render(){
  if(!D||drag)return;syncCats();const ready=true,alle=evList(),li=alle.filter(istL).sort((a,b)=>(b.at||0)-(a.at||0)),evs=alle.filter(e=>!istL(e));{const a=li.filter(e=>e.ord!=null).sort((x,y)=>x.ord-y.ord);if(a.length){const n=li.filter(e=>e.ord==null);li.splice(0,li.length,...n,...a)}}
  const up=reih(evs.filter(e=>diff(e)>=0).sort((a,b)=>diff(a)-diff(b)),1),old=reih(evs.filter(e=>diff(e)<0).sort((a,b)=>diff(b)-diff(a)),-1);
  const wide=innerWidth>=900;let id=cur;if(!D.events.has(id))id=wide?(art==='liste'?li[0]:art==='feste'?up[0]||old[0]:li[0]||up[0]||old[0])?.id||'':'';
  const e=id&&{id,...D.events.get(id)};shown=id;
  $('app').dataset.v=id?'event':'home';
  const evRow=(x,n)=>{const d=day(x.date),l=its(x.id),k=l.filter(i=>got(i,x)).length;return `<div class="evw sw" data-gr="${n}" data-id="${esc(x.id)}"><div class="sl"><button class="ev ${n?'next':''} ${x.id===id?'sel':''}" id="ev-${esc(x.id)}" data-ev="${esc(x.id)}"><span class="day">${n===2?KORB:`<b>${d?d.getDate():'?'}</b>${d?d.toLocaleDateString('de-DE',{month:'short'}):''}`}</span><span><strong>${esc(x.name)}</strong><small>${n===2?'':esc(people(x))+', '}${n?`${k} von ${l.length} erledigt`:(d?d.getFullYear():'')+', '+l.length+' Artikel'}</small></span></button><button class="g" id="ge-${esc(x.id)}" data-ge="${esc(x.id)}" aria-label="${esc(x.name)} verschieben">${GR}</button></div><div class="ac"><button data-ee="${esc(x.id)}">Ändern</button><button data-ec="${esc(x.id)}">Kopieren</button><button class="weg" data-ex="${esc(x.id)}">Löschen</button></div></div>`};
  if(e)art=istL(e)?'liste':'feste';const A=art||(li.length||!evs.length?'liste':'feste'),aL=A==='liste',M=aL?li:evs;
  for(const [k,t,n] of[['liste','Einkaufslisten',li.length],['feste','Feste',evs.length]]){html($('art-'+k),t+(n?`<small>${n}</small>`:''));$('art-'+k).setAttribute('aria-selected',A===k)}$('hzL').hidden=!aL;$('hzF').hidden=aL;
  html($('evs'),(aL?li.map(x=>evRow(x,2)).join(''):(up.length?'<h2>Steht an</h2>'+up.map(x=>evRow(x,1)).join(''):'')+(old.length?'<h2>Vergangene Feste</h2>'+old.map(x=>evRow(x,0)).join(''):''))+(M.some(e=>e.ord!=null)?'<button class="txt" id="nachDat">Wieder nach Datum ordnen</button>':'')+(!M.length?`<div class="empty"><h2>${dead?'Keine Daten':aL?'Noch keine Einkaufsliste':'Noch kein Fest geplant'}</h2><p>${dead?'':aL?'Schreib, diktiere oder fotografiere, was du brauchst. Die App sortiert alles in die richtige Abteilung.':'Plane ein Fest mit Datum und Personenzahl. Die App rechnet die Mengen aus und teilt die Kosten.'}</p></div>`:''));
  $('newEv').disabled=$('newLi').disabled=!ready;$('edEv').hidden=!M.length;$('edEv').setAttribute('aria-pressed',edit);$('edEv').textContent=edit?'Fertig':'Bearbeiten';$('evs').classList.toggle('edit',edit);
  if(istL(e)&&tab==='rest')tab='buy';$('event').classList.toggle('liste',istL(e));$('none').hidden=!!e;for(const x of['hd','tabs'])$(x).hidden=!e;
  for(const t of['buy','cost','rest','talk']){$('p-'+t).hidden=!e||tab!==t;$('tab-'+t).setAttribute('aria-selected',tab===t)}
  $('add').hidden=!e||tab!=='buy';
  if(!e){$('noneT').textContent=dead?'Keine Daten':ready?(aL?'Noch keine Einkaufsliste':'Noch kein Fest geplant'):'Wird geladen';$('noneP').textContent=ready?'Lege links los.':'';return}
  /* Kopf */
  $('ttl').textContent=e.name;const d=day(e.date);
  $('when').textContent=istL(e)?'Einkaufsliste vom '+new Date(e.at).toLocaleDateString('de-DE',{day:'numeric',month:'long'}):(d?d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+', '+rel(diff(e)):'Ohne Datum')+(e.note?'\n'+e.note:'');$('when').style.whiteSpace='pre-wrap';
  const st=[['adults','Erwachsene'],['kids','Kinder'],...(e.days>1?[['days','Tage']]:[])];
  if($('steps').dataset.k!==id+st.length){$('steps').dataset.k=id+st.length;$('steps').innerHTML=st.map(([k,l])=>`<div class="step"><label for="n-${k}">${l}</label><span class="num"><button data-n="${k}" data-d="-1" id="m-${k}" aria-label="${l}: eins weniger">−</button><input id="n-${k}" data-n="${k}" type="number" inputmode="numeric" min="0" max="999"><button data-n="${k}" data-d="1" id="p-${k}" aria-label="${l}: eins mehr">+</button></span></div>`).join('')}
  for(const [k] of st){const i=$('n-'+k);if(document.activeElement!==i)i.value=e[k]||0}
  const a=Math.min(e.adults||0,120),k=Math.min(e.kids||0,60),n=a+k,same=lastEv===id;
  $('plates').style.setProperty('--s',(n<=12?46:n<=24?36:n<=60?25:17)+'px');
  html($('plates'),Array.from({length:a},(_,i)=>`<i class="${same&&i>=plates[0]?'new':''}"></i>`).join('')+Array.from({length:k},(_,i)=>`<i class="k ${same&&i>=plates[1]?'new':''}"></i>`).join(''));
  plates=[a,k];lastEv=id;
  const L=its(id);
  if(tab==='buy')drawBuy(e,L);if(tab==='rest')drawRest(e,L);if(tab==='cost')drawCost(e,L);
  const cs=[...D.comments].filter(([,c])=>c.eid===id).sort((x,y)=>y[1].at-x[1].at);
  $('tab-talk').textContent='Kommentare'+(cs.length?' ('+cs.length+')':'');
  if(tab==='talk')html($('cms'),cs.map(([i,c])=>`<div class="cm"><p><small>${new Date(c.at).toLocaleString('de-DE',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</small>${esc(c.text)}</p><button data-cdel="${esc(i)}" aria-label="Kommentar löschen">×</button></div>`).join('')||'<p>Noch keine Kommentare. Kommentare zu einem einzelnen Artikel schreibst du, indem du ihn in der Einkaufsliste antippst.</p>');
}
let shown='',wischt=false;try{wischt=localStorage.getItem('fest-wisch')==='1'}catch{}
function schritt(n,u,d){const s=/^(g|ml)$/.test(u)?(n+(d<0?-1:0)<100?10:50):loose(u)?(n+(d<0?-.001:0)<1?.05:.1):1,v=+((d>0?Math.floor(n/s+1e-6)+1:Math.ceil(n/s-1e-6)-1)*s).toFixed(3);return v>0?v:n}
function drawBuy(e,L){
  const q=$('find').value.trim().toLowerCase(),k=L.filter(i=>got(i,e)).length,c=L.reduce((s,i)=>s+(i.price||0)*(got(i,e)?i.bought:need(i,e)),0);
  $('cnt').textContent=L.length&&k===L.length?'Alles eingekauft':`${k} von ${L.length} erledigt`;
  $('cost').textContent=c?'ca. '+eur(c):'';$('pg').style.width=(L.length?k/L.length*100:0)+'%';
  $('hide').textContent=hide?'Erledigte zeigen':'Erledigte ausblenden';
  const all=byCat(L).map(x=>x[0]);$('fold').textContent=all.length&&all.every(c=>zu.has(shown+c))?'Alle aufklappen':'Alle einklappen';$('fold').hidden=!L.length;
  const V=L.filter(i=>(!hide||!got(i,e))&&(!q||(i.name+' '+(i.note||'')).toLowerCase().includes(q)));
  const leer=q?[]:(e.cats||[]).filter(c=>c in CATS&&!L.some(i=>catOf(i)===c)),VC=catOrd().map(c=>[c,V.filter(i=>catOf(i)===c)]).filter(([c,a])=>a.length||leer.includes(c));
  html($('list'),(L.length&&!wischt?'<p class="tip">Tipp: Wisch einen Artikel nach links, um ihn zu löschen.</p>':'')+(VC.map(([c,a])=>{if(!a.length)return `<div class="sec ${isZu(c)?'zu':''}" data-c="${c}">${kat(c,'noch leer',1)}<ul></ul><p class="leer">Mit + Artikel hinzufügen<button class="txt" data-kweg="${c}">Entfernen</button></p></div>`;const o=a.filter(i=>!got(i,e)).length;return `<div class="sec ${isZu(c)?'zu':''}" data-c="${c}">${kat(c,o?o+' offen':'fertig',1)}<ul>`+a.map(i=>{
    const n=need(i,e),g=got(i,e),part=i.done&&!g,id=esc(i.id),m=g?i.bought:part?+(n-i.bought).toFixed(3):n;
    return `<li class="row sw ${g?'done':''}" data-ganz="${id}"><div class="sl"><button class="ck" id="ck-${id}" data-ck="${id}" aria-pressed="${g}" aria-label="${esc(i.name)} abhaken">${CK}</button><button class="bd" id="bd-${id}" data-ed="${id}"><span>${esc(i.name)}</span>${i.size||i.fixed?`<small>${esc([i.size&&(loose(i.unit)?i.size:'je '+i.size),i.fixed&&'feste Menge'].filter(Boolean).join(', '))}</small>`:''}${part?`<small><b>Schon ${esc(am(i.bought,i.unit))} gekauft, es fehlt noch etwas</b></small>`:''}${i.hint&&!g?`<small>${esc(i.hint)}</small>`:''}${i.note?`<small class="nt">${esc(i.note)}</small>`:''}</button><span class="amt">${g?'':`<button class="qs" id="qm-${id}" data-qs="${id}" data-d="-1" aria-label="${esc(i.name)}: weniger" ${schritt(n,i.unit,-1)===n?'disabled':''}>${AB}</button>`}<span><b>${part?'+':''}${nf(m)}</b>${esc(unit(m,i.unit))}</span>${g?'':`<button class="qs" id="qp-${id}" data-qs="${id}" data-d="1" aria-label="${esc(i.name)}: mehr">${AUF}</button>`}</span><button class="g" id="g-${id}" data-g="${id}" aria-label="${esc(i.name)} verschieben">${GR}</button></div><div class="ac"><button class="weg" data-del="${id}">Löschen</button></div></li>`}).join('')+'</ul></div>'}).join('')||
   `<div class="empty"><h2>${q?'Nichts gefunden':L.length?'Alles erledigt':'Die Liste ist leer'}</h2><p>${q?'Kein Artikel auf dieser Liste passt zur Suche.':L.length?'Alle Artikel sind abgehakt.':'Tippe unten den ersten Artikel ein, zum Beispiel „3 Baguette“. Oder wähle Abteilungen und füge dort mit + Artikel hinzu.'}</p></div>`)+(q?'':'<button class="btn" id="addKat" style="width:100%;margin-top:16px">Abteilung hinzufügen</button>'));
}
function drawRest(e,L){
  const B=L.filter(i=>i.done),r=B.filter(i=>i.left>0).length,s=B.filter(i=>i.short).length;
  html($('rest'),`<p class="lead">Trag nach der Feier ein, was übrig blieb oder gefehlt hat. Beim nächsten Fest rechnet die App damit.</p><div class="sum"><b>${B.length} gekauft, ${r} mit Rest, ${s} zu wenig</b></div><button class="btn pri" id="nextEv" style="margin-top:12px">Nächstes Fest daraus planen</button>`+
  (byCat(B).map(([c,a])=>`<div class="sec ${isZu(c)?'zu':''}">${kat(c,a.length+' gekauft')}`+a.map(i=>{const id=esc(i.id),l=i.left;return `<div class="rest"><div>${esc(i.name)}<small>${esc(am(i.bought||0,i.unit))} gekauft</small></div><span class="num"><button id="l-${id}" data-l="${id}" data-d="-1" aria-label="${esc(i.name)}: weniger übrig">−</button><output><b>${l==null?'–':nf(l)}</b>${l==null?'offen':'übrig'}</output><button id="r-${id}" data-l="${id}" data-d="1" aria-label="${esc(i.name)}: mehr übrig">+</button></span><button class="chip" id="s-${id}" data-short="${id}" aria-pressed="${!!i.short}">Zu wenig</button></div>`}).join('')+'</div>').join('')||'<div class="empty"><h2>Noch nichts gekauft</h2><p>Hier erscheinen alle Artikel, die du beim Einkaufen abgehakt hast.</p></div>'));
}

/* Kosten */
const recsOf=id=>[...D.receipts].filter(([,r])=>r.eid===id).map(([id,r])=>({id,...r})).sort((a,b)=>(a.at||0)-(b.at||0));
const urls=new Map;async function url(id){if(!urls.has(id)){const b=await speicher.foto(id).catch(()=>null);if(!b)return'';if(!urls.has(id))urls.set(id,URL.createObjectURL(b))}return urls.get(id)}
const fill=root=>root.querySelectorAll('img[data-f]:not([src])').forEach(async i=>{const u=await url(i.dataset.f);if(u)i.src=u;else i.alt='Foto fehlt'});
const sumOf=R=>R.reduce((s,r)=>s+Math.round((r.amount||0)*100),0)/100;
function drawCost(e,L){
  const R=recsOf(e.id),sum=sumOf(R),own=e.total!=null,T=own?+e.total:sum,n=e.split||Math.max(1,e.adults||e.kids||1);
  const t=$('total'),s=$('n-split');if(document.activeElement!==t)t.value=T?T.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false}):'';if(document.activeElement!==s)s.value=n;
  $('useSum').hidden=!(own&&R.length&&Math.abs(sum-T)>.004);$('useSum').textContent='Summe der Zettel nehmen: '+eur(sum);
  const c=Math.ceil(Math.round(T*100)/n-1e-9);$('per').textContent=eur(c/100);
  const g=L.reduce((s,i)=>s+(i.price||0)*(got(i,e)?i.bought:need(i,e)),0);
  $('perN').textContent=!T?'Trag den Gesamtpreis ein oder füge Kassenzettel hinzu.':eur(T)+' geteilt durch '+n+(n==1?' Person':' Personen')+(c*n!==Math.round(T*100)?', auf den Cent aufgerundet':'')+(g?'. Laut Einkaufsliste geschätzt: '+eur(g):'');
  html($('recs'),R.map(r=>{const id=esc(r.id),f=r.fotos||[];return `<div class="rec"><button class="th" id="th-${id}" ${f.length?`data-v="${esc(f[0])}" aria-label="Foto ansehen"`:`data-re="${id}" aria-label="Kassenzettel bearbeiten"`}>${f.length?`<img data-f="${esc(f[0])}" alt="">`:'kein Foto'}</button><button class="bd" id="re-${id}" data-re="${id}"><span>${esc(r.shop||'Kassenzettel')}</span><small>${esc([day(r.date)?.toLocaleDateString('de-DE'),f.length>1&&f.length+' Fotos'].filter(Boolean).join(', '))}</small></button><b>${r.amount?eur(+r.amount):'–'}</b></div>`}).join('')||'<p style="color:var(--soft);padding:6px 0">Noch kein Kassenzettel. Fotografiere ihn und trag den Betrag ein, die Summe rechnet die App.</p>');
  fill($('recs'));
}
$('total').onchange=()=>{const v=$('total').value.trim();put('events/'+shown,'up',{total:v?num(v):null})};
$('total').onkeydown=x=>{if(x.key==='Enter')x.target.blur()};
$('useSum').onclick=()=>put('events/'+shown,'up',{total:null});
const setSplit=v=>put('events/'+shown,'up',{split:Math.max(1,Math.min(999,Math.round(v)||1))});
$('n-split').onchange=x=>setSplit(num(x.target.value));
async function shrink(file){ // verkleinern, damit viele Zettel aufs Gerät passen
  const u=URL.createObjectURL(file),i=new Image;try{i.src=u;await i.decode();const k=Math.min(1,2200/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.82));c.width=0;if(!b)throw 0;return b}finally{URL.revokeObjectURL(u)}}
async function take(files){const out=[];for(const f of files){try{const b=await shrink(f),id='f'+uid();urls.set(id,URL.createObjectURL(b));out.push({id,b})}catch{toast('Ein Foto konnte nicht gelesen werden')}}return out}
for(const k of['cam','pic'])$(k).onchange=async x=>{const n=await take([...x.target.files]);x.target.value='';if(n.length)recForm('',n)};
$('recNo').onclick=()=>recForm('');
function recForm(id,neu=[]){
  const r=id?D.receipts.get(id):null,e=ev(),t=new Date,pad=n=>String(n).padStart(2,'0');let F=[...(r?.fotos||[])];const B=new Map;const add=l=>l.forEach(o=>{F.push(o.id);B.set(o.id,o.b)});add(neu);
  sheet('rec',[id],`<h2>Kassenzettel</h2><div class="f"><div class="phs" id="phs"></div>
  <label class="h">Betrag in €<input id="f-am" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${r?.amount?(+r.amount).toLocaleString('de-DE',{minimumFractionDigits:2,useGrouping:false}):''}"></label>
  <label class="h">Datum<input id="f-rd" type="date" value="${esc(r?.date||`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`)}"></label>
  <label>Laden<input id="f-shop" maxlength="60" value="${esc(r?.shop)}" placeholder="Zum Beispiel: Großmarkt"></label></div>
  ${r?.fotos?.length?'<button class="btn" type="button" id="rlist" style="width:100%;margin-top:14px">Artikel vom Foto in die Liste übernehmen</button>':''}
  <div class="act">${r?'<button class="btn danger" type="button" id="rdel">Löschen</button>':''}<button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri">Speichern</button></div>`,()=>{
    const o={eid:e.id,shop:$('f-shop').value.trim(),amount:num($('f-am').value),date:$('f-rd').value,fotos:F,at:r?.at||Date.now()},w=[...B].filter(([k])=>F.includes(k));
    if(!o.amount&&!F.length){toast('Trag einen Betrag ein oder mach ein Foto');return false}
    speicher.fotos(w).then(()=>put('receipts/'+(id||uid()),'set',o),bad)});
  const ph=()=>{$('phs').innerHTML=F.map(f=>`<div><img data-f="${esc(f)}" data-v="${esc(f)}" alt="Foto des Kassenzettels"><button type="button" data-px="${esc(f)}" aria-label="Foto entfernen">×</button></div>`).join('')+'<label class="file" for="more">Foto hinzufügen<input type="file" id="more" accept="image/*" multiple></label>';fill($('phs'));$('more').onchange=async x=>{const n=await take([...x.target.files]);if($('phs')){add(n);ph()}}};ph();
  $('phs').onclick=x=>{const d=x.target.dataset;if(d.px){F=F.filter(f=>f!==d.px);ph()}else if(d.v)look(d.v)};
  if($('rlist'))$('rlist').onclick=async()=>{const L=[];for(const f of r.fotos){const b=await speicher.foto(f);if(b)L.push({id:f,b})}$('dlg').close();setTimeout(()=>scanForm(L,true),0)};
  if(r)$('rdel').onclick=()=>{$('dlg').close();put('receipts/'+id,'del');toast('Kassenzettel gelöscht',()=>put('receipts/'+id,'set',r))};
}
async function look(f){const u=await url(f);if(!u)return toast('Das Foto fehlt auf diesem Gerät');$('vi').className='';$('vi').src=u;$('view').showModal()}
$('vi').onclick=()=>$('vi').classList.toggle('gr');$('vx').onclick=()=>$('view').close();

/* Verschieben: Artikel (auch in andere Abteilungen) und ganze Abteilungen */
for(const wo of['list','evs'])$(wo).addEventListener('pointerdown',x=>{
  const h=x.target.closest('.g');if(!h||drag||x.button)return;x.preventDefault();
  const fe=h.dataset.ge,cat=h.dataset.gc,el=h.closest(griff(h)),y0=x.clientY,t0=el.getBoundingClientRect().top;
  document.body.classList.add('drags');if(cat){document.body.classList.add('catdrag');scrollBy(0,el.getBoundingClientRect().top-t0)}
  const E=[...$(wo).querySelectorAll(fe?`.evw[data-gr="${el.dataset.gr}"]`:cat?'.sec':'.kat,.row')].filter(n=>n.offsetHeight).map(n=>{const r=n.getBoundingClientRect();return{n,top:r.top+scrollY,h:r.height}});
  const i0=E.findIndex(o=>o.n===el),me=E[i0],off=y0-(me.top-scrollY),gap=cat?14:0;let j=i0,cy=y0,raf=0;
  E.forEach(o=>o.n.classList.add(o===me?'up':'mv'));
  const step=()=>{
    const v=fe&&innerWidth>=900?0:cy<150?-(150-cy)/9:cy>innerHeight-140?(cy-innerHeight+140)/9:0;if(v)scrollBy(0,v);
    const top=cy+scrollY-off,c=top+me.h/2;el.style.transform=`translateY(${top-me.top}px)`;
    let k=i0;for(let i=i0+1;i<E.length;i++)if(c>E[i].top+E[i].h/2)k=i;for(let i=i0-1;i>=(cat||fe?0:1);i--)if(c<E[i].top+E[i].h/2)k=i;
    if(k!==j){j=k;E.forEach((o,i)=>{if(o!==me)o.n.style.transform=i>i0&&i<=j?`translateY(${-me.h-gap}px)`:i<i0&&i>=j?`translateY(${me.h+gap}px)`:''})}
    raf=requestAnimationFrame(step)};
  const move=q=>{if(q.pointerId===x.pointerId){cy=q.clientY;q.preventDefault()}};
  const end=q=>{if(q.pointerId!==x.pointerId)return;cancelAnimationFrame(raf);removeEventListener('pointermove',move);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);
    document.body.classList.remove('drags','catdrag');E.forEach(o=>{o.n.classList.remove('up','mv');o.n.style.transform=''});drag=null;
    if(q.type==='pointerup'&&j!==i0){const o=E.map(z=>z.n);o.splice(i0,1);o.splice(j,0,el);fe?saveEvs(o.map(n=>n.dataset.id)):cat?saveCats(o.map(n=>n.dataset.c)):saveItem(h.dataset.g,o,j)}else render();
    if(cat)$('gc-'+cat)?.scrollIntoView({block:'center'})};
  drag=true;addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',end);addEventListener('pointercancel',end);step();
});
const griff=h=>h.dataset.ge?'.evw':h.dataset.gc?'.sec':'.row',saveEvs=l=>many(l.map((id,n)=>['events/'+id,'up',{ord:n+1}]));
document.addEventListener('contextmenu',x=>{if(x.target.closest('.g'))x.preventDefault()});
function saveCats(vis){const all=catOrd(),q=[...vis];put('settings/app','set',{...D.settings.get('app'),cats:all.map(c=>vis.includes(c)?q.shift():c)})}
function saveItem(id,o,j){ // o: Überschriften und Zeilen in neuer Reihenfolge
  let k=j;while(!o[k].classList.contains('kat'))k--;const c=o[k].closest('.sec').dataset.c,row=n=>n?.classList.contains('row')?n.querySelector('.g').dataset.g:null;
  const L=its(shown).filter(i=>catOf(i)===c&&i.id!==id).map(i=>i.id),pr=row(o[j-1]),nx=row(o[j+1]);
  L.splice(pr?L.indexOf(pr)+1:nx?L.indexOf(nx):0,0,id);
  const it=D.items.get(id);many([...L.map((x,n)=>['items/'+x,'up',x===id?{ord:n+1,cat:c}:{ord:n+1}]),...(catOf(it)!==c?lerne(it.name,c):[])]);
}
document.addEventListener('keydown',x=>{ // Pfeiltasten am Griff
  const h=x.target.closest?.('.g'),d=x.key==='ArrowUp'?-1:x.key==='ArrowDown'?1:0;if(!h||!d)return;x.preventDefault();
  const fe=h.dataset.ge,el=h.closest(griff(h)),o=[...$(fe?'evs':'list').querySelectorAll(fe?`.evw[data-gr="${el.dataset.gr}"]`:h.dataset.gc?'.sec':'.kat,.row')],i=o.indexOf(el),j=i+d;if(j<(fe||h.dataset.gc?0:1)||j>=o.length)return;
  o.splice(i,1);o.splice(j,0,el);fe?saveEvs(o.map(n=>n.dataset.id)):h.dataset.gc?saveCats(o.map(n=>n.dataset.c)):saveItem(h.dataset.g,o,j)});

/* Kassenzettel einlesen: Foto -> lesen.js (Texterkennung) -> zettel.js (Artikel) -> Kontrolle -> Liste */
const TEILE=['lesen-det.onnx','lesen-rec.onnx','lesen-zeichen.txt','ort.wasm.min.js','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm'],LAGER='festliste-lesen-1';
let laedt=null;const teile=()=>laedt||(laedt=(async()=>{ // rund 28 MB, einmal laden, danach ohne Internet nutzbar
  if(!self.caches)return true;const c=await caches.open(LAGER);for(const f of TEILE)if(!await c.match(f)){const r=await fetch(f);if(!r.ok)throw new Error(f);await c.put(f,r)}return true})().catch(e=>{laedt=null;throw e}));
let arbeiter=null;const stopp=()=>{arbeiter?.terminate();arbeiter=null};
async function pixel(b){const u=URL.createObjectURL(b),i=new Image;try{i.src=u;await i.decode();const k=Math.min(1,3200/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const g=c.getContext('2d');g.drawImage(i,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height);c.width=0;return{w:d.width,h:d.height,buf:d.data.buffer}}finally{URL.revokeObjectURL(u)}}
const lies=(b,p)=>pixel(b).then(o=>new Promise((res,rej)=>{arbeiter=arbeiter||new Worker('lesen.js');arbeiter.onmessage=({data:d})=>{if('p'in d)p(d.p);else d.zeilen?res(d.zeilen):rej(new Error(d.fehler))};arbeiter.onerror=e=>rej(new Error(e.message||'Texterkennung'));arbeiter.postMessage(o,[o.buf])}));
function scanForm(F=[],alt=false){ // alt: Fotos liegen schon unter Kosten
  sheet('scan',[],`<h2>Liste aus Kassenzettel</h2><div id="s1"><p>Fotografiere den Zettel gerade von oben, gut beleuchtet und möglichst formatfüllend. Lange Zettel gehen auch in mehreren Fotos. Gelesen wird nur auf deinem Gerät.</p>
  <div class="phs" id="phs" style="margin-top:14px"></div><div class="act"><label class="btn file" for="sc">Fotografieren<input type="file" id="sc" accept="image/*" capture="environment"></label><label class="btn file" for="sp">Aus Fotos wählen<input type="file" id="sp" accept="image/*" multiple></label></div>
  <details style="margin-top:18px"><summary class="txt" style="padding:10px 0;cursor:pointer">Stattdessen Text einfügen</summary><p>Tippe ins Feld und wähle „Text scannen“, oder füge Text ein, den du in der Fotos-App vom Zettel kopiert hast.</p><textarea class="fi" id="stx" style="margin-top:8px;min-height:120px!important" aria-label="Text vom Kassenzettel"></textarea></details>
  <div class="act"><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri" id="sgo">Artikel auslesen</button></div></div><div id="s2" hidden></div>`,()=>{los();return false});
  let laeuft=false;const hier=$('s1');
  const ph=()=>{$('phs').innerHTML=F.map(f=>`<div><img data-f="${esc(f.id)}" data-v="${esc(f.id)}" alt="Foto des Kassenzettels"><button type="button" data-px="${esc(f.id)}" aria-label="Foto entfernen">×</button></div>`).join('');fill($('phs'))};ph();
  $('phs').onclick=x=>{const d=x.target.dataset;if(d.px){F=F.filter(f=>f.id!==d.px);ph()}else if(d.v)look(d.v)};
  for(const k of['sc','sp'])$(k).onchange=async x=>{const l=[...x.target.files];x.target.value='';for(const f of l)try{const b=await shrink(f),id='f'+uid();urls.set(id,URL.createObjectURL(b));F.push({id,b,voll:f})}catch{toast('Ein Foto konnte nicht gelesen werden')}if($('phs')&&hier.isConnected)ph()};
  async function los(){
    if(laeuft)return;const tx=$('stx').value.trim();if(!F.length&&!tx)return toast('Mach zuerst ein Foto oder füge Text ein');
    laeuft=true;const da=()=>hier.isConnected&&$('dlg').open;let E;
    try{
      if(!F.length)E=zettel.text(tx);
      else{
        hier.hidden=true;$('s2').hidden=false;$('s2').innerHTML='<div class="wart"><p id="wt">Texterkennung wird vorbereitet …</p><div class="prog"><i id="wp" style="width:0"></i></div></div><div class="act"><button class="btn" type="button" id="fx">Abbrechen</button></div>';
        try{await teile()}catch{throw{netz:1}}if(!da())return;
        let Z=[];E={artikel:[],summe:null,netto:false};
        for(let i=0;i<F.length;i++){$('wt').textContent=F.length>1?`Foto ${i+1} von ${F.length} wird gelesen …`:'Der Kassenzettel wird gelesen …';
          const z=await lies(F[i].voll||F[i].b,p=>{if($('wp'))$('wp').style.width=(i+p)/F.length*100+'%'});if(!da())return;
          const r=zettel.lesen(z);E.artikel.push(...r.artikel);if(r.summe!=null)E.summe=r.summe;E.netto=E.netto||r.netto}
        stopp();
      }
    }catch(e){stopp();if(!da())return;hier.hidden=false;$('s2').hidden=true;laeuft=false;return toast(e?.netz?'Die Texterkennung ist noch nicht auf dem Gerät. Öffne die App einmal mit Internet oder füge Text ein.':'Das Lesen hat nicht geklappt. Versuch es mit einem anderen Foto oder füge Text ein.')}
    laeuft=false;if(!E.artikel.length){hier.hidden=false;$('s2').hidden=true;return toast('Keine Artikel gefunden. Fotografiere näher und gerade von oben.')}
    pruefen(E,F,alt);
  }
}
const mwst=a=>a.mwst?1+a.mwst/100:/^(drink|haus)$/.test(a.cat||guess(a.name))?1.19:1.07;
function pruefen(E,F,alt){
  const e=ev(),da=new Map(its(e.id).map(i=>[i.name.toLowerCase(),i])),vorbei=alt||(!istL(e)&&diff(e)<0),alias=new Map([...D.items.values()].filter(i=>i.roh).map(i=>[i.roh,i]));
  const A=E.artikel.map(a=>{const k=alias.get(a.roh);return{...a,name:k?.name||a.name,cat:k?.cat||a.cat||guess(a.name)}});
  const units=u=>opt({...Object.fromEntries(Object.keys(PL).map(x=>[x,x])),...(PL[u]?{}:{[u]:u})},u);
  $('s2').hidden=false;$('s1').hidden=true;$('dlg').scrollTop=0;
  $('s2').innerHTML=`<p>${A.length} Artikel gefunden. Schau kurz drüber, verbessere Namen und wähle ab, was nicht auf die Liste soll.</p>
  ${F.length?`<div class="act" style="margin-top:8px">${F.map((f,i)=>`<button class="btn" type="button" data-v="${esc(f.id)}">Foto${F.length>1?' '+(i+1):''} ansehen</button>`).join('')}</div>`:''}
  <div id="lz">${A.map((a,i)=>{const d=da.has(a.name.toLowerCase());return `<div class="les ${d&&!vorbei?'aus':''}"><input type="checkbox" id="k-${i}" ${d&&!vorbei?'':'checked'} aria-label="Übernehmen"><input class="nm" id="na-${i}" maxlength="120" value="${esc(a.name)}" aria-label="Artikel"><input class="q" id="q-${i}" inputmode="decimal" value="${String(a.qty).replace('.',',')}" aria-label="Menge"><select id="u-${i}" aria-label="Einheit">${units(a.unit)}</select><input id="pr-${i}" inputmode="decimal" value="${a.price?a.price.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false}):''}" placeholder="Preis" aria-label="Preis je Einheit in Euro">${a.size||d?`<small>${esc([a.size&&'Größe '+a.size,d&&'steht schon auf der Liste'].filter(Boolean).join(', '))}</small>`:''}</div>`}).join('')}</div>
  <div class="f" style="margin-top:14px">
  <label class="c"><input type="checkbox" id="z-ok" ${vorbei?'checked':''}><span>Schon eingekauft<small>Die Artikel werden gleich abgehakt.</small></span></label>
  <label id="z-pl" ${istL(e)?'data-l':''}>Der Einkauf war für so viele Personen<input id="z-p" type="number" inputmode="numeric" min="1" max="999" value="${Math.max(1,Math.round(portions(e)/(e.days||1)))}"></label>
  <label class="c"><input type="checkbox" id="z-n" ${E.netto?'checked':''}><span>Preise sind ohne Mehrwertsteuer<small>Dann kommen 7 % dazu, bei Getränken und Haushalt 19 %.</small></span></label>
  ${F.length&&!alt?`<label class="c"><input type="checkbox" id="z-k" checked><span>Zettel unter Kosten ablegen<small>${E.summe?'Mit dem Betrag '+eur(E.summe):'Den Betrag kannst du dort eintragen'}</small></span></label>`:''}</div>
  <div class="act"><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri" id="zok"></button></div>`;
  const zahlen=()=>{const n=A.filter((_,i)=>$('k-'+i).checked).length;$('zok').textContent=n+' Artikel übernehmen';$('zok').disabled=!n;$('z-pl').hidden=$('z-ok').checked||istL(e)};zahlen();
  $('s2').onchange=x=>{const m=x.target.id.match(/^k-(\d+)$/);if(m)x.target.closest('.les').classList.toggle('aus',!x.target.checked);zahlen()};
  form.go=()=>{
    const kauf=$('z-ok').checked,base=kauf||istL(e)?portions(e):Math.max(1,num($('z-p').value))*(e.days||1),ops=[],neu=new Map;let o=Math.max(0,...its(e.id).map(i=>i.ord||0));
    for(let i=0;i<A.length;i++){if(!$('k-'+i).checked)continue;const a=A[i],name=$('na-'+i).value.trim(),q=num($('q-'+i).value);if(!name||!q){$(name?'q-'+i:'na-'+i).focus();toast(name?'Gib eine Menge über 0 ein':'Gib dem Artikel einen Namen');return false}
      const unit=$('u-'+i).value,p=num($('pr-'+i).value),price=$('z-n').checked?+(p*mwst(a)).toFixed(4):p,key=name.toLowerCase(),v=neu.get(key);
      if(v&&v.unit===unit){v.qty=+(v.qty+q).toFixed(3);if(kauf)v.bought=v.qty;continue}
      const alt=da.get(key);if(alt){ops.push(['items/'+alt.id,'up',kauf?{done:true,bought:q,unit,price,roh:a.roh}:{qty:q,base,unit,price,roh:a.roh}]);continue}
      const x={eid:e.id,name,cat:a.cat,qty:q,base,unit,size:a.size||'',price,fixed:false,note:'',done:kauf,ord:++o,roh:a.roh,...(kauf?{bought:q,left:null,short:false}:{})};neu.set(key,x);ops.push(['items/'+uid(),'set',x])}
    const n=ops.length,ab=$('z-k')?.checked,t=new Date,fertig=()=>many(ops).then(()=>{tab='buy';render();if(!dead)toast(n+' Artikel übernommen')});
    if(ab){ops.push(['receipts/'+uid(),'set',{eid:e.id,shop:'',amount:E.summe||0,date:`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`,fotos:F.map(f=>f.id),at:Date.now()}]);speicher.fotos(F.map(f=>[f.id,f.b])).then(fertig,bad)}else fertig()};
}
$('scan').onclick=()=>scanForm();

/* Produktbild: nur nach Rückfrage, nur der Artikelname geht hinaus */
function imgAsk(name){
  $('dlg').close();sheet('img',[],`<h2>Produktbild ansehen</h2><p>Dafür brauchst du Internet. Google Bilder öffnet sich und erhält nur den Suchbegriff:</p><div class="f" style="margin-top:12px"><label>Suchbegriff<input id="f-q" value="${esc(name)}"></label></div>
  <p id="off" style="margin-top:10px;color:var(--bad)" ${navigator.onLine===false?'':'hidden'}>Gerade besteht keine Internetverbindung.</p>
  <div class="act"><button class="btn" type="button" id="fx">Abbrechen</button><a class="btn pri file" id="go" target="_blank" rel="noopener noreferrer" style="text-decoration:none">Mit Internet verbinden</a></div>`,()=>{$('go').click();return false});
  const l=()=>$('go').href='https://www.google.com/search?udm=2&hl=de&q='+encodeURIComponent($('f-q').value.trim()||name);l();$('f-q').oninput=l;
  $('go').onclick=x=>{if(navigator.onLine===false){x.preventDefault();$('off').hidden=false;return}setTimeout(()=>$('dlg').close(),50)};
}

/* Sicherung */
const b64=b=>new Promise((r,j)=>{const f=new FileReader;f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)});
$('bkOut').onclick=async()=>{
  $('bkOut').disabled=true;try{
    const docs={},fotos={};for(const c of COL)for(const [i,o] of D[c])docs[c+'/'+i]=o;
    for(const r of D.receipts.values())for(const f of r.fotos||[]){const b=await speicher.foto(f);if(b)fotos[f]=await b64(b)}
    const d=new Date,name=`Einkaufsliste-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`,file=new File([JSON.stringify({app:'festliste',v:1,docs,fotos})],name,{type:'application/json'});
    sheet('bk',[],`<h2>Sicherung ist bereit</h2><p>${D.events.size} Feste, ${D.items.size} Artikel und ${Object.keys(fotos).length} Fotos. Speichere die Datei zum Beispiel in „Dateien“ oder schick sie per AirDrop an dein anderes Gerät.</p><div class="act"><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri">Datei sichern</button></div>`,()=>{
      const dl=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)};
      if(navigator.canShare?.({files:[file]}))navigator.share({files:[file]}).catch(e=>{if(e?.name!=='AbortError')dl()});else dl()});
  }catch(e){toast('Die Sicherung konnte nicht erstellt werden')}$('bkOut').disabled=false};
$('bkIn').onchange=async x=>{
  const f=x.target.files[0];x.target.value='';if(!f)return;let j,ids;
  try{j=JSON.parse(await f.text());if(j.app!=='festliste'||!j.docs)throw 0;ids=Object.keys(j.docs).filter(k=>/^[a-z]+\/[a-z0-9-]+$/.test(k)&&COL.includes(k.split('/')[0])&&j.docs[k]&&typeof j.docs[k]==='object'&&!Array.isArray(j.docs[k]))}catch{return toast('Das ist keine Sicherung dieser App')}
  const ev=new Set(ids.filter(k=>k.startsWith('events/')).map(k=>k.slice(7))),same=[...ev].filter(i=>D.events.has(i));
  sheet('imp',[],`<h2>Sicherung einlesen</h2><p>Die Datei enthält ${ev.size} Listen und Feste${ev.size?': '+esc([...ev].map(i=>j.docs['events/'+i].name).join(', ')):''}.</p>${same.length?`<p style="margin-top:10px"><b>Schon auf diesem Gerät: ${esc(same.map(i=>D.events.get(i).name).join(', '))}.</b> Der Stand aus der Datei ersetzt sie.</p>`:''}<div class="act"><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri">Einlesen</button></div>`,()=>{(async()=>{
    try{const ph=[];for(const [k,v] of Object.entries(j.fotos||{}))if(/^f[a-z0-9]+$/.test(k)&&/^data:image\/(jpeg|png|webp);base64,/.test(v)){const t=v.slice(5,v.indexOf(';')),s=atob(v.slice(v.indexOf(',')+1)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);ph.push([k,new Blob([u],{type:t})])}
      await speicher.fotos(ph);const ops=[];for(const c of['items','comments','receipts'])for(const [i,o] of D[c])if(ev.has(o.eid)&&!j.docs[c+'/'+i])ops.push([c+'/'+i,'del']);
      for(const k of ids){let v=j.docs[k];if(k==='settings/app'){const n=Array.isArray(v.eigene)?v.eigene:[];v={...v,gelernt:{...D.settings.get('app')?.gelernt,...v.gelernt},eigene:[...n,...eigene().filter(a=>!n.some(b=>b?.id===a.id))]}}ops.push([k,'set',v])}await many(ops);if(!dead){const E=ids.filter(k=>k.startsWith('events/')).map(k=>istL(j.docs[k])),l=E.filter(Boolean).length,n=E.length-l;if(E.length&&!cur)bereich(n?'feste':'liste');toast('Eingelesen: '+[n?n+(n>1?' Feste':' Fest'):'',l?l+(l>1?' Einkaufslisten':' Einkaufsliste'):''].filter(Boolean).join(' und '))}}catch(e){bad(e)}})()})};

/* Aktionen */
let undo=null,tt=0;
function toast(t,fn){$('toast').hidden=false;try{$('toast').hidePopover();$('toast').showPopover()}catch{}$('toast').firstElementChild.textContent=t;const b=$('toast').lastElementChild;b.hidden=!fn;undo=fn;clearTimeout(tt);tt=setTimeout(toastWeg,fn?7000:3500)}
function toastWeg(){$('toast').hidden=true;try{$('toast').hidePopover()}catch{}undo=null;weg=[]}
$('toast').lastElementChild.onclick=()=>{const f=undo;f?.();toastWeg()};
let weg=[]; // rasch nacheinander Gelöschtes kommt zusammen zurück
function delItem(id){const o=D.items.get(id);if(!o)return;const w=[...weg,[id,o]];put('items/'+id,'del');toast(w.length>1?w.length+' Artikel gelöscht':'Gelöscht: '+o.name,()=>many(w.map(([i,o])=>['items/'+i,'set',o])));weg=w}
function delEvent(id){const zurueck=[['events/'+id,'set',D.events.get(id)]],ops=[['events/'+id,'del']];for(const c of['items','comments','receipts'])for(const [i,o] of D[c])if(o.eid===id){ops.push([c+'/'+i,'del']);zurueck.push([c+'/'+i,'set',o])}
  if(cur===id)open('');many(ops);weg=[];toast('Gelöscht: '+zurueck[0][2].name,()=>many(zurueck))}

/* Nach links wischen */
let wi=null,auf=null,stumm=0;
const zuWisch=()=>{if(auf){auf.classList.remove('offen');auf.firstElementChild.style.transform='';auf=null}};
document.addEventListener('pointerdown',x=>{
  if(auf&&!auf.contains(x.target)){zuWisch();stumm=Date.now()+400}
  const el=x.target.closest('.sw');if(!el||drag||wi||x.button||x.target.closest('.g,.ac')||(edit&&el.classList.contains('evw')))return;
  wi={el,sl:el.firstElementChild,x:x.clientX,y:x.clientY,id:x.pointerId,b:auf===el?-el.lastElementChild.offsetWidth:0,an:false,v:0};
});
document.addEventListener('pointermove',x=>{
  if(!wi||x.pointerId!==wi.id)return;const dx=x.clientX-wi.x,dy=x.clientY-wi.y;
  if(!wi.an){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){wi=null;return}if(Math.abs(dx)<10||(dx>0&&!wi.b))return;wi.an=true;wi.sl.classList.add('zieht');wi.el.classList.add('wisch')}
  wi.v=Math.min(0,wi.b+dx);wi.sl.style.transform=`translateX(${wi.v}px)`;wi.el.classList.toggle('ganz',!!wi.el.dataset.ganz&&-wi.v>wi.el.offsetWidth*.5);
});
function wiEnde(x){
  if(!wi||x.pointerId!==wi.id)return;const w=wi;wi=null;if(!w.an){if(w.b){zuWisch();stumm=Date.now()+400}return}stumm=Date.now()+400;w.sl.classList.remove('zieht');w.el.classList.remove('wisch','ganz');
  const br=w.el.lastElementChild.offsetWidth,id=w.el.dataset.ganz;
  if(!wischt&&w.v<-20){wischt=true;try{localStorage.setItem('fest-wisch','1')}catch{}}
  if(x.type==='pointerup'&&id&&-w.v>w.el.offsetWidth*.5){auf=null;delItem(id)}
  else if(x.type==='pointerup'&&-w.v>br*.45){auf=w.el;w.el.classList.add('offen');w.sl.style.transform=`translateX(${-br}px)`}
  else{w.sl.style.transform='';w.el.classList.remove('offen');auf=null}
}
document.addEventListener('pointerup',wiEnde);document.addEventListener('pointercancel',wiEnde);
document.addEventListener('click',x=>{ // Antippen nach dem Wischen soll nichts auslösen
  if(x.target.closest('.ac')){auf=null;return}if(Date.now()<stumm&&x.isTrusted&&x.detail&&!x.target.closest('#toast')){stumm=0;x.stopPropagation();x.preventDefault()}},true);

/* Abteilungen wählen und anlegen */
const kachel=(c,an,fix)=>`<div><button type="button" class="k" style="--k:${FARBE[c]}" data-kw="${c}" aria-pressed="${an}" ${fix?'disabled':''}>${esc(CATS[c])}</button>${c[0]==='x'&&!fix?`<button type="button" class="kx" data-kdel="${c}" aria-label="${esc(CATS[c])} ganz löschen">×</button>`:''}</div>`;
function katWahl(el,wahl,fix=new Set){ // el: Behälter im Formular, wahl: Set der gewählten
  const mal=()=>{el.innerHTML=`<div class="kw">${catOrd().map(c=>kachel(c,wahl.has(c)||fix.has(c),fix.has(c))).join('')}</div><div class="neuk" style="margin-top:10px"><input class="fi" id="kn" maxlength="40" placeholder="Eigene Abteilung" aria-label="Name der eigenen Abteilung" autocomplete="off"><select class="fi" id="kb" aria-label="Bild">${FEST.map(c=>`<option value="${c}" ${c==='sonst'?'selected':''}>Bild: ${esc(CATS[c])}</option>`).join('')}</select><button type="button" class="btn" id="kneu">Anlegen</button></div>`};mal();
  const neu=()=>{const name=$('kn').value.trim();if(!name)return $('kn').focus();const da=Object.keys(CATS).find(c=>CATS[c].toLowerCase()===name.toLowerCase());if(da)wahl.add(da);else{const id='x'+uid(),s=D.settings.get('app')||{};put('settings/app','set',{...s,eigene:[...eigene(),{id,name,bild:$('kb').value}]});wahl.add(id)}mal()};
  el.onclick=x=>{const b=x.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.kw){wahl.has(d.kw)?wahl.delete(d.kw):wahl.add(d.kw);b.setAttribute('aria-pressed',wahl.has(d.kw))}
    else if(d.kdel){if(!d.ok){d.ok=1;b.textContent='Löschen?';return}const s=D.settings.get('app');put('settings/app','set',{...s,eigene:eigene().filter(k=>k.id!==d.kdel)});wahl.delete(d.kdel);mal()}
    else if(b.id==='kneu')neu()};
  el.onkeydown=x=>{if(x.key==='Enter'&&x.target.id==='kn'){x.preventDefault();neu()}};
}
function katSheet(){const e=ev(),L=its(e.id),fix=new Set(L.map(catOf)),wahl=new Set((e.cats||[]).filter(c=>c in CATS&&!fix.has(c)));
  sheet('kat',[],`<h2>Abteilungen hinzufügen</h2><div id="kwahl"></div><div class="act"><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri">Übernehmen</button></div>`,()=>{if($('kn').value.trim())$('kneu').click();const alt=(e.cats||[]).filter(c=>fix.has(c));put('events/'+e.id,'up',{cats:[...alt,...[...wahl].filter(c=>c in CATS)]})});katWahl($('kwahl'),wahl,fix)}

/* Einkaufsliste aus Text, Diktat oder Foto */
function eintragen(eid,L,vor=[]){ // L: [{name,qty,unit,size,price}] -> Artikel anlegen, Doppelte zusammenfassen
  const neu=new Map(vor.filter(o=>o[0].startsWith('items/')).map(o=>[o[2].name.toLowerCase(),o])),da=new Map(its(eid).map(i=>[i.name.toLowerCase(),i])),e=vor.find(o=>o[0]==='events/'+eid)?.[2]||D.events.get(eid),ops=[...vor],weg=[];let ord=Math.max(0,...its(eid).map(i=>i.ord||0)),n=0,schon=0;
  for(const a of L){const k=a.name.toLowerCase();if(da.has(k)||neu.has(k)){schon++;continue}
    const b=known(a.name),id=uid(),gl=b&&(!a.unit||a.unit===b.unit),use=a.qty==null&&b&&!istL(e)&&!istL(D.events.get(b.eid)),o=['items/'+id,'set',{eid,name:b?.name||a.name,cat:(b&&catOf(b))||a.cat||guess(a.name),qty:use?b.qty:a.qty??1,base:use?b.base:portions(e),unit:a.unit||b?.unit||'Stück',size:a.size||(gl?b.size||'':''),price:a.price||(gl?b.price||0:0),fixed:!!(b?.fixed&&!istL(e)),note:'',done:false,ord:++ord}];neu.set(k,o);ops.push(o);weg.push(['items/'+id,'del']);n++}
  many(ops);if(n||schon)toast(n+' Artikel hinzugefügt'+(schon?', '+schon+' stand'+(schon>1?'en':'')+' schon da':''),n&&!vor.length?()=>many(weg):null);return n}
const heute=()=>new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
/* Diktieren: Mikrofon -> mikro.js -> hoeren.js (Spracherkennung auf dem Gerät) -> sortieren.diktat (Hörfehler) */
const OHREN=['hoeren-zeichen.txt','hoeren-dec.onnx','hoeren-join.onnx','hoeren-enc.onnx'],OLAGER='festliste-hoeren-1',OGR=71051469;
let ohr=null,diktat=null,ohrOk=false;ohrDa0();function ohrDa0(){setTimeout(()=>ohrDa().then(d=>ohrOk=d,()=>{}),300)}
const ohrDa=async()=>{if(!self.caches)return true;const c=await caches.open(OLAGER);for(const f of OHREN)if(!await c.match(f))return false;return true};
async function ohrLaden(p){try{await teile();const c=await caches.open(OLAGER);let n=0;for(const f of OHREN){if(await c.match(f))continue;const r=await fetch(f);if(!r.ok)throw 0;const l=r.body.getReader(),T=[];for(;;){const{done,value}=await l.read();if(done)break;T.push(value);n+=value.length;p(Math.min(1,n/OGR))}await c.put(f,new Response(new Blob(T)))}navigator.storage?.persist?.().catch(()=>{})}catch{throw{netz:1}}}
function diktieren(zeig,fertig){ // zeig(text) laufend; fertig(text|null, fehler) einmal am Ende. Muss direkt im Tippen aufgerufen werden.
  stopp();let ctx,strom,kn,aus=false,zu=false,txt='',uhr;const AC=self.AudioContext||self.webkitAudioContext;
  const still=()=>{strom?.getTracks().forEach(t=>t.stop());strom=null;ctx?.close().catch(()=>{});ctx=null};
  const schluss=(t,f)=>{if(zu)return;zu=true;clearTimeout(uhr);still();if(diktat===ich)diktat=null;if(f){ohr?.terminate();ohr=null}fertig(t,f);wart()};
  let wart;const vorbei=new Promise(r=>wart=r);
  const ich={vorbei,ende(){if(aus||zu)return vorbei;aus=true;if(!kn){schluss(txt);return vorbei}let ab=false;const n=()=>{if(!ab){ab=true;still();ohr?.postMessage(null)}};ich.letzt=n;kn.port.postMessage(0);setTimeout(n,600);uhr=setTimeout(()=>schluss(txt,txt?null:{lang:1}),60000);return vorbei},weg(){aus=true;zu=true;clearTimeout(uhr);still();diktat=null;wart()}};
  diktat=ich;
  (async()=>{try{
    if(!AC||!navigator.mediaDevices?.getUserMedia||!self.AudioWorkletNode)throw{alt:1};
    ctx=new AC;ctx.resume();const s=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,autoGainControl:true,noiseSuppression:true,echoCancellation:false}});if(zu||aus){s.getTracks().forEach(t=>t.stop());return schluss(txt)}
    strom=s;s.getTracks()[0].onended=()=>ich.ende();await ctx.audioWorklet.addModule('mikro.js');if(ctx.state!=='running')await ctx.resume();if(zu||aus)return still(),schluss(txt);
    ohr=ohr||new Worker('hoeren.js');ohr.onmessage=({data:d})=>{if(zu)return;if('text'in d)zeig(txt=d.text);else if('ende'in d)schluss(d.ende);else if(d.fehler)schluss(txt,{lesen:d.fehler})};ohr.onerror=e=>schluss(txt,{lesen:e.message||1});
    ohr.postMessage({rate:ctx.sampleRate});kn=new AudioWorkletNode(ctx,'mikro',{numberOfOutputs:1});
    kn.port.onmessage=({data:d})=>{if(zu)return;if(d===null)ich.letzt?.();else if(ctx){ohr?.postMessage(d);let m=0;for(const v of d)m+=v*v;zeig(null,Math.min(1,Math.sqrt(m/d.length)*8))}};
    ctx.createMediaStreamSource(s).connect(kn);kn.connect(ctx.destination);ctx.onstatechange=()=>{if(ctx&&ctx.state!=='running')ich.ende()};zeig('')
  }catch(e){schluss(txt,e)}})();
  return ich}
function listForm(eid='',sprich=false){
  const pr=new Map;
  sheet('liste',[eid],`<h2>${eid?'Artikel hinzufügen':'Neue Einkaufsliste'}</h2><div class="ein">${eid?'':`<label style="font-size:14px;font-weight:600">Name<input class="fi" id="ln" maxlength="80" placeholder="${esc(heute())}" autocomplete="off" style="margin:4px 0 12px;font-weight:400"></label>`}
  <label for="lt" style="font-size:14px;font-weight:600">Was brauchst du?</label><textarea class="fi" id="lt" maxlength="8000" style="margin-top:4px" placeholder="2 Liter Milch, Brot, 500 g Hackfleisch und Bananen"></textarea>
  <div id="lh" class="hoer" role="status" hidden></div>
  <div class="wart" id="lw" hidden><p id="lwt"></p><div class="prog"><i id="lwp" style="width:0"></i></div></div>
  <div class="act" id="lk"><button class="btn" type="button" id="ld">${MIK}Diktieren</button><label class="btn file" for="lc">${FOTO}Fotografieren<input type="file" id="lc" accept="image/*" capture="environment"></label><label class="btn file" for="lp">Aus Fotos wählen<input type="file" id="lp" accept="image/*" multiple></label></div>
  <div class="vor" id="lv" aria-live="polite"></div></div>
  <div class="act"><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri" id="lgo"></button></div>`,()=>{
    if(diktat){beenden().then(()=>{if(lesen().length&&$('dlg').open)$('lgo').click()});return false}
    const L=lesen();if(!L.length){toast('Schreib, diktiere oder fotografiere zuerst etwas');$('lt').focus();return false}
    if(eid)return void eintragen(eid,L);
    const id=uid(),t=new Date;eintragen(id,L,[['events/'+id,'set',{typ:'liste',type:'Einkaufsliste',name:$('ln').value.trim()||heute(),date:`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`,adults:1,kids:0,days:1,note:'',at:Date.now()}]]);open(id,'buy');scrollTo(0,0)});
  const feld=$('lt'),lesen=()=>sortieren.liste(feld.value,ALIAS).map(a=>{const p=pr.get(a.name.toLowerCase());return p?{...a,...p}:a});
  const mal=()=>{const L=lesen().map(a=>{const b=known(a.name);return{...a,cat:(b&&catOf(b))||a.cat||guess(a.name)}});
    $('lv').innerHTML=byCat(L).map(([c,l])=>`<h3 style="--k:${FARBE[c]}">${esc(CATS[c])}</h3>`+l.map(a=>`<p>${a.qty!=null||a.unit?`<b>${esc(am(a.qty??1,a.unit||'Stück'))}</b> `:''}${esc(a.name)}${a.size?` <span class="st">${esc(a.size)}</span>`:''}</p>`).join('')).join('');
    $('lgo').textContent=L.length?(eid?L.length+' Artikel hinzufügen':'Liste mit '+L.length+' Artikeln erstellen').replace('1 Artikeln','1 Artikel'):eid?'Hinzufügen':'Liste erstellen'};mal();feld.oninput=mal;
  /* Diktat: einmal tippen startet, noch einmal tippen beendet */
  const da0=()=>feld.isConnected&&$('dlg').open,sagt=(h,b)=>{$('lh').hidden=!h;$('lh').innerHTML=h?`<p>${h}</p>${b||''}`:''},knopf=(an,t)=>{const b=$('ld');b.setAttribute('aria-pressed',an);b.innerHTML=MIK+t;b.style.removeProperty('--laut')};
  const NOT=' Du kannst auch das Mikrofon auf deiner Tastatur nehmen.';
  const start=()=>{const alt=feld.value.trim(),eigen=[...new Set([...D.items.values()].map(i=>i.name))],setz=t=>{const n=sortieren.diktat(t,eigen).trim();feld.value=alt+(alt&&n?/[,;]$/.test(alt)?' ':'\n':'')+n;feld.scrollTop=feld.scrollHeight;mal()};
    feld.readOnly=true;knopf(true,'Fertig');sagt('Einen Moment …');
    diktieren((t,l)=>{if(!da0())return;if(l!=null)return $('ld').style.setProperty('--laut',l.toFixed(2));if(t)setz(t);if($('ld').getAttribute('aria-pressed')==='true'&&!$('ld').disabled)sagt('Ich höre zu. Sprich zum Beispiel: „Zwei Liter Milch, Butter und sechs Eier.“ Zum Beenden noch einmal tippen.')},(t,f)=>{if(!da0())return;feld.readOnly=false;$('ld').disabled=false;knopf(false,'Diktieren');if(t)setz(t);
      if(f)sagt(f.name==='NotAllowedError'||f.name==='SecurityError'?'Das Mikrofon ist für diese App gesperrt. Erlaube es, wenn das Gerät fragt, oder in den Einstellungen des Geräts.'+NOT:f.name==='NotFoundError'?'Es wurde kein Mikrofon gefunden.':f.alt?'Dieses Gerät kann hier nicht direkt diktieren.'+NOT:'Das Diktieren hat nicht geklappt. Versuch es noch einmal.'+NOT);
      else sagt(t?'Schau kurz drüber. Falsch Gehörtes kannst du oben verbessern.':'Ich habe nichts verstanden. Tippe noch einmal auf „Diktieren“ und sprich näher am Gerät.')})};
  const beenden=()=>{if(!diktat)return Promise.resolve();$('ld').disabled=true;knopf(false,'Wird fertig …');sagt('Der Rest wird noch geschrieben …');return diktat.ende()};
  const frag=()=>{sagt('Damit das Diktieren ohne Internet klappt, lädt die App einmalig 71 MB, am besten im WLAN. Deine Stimme bleibt auf dem Gerät.','<button class="btn pri" type="button" id="lohr">Jetzt laden</button>');
    $('lohr').onclick=async()=>{sagt('Spracherkennung wird geladen …','<div class="prog"><i id="lop" style="width:0"></i></div>');$('ld').disabled=true;try{await ohrLaden(p=>{if($('lop'))$('lop').style.width=p*100+'%'});ohrOk=true;if(da0())sagt('Fertig. Tippe jetzt auf „Diktieren“ und sprich.')}catch{if(da0())sagt('Das Laden hat nicht geklappt. Prüfe die Internetverbindung und versuch es noch einmal.'+NOT)}if(da0())$('ld').disabled=false}};
  $('ld').onclick=()=>{if(diktat)beenden();else if(ohrOk)start();else ohrDa().then(d=>{ohrOk=d;if(!da0())return;d?start():frag()},frag)};
  if(sprich){feld.blur();$('ld').click()}
  const foto=async x=>{const F=[...x.target.files];x.target.value='';if(!F.length)return;await beenden();ohr?.terminate();ohr=null;sagt('');const da=()=>feld.isConnected&&$('dlg').open;$('lk').hidden=true;$('lw').hidden=false;$('lgo').disabled=true;$('lwt').textContent='Texterkennung wird vorbereitet …';$('lwp').style.width=0;let n=0;
    try{try{await teile()}catch{throw{netz:1}}
      for(let i=0;i<F.length;i++){if(!da())return stopp();$('lwt').textContent=F.length>1?`Foto ${i+1} von ${F.length} wird gelesen …`:'Das Foto wird gelesen …';
        const z=await lies(F[i],p=>{if($('lwp'))$('lwp').style.width=(i+p)/F.length*100+'%'});if(!da())return;
        const zl=zettel.lesen(z),b=zl.artikel;let t;if(b.filter(a=>a.price).length>1){t=b.map(a=>{pr.set(a.name.toLowerCase(),{price:zl.netto?+(a.price*mwst(a)).toFixed(4):a.price,cat:a.cat,size:a.size,name:a.name,qty:a.qty,unit:a.unit});return a.name})}
        else t=z.map(r=>r.map(c=>c.t.trim()).join(' ').trim()).filter(t=>/\p{L}{2}/u.test(t));
        n+=t.length;if(t.length){feld.value=(feld.value.trim()?feld.value.trim()+'\n':'')+t.join('\n');mal()}}
      stopp();toast(n?'Schau kurz drüber und verbessere, was falsch gelesen wurde':'Auf dem Foto war kein Text zu erkennen');
    }catch(e){stopp();if(da())toast(e?.netz?'Die Texterkennung ist noch nicht auf dem Gerät. Öffne die App einmal mit Internet.':'Das Lesen hat nicht geklappt. Versuch es mit einem anderen Foto.')}
    if(da()){$('lk').hidden=false;$('lw').hidden=true;$('lgo').disabled=false}};
  $('lc').onchange=$('lp').onchange=foto;
}
function nameForm(id){const e=D.events.get(id);sheet('name',[id],`<h2>Liste bearbeiten</h2><div class="f"><label>Name<input id="f-ln" required maxlength="80" value="${esc(e.name)}"></label><label>Notiz<textarea id="f-lo" maxlength="500">${esc(e.note)}</textarea></label></div><div class="act"><button class="btn danger" type="button" id="ldel">Löschen</button><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri">Speichern</button></div>`,()=>{put('events/'+id,'up',{name:$('f-ln').value.trim()||e.name,note:$('f-lo').value.trim()})});$('ldel').onclick=()=>{$('dlg').close();delEvent(id)}}
function kopie(von){const id=uid(),e=D.events.get(von),t=new Date,ops=[['events/'+id,'set',{...e,name:heute(),at:Date.now(),ord:null,total:null,split:null,date:`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`}]];
  for(const {id:_,done,bought,left,short,...i} of its(von))ops.push(['items/'+uid(),'set',{...i,eid:id,done:false}]);many(ops);open(id,'buy');scrollTo(0,0);toast('Liste kopiert, alles wieder offen')}

/* + in einer Abteilung: Schnellmenü mit bekannten und üblichen Artikeln */
const UEBLICH={obst:'Äpfel|Bananen|Trauben|Zitronen|Kartoffeln|Zwiebeln|Knoblauch|Tomaten|Salatgurke|Paprika|Champignons|Blattsalat|Karotten',fleisch:'Kochschinken|Salami|Bacon|Bratwürste|Hackfleisch|Hähnchenbrust|Steaks|Schinkenwürfel|Aufschnitt',kuehl:'Butter|Raclette-Käse|Mozzarella|Milch|Sahne|Eier|Joghurt|Frischkäse|Kräuterquark|Schmand',tk:'Garnelen|Lachsfilet|Pommes|Pizza|Eiswürfel|Speiseeis|Gemüse|Beeren',brot:'Baguette|Semmeln|Brezen|Toastbrot|Bauernbrot|Kuchen|Mehl|Hefe',vorrat:'Ketchup|Senf|Mayonnaise|Grillsoße|Nudeln|Reis|Mais|Bohnen|Essiggurken|Öl|Essig|Salz|Pfeffer',snack:'Chips|Salzstangen|Erdnüsse|Schokolade|Gummibärchen|Kekse|Popcorn',drink:'Mineralwasser|Apfelsaft|Orangensaft|Cola|Limonade|Bier|Alkoholfreies Bier|Wein|Sekt|Kaffee',haus:'Servietten|Pappteller|Becher|Besteck|Müllbeutel|Alufolie|Küchenrolle|Kerzen|Luftballons|Grillkohle',sonst:'Eiswürfelbeutel|Geschenkpapier|Batterien|Feuerzeug|Pflaster'};
function addSheet(c){
  const kl=s=>s.toLowerCase(),da=()=>new Map(its(shown).map(i=>[kl(i.name),i.id])),start=da(),neu=new Map;
  const V=[...new Map([...[...D.items.values()].filter(i=>catOf(i)===c).sort((a,b)=>(b.ord||0)-(a.ord||0)).map(i=>i.name),...(UEBLICH[c]||'').split('|')].filter(Boolean).map(n=>[kl(n),n])).values()].filter(n=>!start.has(kl(n))).slice(0,30);
  sheet('add',[c],`<h2>${esc(CATS[c])}</h2><div class="schnell"><input class="fi" id="aq" placeholder="z. B. 3 Baguette" aria-label="Artikel" autocomplete="off" enterkeyhint="done"><button class="btn pri">Hinzufügen</button></div><div class="vs" id="vs"></div><div class="act"><button class="btn" type="button" id="fx" style="flex:1">Fertig</button></div>`,()=>{const t=$('aq').value.trim();if(t){const n=addItem(t,c);if(n){neu.set(kl(n.name),n.id);if(!V.some(v=>kl(v)===kl(n.name)))V.unshift(n.name)}$('aq').value='';mal()}$('aq').focus();return false});
  const mal=()=>{const f=kl(parse($('aq').value).name),l=da();$('vs').innerHTML=V.map((n,i)=>!f||kl(n).includes(f)?`<button type="button" data-vi="${i}" aria-pressed="${l.has(kl(n))}">${esc(n)}</button>`:'').join('')};mal();$('aq').oninput=mal;
  $('vs').onclick=x=>{const b=x.target.closest('button');if(!b)return;const n=V[b.dataset.vi],id=da().get(kl(n));if(id)put('items/'+id,'del');else{const q=parse($('aq').value).qty;addItem((q?nf(q)+' ':'')+n,c)}$('aq').value='';mal()};
}

const ev=()=>({id:shown,...D.events.get(shown)}),strip=({id,...o})=>o;
document.addEventListener('click',x=>{
  const b=x.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.art)bereich(d.art);
  else if(d.ev){const past=diff(D.events.get(d.ev))<0;$('find').value='';open(d.ev,past?'rest':'buy');scrollTo(0,0)}
  else if(d.tab){tab=d.tab;render()}
  else if(d.ck){const i=D.items.get(d.ck),e=ev();put('items/'+d.ck,'up',got(i,e)?{done:false,bought:null,left:null,short:false}:{done:true,bought:need(i,e)})}
  else if(d.ed)itemForm(d.ed);
  else if(d.qs){const i=D.items.get(d.qs),e=ev(),v=schritt(need(i,e),i.unit,+d.d);put('items/'+d.qs,'up',{qty:v,base:portions(e)})}
  else if(d.del)delItem(d.del);
  else if(d.pl)addSheet(d.pl);
  else if(d.kweg){const e=ev();put('events/'+e.id,'up',{cats:(e.cats||[]).filter(c=>c!==d.kweg)})}
  else if(b.id==='addKat')katSheet();
  else if(d.ee)eventForm(d.ee);
  else if(d.ec)eventForm('',d.ec);
  else if(d.ex)delEvent(d.ex);
  else if(b.id==='nachDat')many(evList().filter(e=>e.ord!=null&&istL(e)===(art!=='feste'&&!$('hzL').hidden)).map(e=>['events/'+e.id,'up',{ord:null}]));
  else if(d.zu){const k=shown+d.zu;zu.has(k)?zu.delete(k):zu.add(k);saveZu()}
  else if(d.v)look(d.v);
  else if(d.re)recForm(d.re);
  else if(d.sp)setSplit(num($('n-split').value)+ +d.sp);
  else if(d.n&&d.d){const e=ev(),v=Math.max(d.n==='days'?1:0,Math.min(999,(+e[d.n]||0)+ +d.d));if(d.n==='adults'&&v+(e.kids||0)<1)return;put('events/'+e.id,'up',{[d.n]:v})}
  else if(d.l){const i=D.items.get(d.l),s=/^(g|ml)$/.test(i.unit)?50:loose(i.unit)?.1:.5;let v=i.left==null?(d.d>0?s:0):+(i.left+s*d.d).toFixed(2);v=Math.max(0,Math.min(i.bought||0,v));put('items/'+d.l,'up',{left:v,short:v>0?false:!!i.short})}
  else if(d.short){const i=D.items.get(d.short);put('items/'+d.short,'up',{short:!i.short,left:i.short?i.left??null:0})}
  else if(d.cdel){const c=D.comments.get(d.cdel);put('comments/'+d.cdel,'del');toast('Kommentar gelöscht',()=>put('comments/'+d.cdel,'set',c))}
  else if(d.sug)addItem(d.sug);
  else if(b.id==='nextEv')eventForm('',shown);
});
$('edEv').onclick=()=>{edit=!edit;render()};
$('back').onclick=()=>open('');
$('newLi').onclick=()=>listForm();$('newMik').innerHTML=$('qMik').innerHTML=MIK;$('newMik').onclick=()=>listForm('',true);$('qMik').onclick=()=>listForm(shown,true);$('viele').onclick=()=>listForm(shown);
$('newEv').onclick=()=>eventForm('');
$('editEv').onclick=()=>eventForm(shown);
$('hide').onclick=()=>{hide=!hide;try{localStorage.setItem('fest-hide',hide?'1':'0')}catch{}render()};
$('find').oninput=()=>render();
function saveZu(){try{localStorage.setItem('fest-zu',JSON.stringify([...zu]))}catch{}render()}
$('fold').onclick=()=>{const c=byCat(its(shown)).map(x=>shown+x[0]),all=c.every(k=>zu.has(k));c.forEach(k=>all?zu.delete(k):zu.add(k));saveZu()};
$('steps').addEventListener('change',x=>{const k=x.target.dataset.n,e=ev();let v=Math.min(999,Math.round(num(x.target.value)));if(k==='days'||(k==='adults'&&!e.kids))v=Math.max(1,v);x.target.value=v;put('events/'+e.id,'up',{[k]:v})});
$('copy').onclick=async()=>{const e=ev(),L=its(e.id).filter(i=>!got(i,e));
  const t=e.name+(istL(e)?'':' ('+people(e)+')')+'\n'+byCat(L).map(([c,a])=>'\n'+CATS[c]+'\n'+a.map(i=>'- '+am(i.done?+(need(i,e)-i.bought).toFixed(3):need(i,e),i.unit)+' '+i.name+(i.size?' ('+i.size+')':'')+(i.note?' – '+i.note:'')).join('\n')).join('\n');
  try{await navigator.clipboard.writeText(t);toast(L.length+' offene Artikel kopiert')}catch{toast('Kopieren wurde vom Browser blockiert')}};
$('cmf').onsubmit=x=>{x.preventDefault();const t=$('cm').value.trim();if(!t)return;$('cm').value='';put('comments/'+uid(),'set',{eid:shown,text:t,at:Date.now()})};

function parse(s){s=s.trim();let m=s.match(/^(\d+(?:[.,]\d+)?)\s*([a-zäöüß×]+)?\.?\s+(.+)$/i)||s.match(/^(\d+(?:[.,]\d+)?)()\s*(.+)$/);
  if(!m||!num(m[1]))return{name:s,qty:null,unit:''};const u=ALIAS[(m[2]||'').toLowerCase().replace('×','x')];
  return{qty:num(m[1]),unit:u||'',name:(u||!m[2]?'':m[2]+' ')+m[3]}}
const known=n=>[...D.items.values()].filter(i=>i.name.toLowerCase()===n.toLowerCase()).pop();
// Abteilung: erst was du selbst umsortiert hast, dann eigene Abteilungen, dann das Wörterbuch
function guess(n){const k=n.trim().toLowerCase(),g=D.settings.get('app')?.gelernt?.[k];if(g&&g in CATS)return g;const w=eigene().find(c=>c.name.length>3&&k.split(/[\s-]+/).some(t=>t.startsWith(c.name.toLowerCase())));return w?w.id:sortieren.gruppe(n)}
const lerne=(n,c)=>{const s=D.settings.get('app')||{},k=n.trim().toLowerCase();if(guess(n)===c)return[];const g=Object.entries(s.gelernt||{}).filter(x=>x[0]!==k).slice(-499);return[['settings/app','set',{...s,gelernt:Object.fromEntries([...g,[k,c]])}]]};
function addItem(s,cat){
  const p=parse(s);if(!p.name)return;const e=ev(),k=known(p.name),dup=its(e.id).find(i=>i.name.toLowerCase()===p.name.toLowerCase());
  $('qa').value='';sug();if(dup){toast('Steht schon auf der Liste');if(!cat)itemForm(dup.id);return}
  const id=uid(),same=k&&(!p.unit||p.unit===k.unit),use=p.qty==null&&k&&!istL(e)&&!istL(D.events.get(k.eid));
  put('items/'+id,'set',{eid:e.id,name:k?.name||p.name,cat:cat||(k&&catOf(k))||guess(p.name),qty:use?k.qty:p.qty??1,base:use?k.base:portions(e),unit:p.unit||k?.unit||'Stück',size:same?k.size||'':'',price:same?k.price||0:0,fixed:!!k?.fixed,note:'',done:false,ord:Date.now()});
  if(!cat)toast('Hinzugefügt: '+(k?.name||p.name),()=>put('items/'+id,'del'));
  return{id,name:k?.name||p.name};
}
$('qf').onsubmit=x=>{x.preventDefault();const t=$('qa').value,L=sortieren.liste(t,ALIAS);if(L.length>1){$('qa').value='';sug();eintragen(shown,L)}else addItem(t)};
function sug(){const p=parse($('qa').value),q=p.name.toLowerCase();let o=[];if(q.length>1){const have=new Set(its(shown).map(i=>i.name.toLowerCase()));o=[...new Set([...D.items.values()].map(i=>i.name))].filter(n=>n.toLowerCase().includes(q)&&!have.has(n.toLowerCase())).slice(0,6)}
  $('sug').innerHTML=o.map(n=>`<button type="button" data-sug="${esc((p.qty!=null?nf(p.qty)+' '+(p.unit||'')+' ':'').replace('  ',' ')+n)}">${esc(n)}</button>`).join('')}
$('qa').oninput=sug;

/* Formulare */
let form=null;const opt=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`).join('');
const sheet=(kind,args,h,go)=>{form={kind,args,go};$('df').innerHTML=h;$('dlg').showModal();$('dlg').scrollTop=0};
$('df').onsubmit=x=>{x.preventDefault();if(form.go()!==false)$('dlg').close()};
$('dlg').onclose=()=>{if(!$('dlg').open){form=null;stopp();diktat?.weg();ohr?.terminate();ohr=null}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)diktat?.ende()});
$('dlg').onclick=x=>{if(x.target===$('dlg')||x.target.id==='fx')$('dlg').close()};
function itemForm(id){
  const i=D.items.get(id),e=ev();if(!i)return;const n=need(i,e),pr=i.price?nf(i.price):'';
  sheet('item',[id],`<h2>Artikel bearbeiten</h2><div class="f">
  <label>Artikel<input id="f-name" required maxlength="120" value="${esc(i.name)}"></label>
  <button class="btn" type="button" id="fimg" style="grid-column:span 6">Produktbild im Internet ansehen</button>
  <label class="t">Menge<input id="f-qty" inputmode="decimal" value="${nf(n)}"></label>
  <label class="t">Einheit<select id="f-unit">${opt({...Object.fromEntries(Object.keys(PL).map(u=>[u,u])),...(PL[i.unit]?{}:{[i.unit]:i.unit})},i.unit)}</select></label>
  <label class="t">Größe<input id="f-size" maxlength="40" value="${esc(i.size)}" placeholder="500 g"></label>
  <label>Kommentar<textarea id="f-note" maxlength="1000" placeholder="Zum Beispiel: nur die milde Sorte">${esc(i.note)}</textarea></label>
  <label class="h">Abteilung<select id="f-cat">${opt(CATS,i.cat)}</select></label>
  <label class="h">Preis je Einheit in €<input id="f-price" inputmode="decimal" value="${pr}"></label>
  <label class="c" ${istL(e)?'hidden':''}><input type="checkbox" id="f-scale" ${i.fixed?'':'checked'}><span>Menge an Personenzahl anpassen<small>Die Menge oben gilt für ${esc(people(e))}.</small></span></label></div>
  <div class="act"><button class="btn danger" type="button" id="fdel">Löschen</button><button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri">Speichern</button></div>`,()=>{
    const q=num($('f-qty').value),name=$('f-name').value.trim();if(!name)return false;if(!q){$('f-qty').focus();toast('Gib eine Menge über 0 ein');return false}
    const u=$('f-unit').value,fixed=!$('f-scale').checked,o={name,unit:u,size:$('f-size').value.trim(),note:$('f-note').value.trim(),cat:$('f-cat').value,fixed};
    if($('f-price').value!==pr)o.price=num($('f-price').value);
    if($('f-qty').value!==nf(n)||u!==i.unit||fixed!==!!i.fixed){o.qty=q;o.base=portions(e);if(i.done)o.bought=q}
    many([['items/'+id,'up',o],...(o.cat!==i.cat?lerne(name,o.cat):[])])});
  $('fimg').onclick=()=>imgAsk($('f-name').value.trim()||i.name);
  $('fdel').onclick=()=>{$('dlg').close();delItem(id)};
}
function eventForm(id,from){
  if(id&&istL(D.events.get(id)))return nameForm(id);if(from&&istL(D.events.get(from)))return kopie(from);
  const wahl=new Set,e=id?D.events.get(id):null,src=from&&D.events.get(from),pad=n=>String(n).padStart(2,'0'),t=new Date,evs=evList().filter(x=>!istL(x)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const y=o=>o.name+(day(o.date)&&!String(o.name).includes(day(o.date).getFullYear())?' '+day(o.date).getFullYear():'');
  const v=e||{name:'',type:src?.type||'Geburtstag',adults:src?.adults??10,kids:src?.kids||0,days:src?.days||1,date:`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`,note:''};
  sheet('event',[id,from],`<h2>${e?'Fest bearbeiten':'Neues Fest planen'}</h2><div class="f">
  <label class="h">Anlass<select id="f-type">${opt(Object.fromEntries([...new Set([...TYPES,v.type])].map(x=>[x,x])),v.type)}</select></label>
  <label class="h">Datum<input id="f-date" type="date" required value="${esc(v.date)}"></label>
  <label>Name<input id="f-ename" maxlength="80" value="${esc(v.name)}" placeholder="Leer lassen für Anlass und Jahr"></label>
  <label class="t">Erwachsene<input id="f-ad" type="number" inputmode="numeric" min="0" max="999" value="${+v.adults||0}"></label>
  <label class="t">Kinder<input id="f-ki" type="number" inputmode="numeric" min="0" max="999" value="${+v.kids||0}"></label>
  <label class="t">Tage<input id="f-da" type="number" inputmode="numeric" min="1" max="60" value="${+v.days||1}"></label>
  <p style="grid-column:span 6;color:var(--soft);font-size:14px">Ein Kind zählt wie ein halber Erwachsener. Mehrere Tage vervielfachen die Mengen.</p>
  ${e?`<label>Notiz<textarea id="f-en" maxlength="500">${esc(v.note)}</textarea></label>`:`<label>Einkaufsliste übernehmen von<select id="f-src"><option value="">Leere Liste</option><option value="zettel!">Kassenzettel einlesen</option>${evs.map(x=>`<option value="${esc(x.id)}" ${x.id===from?'selected':''}>${esc(y(x))}</option>`).join('')}</select></label>
  <label class="c"><input type="checkbox" id="f-rest" checked><span>Reste berücksichtigen<small>Weniger von dem, was übrig blieb, mehr von dem, was fehlte.</small></span></label>
  <div id="kblock" style="grid-column:span 6"><p style="font-size:14px;font-weight:600;margin-bottom:6px">Abteilungen für die neue Liste</p><div id="kwahl"></div></div>`}</div>
  <div class="act">${e?'<button class="btn danger" type="button" id="edel">Fest löschen</button>':''}<button class="btn" type="button" id="fx">Abbrechen</button><button class="btn pri">${e?'Speichern':'Fest anlegen'}</button></div>`,()=>{
    const date=$('f-date').value,type=$('f-type').value,kids=Math.round(num($('f-ki').value)),o={type,date,name:$('f-ename').value.trim()||type+' '+date.slice(0,4),kids,adults:Math.max(kids?0:1,Math.round(num($('f-ad').value))),days:Math.max(1,Math.round(num($('f-da').value)))};
    if(e){o.note=$('f-en').value.trim();put('events/'+id,'up',o);return}
    if($('kn')?.value.trim()&&!$('f-src').value)$('kneu').click();const nid=uid(),zt=$('f-src').value==='zettel!',s=zt?'':$('f-src').value,rest=$('f-rest').checked;const ops=[['events/'+nid,'set',{...o,note:'',at:Date.now(),cats:s?(D.events.get(s).cats||[]):zt?[]:[...wahl].filter(c=>c in CATS)}]];let skip=[];
    if(s){const se={id:s,...D.events.get(s)};for(const i of its(s)){const c=carry(i,se,rest);if(c.q<=0){skip.push(i.name);continue}
      ops.push(['items/'+uid(),'set',{eid:nid,name:i.name,cat:i.cat,qty:c.q,base:c.base,unit:i.unit,size:i.size||'',price:i.price||0,fixed:!!i.fixed,note:i.note||'',hint:c.hint,done:false,ord:i.ord||0}])}}
    many(ops);
    open(nid,'buy');scrollTo(0,0);if(zt)setTimeout(()=>scanForm(),60);
    if(skip.length)toast('Weggelassen, weil alles übrig blieb: '+skip.slice(0,3).join(', ')+(skip.length>3?' und '+(skip.length-3)+' weitere':''))});
  if(!e){katWahl($('kwahl'),wahl);const z=()=>{const l=!$('f-src').value;$('kblock').hidden=!l;$('f-rest').closest('label').hidden=l||$('f-src').value==='zettel!'};$('f-src').onchange=z;z()}
  if(e)$('edel').onclick=x=>{const b=x.target;if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Mit ganzer Liste löschen?';return}
    $('dlg').close();delEvent(id)};
}

/* Start */
const VERSION=5;$('ver').textContent='Version '+VERSION;
(async()=>{
  D=Object.fromEntries(COL.map(c=>[c,new Map]));
  try{const o=await speicher.lesen();for(const k in o){const [c,i]=k.split('/');D[c]?.set(i,o[k])}}
  catch{dead='Der Speicher auf dem Gerät ist nicht erreichbar. Schließe die App ganz und öffne sie neu. Im privaten Modus kann sie nichts sichern.';status()}
  route();if(!dead){speicher.aufraeumen(new Set([...D.receipts.values()].flatMap(r=>r.fotos||[]))).catch(()=>{});navigator.storage?.persist?.().catch(()=>{})}
})();
addEventListener('resize',()=>render());
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>teile()).catch(()=>{});
addEventListener('online',()=>teile().catch(()=>{}));
}
