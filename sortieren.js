'use strict';
// Ordnet Artikel einer Abteilung zu und zerlegt geschriebenen oder diktierten Text in Artikel. Alles auf dem Gerät.
window.sortieren=(()=>{
const W={
tk:'tiefkühl tiefgekühlt tiefgefroren gefroren eiscreme speiseeis eiswürfel crushed pommes kroketten rösti fischstäbchen garnelen shrimps scampi pizza magnum cornetto vanilleeis schokoeis rahmspinat blattspinat backfisch schlemmerfilet tk',
drink:'wasser mineralwasser sprudel saft nektar cola fanta sprite spezi mezzo limo limonade schorle eistee bier radler weizen weißbier helles pils wein rotwein weißwein rosé sekt prosecco champagner hugo aperol schnaps likör wodka gin rum whisky whiskey tequila obstler korn kaffee espresso kaffeebohnen kaffeepads kaffeekapseln cappuccino kakao tee teebeutel getränk getränke redbull energydrink energy tonic ginger smoothie sirup glühwein punsch cidre volvic gerolsteiner adelholzener',
brot:'brot baguette ciabatta semmel semmeln brötchen toast toastbrot breze brezen brezel brezn laugenstange croissant croissants mehl hefe trockenhefe backpulver vanillezucker puderzucker kuchen torte tortenboden biskuit wrap wraps tortilla fladenbrot pita knäckebrot zwieback paniermehl semmelbrösel speisestärke backpapierteig kuvertüre rosinen hefezopf zopf gebäck burgerbuns buns hotdogbrötchen aufbackbrötchen backmischung gelatine streusel mandeln mohn',
snack:'chips flips schokolade schoki schoko gummibärchen gummibären haribo nüsse erdnüsse cashews cashewkerne pistazien studentenfutter keks kekse plätzchen salzstangen salzbrezeln popcorn riegel müsliriegel bonbon bonbons lakritz kaugummi kaugummis pralinen waffeln cracker tuc nachos marshmallows süßigkeiten knabberzeug lebkuchen spekulatius stollen toffifee snickers mars twix kinderriegel überraschungsei lutscher kitkat',
kuehl:'käse milch butter margarine sahne schlagsahne joghurt jogurt quark mozzarella raclette ei eier schmand sauerrahm feta parmesan gouda emmentaler edamer camembert brie gorgonzola mascarpone ricotta frischkäse philadelphia buttermilch kefir skyr pudding tofu hummus fraiche lachs räucherlachs hering matjes fisch forelle thunfischsteak frischteig blätterteig pizzateig hefeteig hafermilch sojamilch mandelmilch scheibletten halloumi aioli tzatziki obazda fleischsalat eiersalat gnocchi tortellini spätzle schupfnudeln babybel actimel grillkäse butterschmalz meeresfrüchte meeresfrüchtecocktail',
fleisch:'fleisch hackfleisch hack gehacktes wurst würstchen würste schinken salami bacon speck filet steak steaks hähnchen hähnchenbrust hühnchen huhn hendl pute putenbrust ente gans rind schwein lamm kalb schnitzel braten gulasch geschnetzeltes leberkäse leberkäs leberwurst mortadella lyoner aufschnitt cevapcici frikadellen fleischpflanzerl wiener weißwürste bratwurst bratwürste nürnberger debreziner spareribs rippchen kotelett koteletts keule keulen flügel wings lende roulade rouladen pastrami prosciutto chorizo landjäger kassler patties kabanossi',
vorrat:'soße sosse sauce senf ketchup ketschup mayo mayonnaise nudeln nudel spaghetti penne fusilli pasta lasagneplatten makkaroni reis risotto couscous bulgur öl olivenöl essig salz pfeffer gewürz gewürze paprikapulver curry zimt oregano mais linsen bohnen kidneybohnen kichererbsen dose konserve zucker essiggurken gewürzgurken gurkenglas cornichons oliven kapern perlzwiebeln silberzwiebeln müsli cornflakes haferflocken marmelade konfitüre honig nutella nuss-nougat erdnussbutter tomatenmark passata brühe suppe fertigsuppe suppenwürfel thunfisch sardinen ananasdose apfelmus sauerkraut rotkohlglas pesto sojasoße tabasco worcester dressing kokosmilch püree kartoffelpüree knödel semmelknödel stärke soßenbinder pudding­pulver puddingpulver backobst sonnenblumenkerne chiasamen leinsamen ravioli fertiggericht tacos röstzwiebeln',
haus:'serviette servietten teller pappteller becher pappbecher trinkbecher besteck strohhalme folie alufolie frischhaltefolie müllbeutel mülltüten müllsäcke kerze kerzen teelichter deko luftballon luftballons ballon ballons papier klopapier toilettenpapier küchenrolle küchenpapier taschentücher tempos backpapier geschenkpapier spülmittel spüli spülmaschinentabs tabs spülschwamm schwämme schwamm waschmittel weichspüler waschpulver reiniger putzmittel putzlappen lappen glasreiniger entkalker essigreiniger seife handseife duschgel shampoo spülung zahnpasta zahnbürste zahnbürsten deo deodorant creme sonnencreme rasierer rasierklingen rasierschaum wattestäbchen wattepads binden tampons windeln feuchttücher pflaster kondome batterien glühbirne glühbirnen feuerzeug streichhölzer grillkohle briketts grillanzünder anzünder raketen feuerwerk böller wunderkerzen zahnstocher schaschlikspieße gefrierbeutel butterbrottüten tüten staubsaugerbeutel katzenstreu katzenfutter hundefutter tierfutter leckerli haarspray lotion bodylotion mundspülung zahnseide desinfektionsmittel blumenerde blumen',
obst:'obst gemüse apfel äpfel banane bananen birne birnen traube trauben weintrauben zitrone zitronen limette limetten orange orangen mandarine mandarinen clementinen beere beeren erdbeere erdbeeren himbeeren heidelbeeren blaubeeren brombeeren johannisbeeren kirsche kirschen melone wassermelone honigmelone ananas mango mangos kiwi kiwis pfirsich pfirsiche nektarine nektarinen aprikosen pflaumen zwetschgen feigen datteln granatapfel grapefruit papaya tomate tomaten cherrytomaten gurke gurken salatgurke paprika zwiebel zwiebeln schalotten knoblauch ingwer kartoffel kartoffeln süßkartoffel süßkartoffeln salat kopfsalat eisbergsalat feldsalat rucola spinat karotte karotten möhre möhren lauch porree frühlingszwiebeln pilz pilze champignon champignons pfifferlinge zucchini aubergine auberginen avocado avocados kräuter petersilie schnittlauch basilikum rosmarin thymian minze koriander dill brokkoli broccoli blumenkohl kohl weißkraut blaukraut rotkohl wirsing rosenkohl kohlrabi sellerie spargel radieschen rettich rote-bete fenchel mangold kürbis artischocken zuckerschoten erbsen chili chilis peperoni sprossen kresse maronen'};
const VOR={drink:3,haus:3,snack:3,vorrat:3,brot:3,kuehl:3,fleisch:3,tk:3,obst:1};
// Wörter, die zusammen etwas anderes ergeben als einzeln
const FEST=[[/rote? bete/,'obst'],[/tortilla\s?chips|pom-?bär/,'snack'],[/beereis\b|wassereis/,'tk'],[/(lachs|fisch|pangasius|seelachs|kabeljau)-?filet/,'tk'],[/jalapeñ|jalapen|eingelegt/,'vorrat'],[/williams|freihof/,'drink'],[/(enten?|gänse|puten|hühner|hähnchen)\s?(brust|schenkel|keulen?)/,'fleisch'],[/tiefk(ü|ue)hl|tiefgek|tiefgefr|gefroren|(^|\s)tk([\s-]|$)/,'tk'],[/(^|\s)eis(\s|$)|eis am stiel|[^r]eis$(?<!reis|mais|preis)/,'tk'],[/(tomaten?|bohnen|mais|erbsen|pilze|champignons?|pfirsiche|ananas|mandarinen|kirschen|gurken|rotkohl|thunfisch).*(dose|glas|passiert|stückig|gehackt|geschält)|(dosen|passierte|gehackte|stückige|geschälte)\s?(tomaten|mais|pilze|ananas|pfirsiche|thunfisch)/,'vorrat'],[/grillsoß|soßenbinder|salatsoß|salatdressing|salatkräuter|gemüsebrühe|hühnerbrühe|rinderbrühe/,'vorrat'],[/(hunde|katzen|tier|vogel)futter|einweg|papp|plastik/,'haus'],[/geschirrspül|spülmaschine|klarspüler|wc[- ]|toiletten|küchent|küchenr/,'haus'],[/(baby|feuchte?)\s?(tücher|puder|öl)|(hand|gesichts|zahn|sonnen)creme/,'haus'],[/schoko(laden)?(pudding|joghurt)|milchreis|kräuterbutter|kräuterquark|knoblauchbutter/,'kuehl'],[/nuss-?nougat|schoko(laden)?aufstrich|schokomüsli/,'vorrat'],[/raclette-?pfann/,'haus'],[/coca|pepsi|red bull|crodino|kaffee/,'drink'],[/crème|creme fra/,'kuehl'],[/mandel(milch|drink)|hafer(milch|drink)|soja(milch|drink)/,'kuehl'],[/kirschtomat|cocktailtomat|suppengrün|suppengemüse/,'obst'],[/meeresfrücht/,'kuehl'],[/burger\s?(brötchen|buns)/,'brot'],[/lachsschinken|geflügel/,'fleisch']];
const L=new Map;for(const c in W)for(const w of W[c].split(' '))if(w)L.set(w.replace(/­/g,''),c);
const KURZ=new Set(['ei','eier','tee','öl','rum','gin','deo','wein','bier','reis','mais','salz','hack','ente','gans','rind','kohl','dill','minze','mars','tuc','tk','hugo','korn','dose','energy','tabs','creme','papier','folie','wrap','pils','mayo','curry','keks','torte','kuchen','kerze','lende','feta','brie','huhn','lamm','kalb','mohn','zopf','helles','hefe','mehl','pita','nudel','suppe','pasta','obst','salat','speck','sauce','soße','senf','honig','sahne','milch','butter','käse','quark','saft','brot','toast','wurst','fisch','lachs','steak','filet','pilz','lauch','beere','beeren','chili','tüten','lappen','seife','hering','mango','feigen']);
const nurEnde=new Set(['ei','tk','mars','tuc','rum','gin','korn','hugo','energy','helles','dill','rind','gans','ente','brie','mohn','hack','tabs','creme','kiwi','minze','deo','kalb','lamm','huhn','pils','mango','feta','chili','dose','feigen','energy','binden','flügel','keule','tacos']);
const norm=t=>t.toLowerCase().replace(/ae(?=[^\s]*)/g,m=>m).replace(/[^\p{L}\s\-]/gu,' ').replace(/\s+/g,' ').trim();
const STAMM=w=>[w,w+'n',w+'en',w+'e',w+'s',w.replace(/e[nrs]?$/,''),w.replace(/n$/,''),w.replace(/s$/,'')];
const memo=new Map;
function wort(t){ // ein Wort -> {c, voll} ; bei Zusammensetzungen zählt der hintere Teil: Apfel+saft = Getränk
  if(memo.has(t))return memo.get(t);let b=null;
  if(L.has(t))b={c:L.get(t),voll:true,n:t.length};
  else{for(const s of STAMM(t))if(s.length>2&&L.has(s)){b={c:L.get(s),voll:true,n:s.length};break}
    if(!b&&t.length>4)for(const [w,c] of L){if(w.length<3||nurEnde.has(w))continue;const i=t.lastIndexOf(w);if(i<0)continue;const rest=t.length-i-w.length,ende=rest<=2&&/^(n|e|s|en|er)?$/.test(t.slice(i+w.length));
      if(!ende&&(i>0||w.length<4))continue;const n=(ende?100:0)+w.length;if(!b||n>b.n)b={c,voll:ende,n}}}
  if(memo.size>4000)memo.clear();memo.set(t,b);return b}
function gruppe(name){
  let t=norm(name);if(!t)return'sonst';for(const [r,c] of FEST)if(r.test(t))return c;
  t=t.replace(/(?<=\S)\s(mit|für|ohne|aus|in|vom|von|zum)\s.*$/,'');
  let b=null;for(const w of t.split(/[\s]+/).flatMap(x=>L.has(x)||!x.includes('-')?[x]:[x.replace(/-/g,'')])){const m=wort(w);if(!m)continue;const s=(m.voll?10:0)+VOR[m.c];if(!b||s>b.s)b={s,c:m.c}}
  return b?b.c:'sonst'}

const ZW={ein:1,eine:1,einen:1,einer:1,eins:1,zwei:2,zwo:2,drei:3,vier:4,fünf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10,elf:11,zwölf:12,fünfzehn:15,zwanzig:20,dreißig:30,vierzig:40,fünfzig:50,hundert:100,zweihundert:200,dreihundert:300,vierhundert:400,fünfhundert:500,anderthalb:1.5,eineinhalb:1.5,zweieinhalb:2.5,dreieinhalb:3.5,halbe:.5,halber:.5,halbes:.5,halben:.5,dutzend:12};
const FUELL=/^(ich|wir|du|man|brauch|brauche|brauchen|bräuchte|bräuchten|benötige|benötigen|möchte|möchten|will|wollen|noch|bitte|äh|ähm|also|dann|außerdem|ausserdem|auch|kaufen|einkaufen|kauf|besorgen|besorg|mitbringen|bring|holen|hol|etwas|bisschen|paar|okay|ok|ach|ja|ganz|wichtig|zusätzlich|einkaufsliste|einkaufszettel|folgendes|mal|fehlt|fehlen|uns|mir|haben|setz|setze|schreib|schreibe|liste|auf|die|der|das|den)$/i;
const VERBUND=/^(saft|soße|sosse|sauce|mark|suppe|salat|schorle|püree|chips|kuchen|ketchup|marmelade|eis|joghurt|quark|brot|milch|tee|öl|butter|pulver)$/i; // „Tomaten Soße“, „Kartoffel Salat“
const BINDER=/^(raclette|pizza|toast|kartoffel|apfel|zitrone|orange|banane|tomate|gurke|zwiebel|paprika|wiener|nürnberger|grill|kräuter|knoblauch|schoko|vanille|erdbeer|kirsch|nuss|käse(?=\s?kuchen)|weizen|energy|baby|mini|burger|hack|rinder|schweine|puten|hähnchen|lachs|sonnenblumen|oliven|raps|frisch|bio)$/i;
const EWORT=/^(coca|pepsi|crème|red|ginger|bio|frisch|klein|groß|gross|rot|weiß|weiss|grün|gelb|braun|schwarz|gemischt|griechisch|italienisch|alkoholfrei|laktosefrei|glutenfrei|fettarm|haltbar|gerieben|geräuchert|gekocht|passiert|gehackt|trocken|still|mager|süß|saur|scharf|mild|vegan|vegetarisch|festkochend|mehligkochend|dunkl|hell|lila|jung|alt|neu|gut|billig)(e|er|es|en|em)?$/i;
function liste(text,ALIAS){ // -> [{name, qty|null, unit, size}]
  const roh=String(text).normalize('NFC').replace(/\t/g,' ').replace(/½/g,'0,5').replace(/¼/g,'0,25').replace(/(\d)\s+%/g,'$1%').replace(/[„“”"]/g,''),umbruch=(roh.match(/\n\s*\S/g)||[]).length;
  const S=roh.split(/\r?\n|;|•|·|,(?!\d)|(?<!\d),|(?<=\p{L}{3})[.!?](?=\s|$)|\s(?:und|sowie|plus|komma|außerdem|ausserdem|punkt)(?=\s)|\s[-–—](?=\s)|(?<=\s|^)neue zeile(?=\s|$)/iu).filter(s=>s!=null);
  const aus=[];
  for(let seg of S){
    seg=seg.replace(/^\s*(?:[-–—*+>□☐☑✓✔◯○●]|\[.?\]|\d+[.)](?=\s))\s*/u,'').trim();if(!/\p{L}{2}/u.test(seg))continue;if(/^(einkaufsliste|einkaufszettel|einkaufen|liste)\s*:?$/i.test(seg))continue;seg=seg.replace(/^(einkaufsliste|einkaufszettel|einkaufen|wir brauchen)\s*:\s*/i,'');
    const T=seg.replace(/(^|\s)(\d+(?:[.,]\d+)?)\s?[x×](?=\s|\p{L}{2})/giu,'$1$2 mal ').replace(/\s(\d+)\s?[x×]$/i,' $1').replace(/(^|\s)(\d+(?:[.,]\d+)?)(kg|g|gr|l|ml|liter|gramm|kilo|stk|st)\.?(?=\s|$)/gi,'$1$2 $3').split(/\s+/).filter(Boolean);
    const trenn=umbruch<1||T.filter(t=>wort(norm(t))?.voll).length>3;
    let a=null;const neu=()=>{if(a&&a.w.length)aus.push(a);a={w:[],qty:null,unit:'',size:'',voll:false}};neu();
    for(let i=0;i<T.length;i++){
      const t=T[i].replace(/^[(]|[):!?]$/g,''),k=t.toLowerCase().replace(/\.$/,'');let q=/^\d+(?:[.,]\d+)?$/.test(t)?parseFloat(t.replace(',','.')):Object.hasOwn(ZW,k)?ZW[k]:null;
      if(/^\d+[x×]\d/i.test(t)){const m=t.match(/^(\d+)[x×](.+)$/i);a.qty??=+m[1];a.size=m[2].replace(/(\d)([a-z])/i,'$1 $2');continue}
      if(q!=null){
        let j=i+1,k2=(T[j]||'').toLowerCase();
        if(q===1&&/^halb(e|er|es|en)$/.test(k2)){q=.5;j++}else if(q===1&&k2==='paar'){i=j;if(a.w.length)neu();continue}else if(k2==='dutzend'){q*=12;j++}
        while(/^(mal|x|×)$/i.test(T[j]||''))j++;
        k2=(T[j]||'').toLowerCase().replace(/\.$/,'');let u='';
        if(k2==='pfund'){u=q*500>=1000?'kg':'g';q=u==='kg'?q*.5:q*500;j++}else if(k2==='gr'){u='g';j++}
        else if(Object.hasOwn(ALIAS,k2)&&k2!=='x'&&(T[j+1]||a.w.length)){u=ALIAS[k2];j++}
        const ende=j>=T.length;
        if(a.w.length&&!(ende&&a.qty==null)){if(ende&&a.qty!=null&&u&&!a.size){a.size=String(q).replace('.',',')+' '+u;break}neu()}
        if(ende&&!a.w.length&&!u)break;
        a.qty=a.qty!=null&&!a.w.length?a.qty*q:q;a.unit=u;i=j-1;continue}
      if(FUELL.test(k)&&!(a.w.length&&/^(auf|die|der|das|den|mal)$/.test(k)&&i<T.length-1&&!FUELL.test(T[i+1])))continue;
      if(Object.hasOwn(ALIAS,k)&&k!=='x'&&!a.w.length&&a.qty==null&&!a.unit&&T[i+1]&&/^(packung|packungen|flasche|flaschen|dose|dosen|beutel|kasten|kiste|netz|bund|tüte|tafel)$/.test(k)){a.qty=1;a.unit=ALIAS[k];continue}
      const m=wort(norm(t)),voll=!!m?.voll&&!/%/.test(t);
      if(trenn&&voll&&a.voll){const v=a.w[a.w.length-1],ew=[];
        if(!BINDER.test(v)&&!(VERBUND.test(t)&&wort(norm(v))?.c==='obst'&&!/^\p{Ll}/u.test(t))){while(a.w.length>1&&EWORT.test(a.w[a.w.length-1]))ew.unshift(a.w.pop());neu();a.w.push(...ew)}}
      a.w.push(t);if(voll)a.voll=true}
    neu()}
  const E=new Map;
  for(const a of aus){let n=a.w.join(' ').replace(/^[^\p{L}\d]+|[\s.,:;\-–]+$/gu,'');if(!/\p{L}{2}/u.test(n))continue;n=n[0].toUpperCase()+n.slice(1);if(n.length>120)n=n.slice(0,120);
    const k=n.toLowerCase()+'|'+(a.unit||''),v=E.get(k);if(v)v.qty=(v.qty??1)+(a.qty??1);else E.set(k,{name:n,qty:a.qty,unit:a.unit||'',size:a.size||''})}
  return[...E.values()]}

return{gruppe,liste};
})();
