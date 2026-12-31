{
/* Réglages reçus du gardien après déverrouillage : aucun nom de contrat ni identifiant dans ce fichier. */
let TER={},FEE={},SEUIL={},WEEKLY=[],EXTRA={},PER=[],CF={};
const PLUS=['Achat','Arbitrage entrée','Staking'],MOINS=['Vente','Envoi','Arbitrage sortie'],COUT=['Frais','Frais réseau'];
/* ---------- Outils ---------- */
const $=i=>document.getElementById(i),DAY=864e5;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Cellule vide = inconnu (NaN), jamais zéro. Le fichier écrit « - » pour un vrai zéro. */
const num=x=>{let s=String(x??'').replace(/[\s\u00a0\u202f€+]/g,'').replace('−','-').replace(',','.');if(s==='')return NaN;if(s==='-')return 0;const p=s.endsWith('%');if(p)s=s.slice(0,-1);const n=Number(s);return Number.isFinite(n)?(p?n/100:n):NaN};
const date=x=>{const m=/^(\d\d)\/(\d\d)\/(\d{4})/.exec(x||'');if(m){const d=new Date(+m[3],m[2]-1,+m[1]);return d.getMonth()===m[2]-1&&d.getDate()===+m[1]?d:null}const n=num(x);return n>40000&&n<80000?new Date(1899,11,30+Math.floor(n)):null};
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const now=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const dif=(a,b)=>Math.round((a-b)/DAY),sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const table=(v,name,need)=>{const h=(v&&v[0]||[]).map(x=>String(x).trim());for(const n of need){const c=h.filter(x=>x===n).length;if(c!==1)throw{code:'structure',message:`colonne « ${n} » ${c?'en double':'introuvable'} dans l'onglet ${name}.`}}return v.slice(1).map(r=>h.map((_,i)=>String(r[i]??'').trim())).filter(r=>r.some(x=>x!=='')).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))};
const short=n=>{const s=n.replace(/^BNP Paribas Easy |^Amundi (Core )?|^MSCI |^SLF \([^)]*\) | \(Spirica\)| – .*/g,'').replace(/^MSCI /,'').replace(/ (Swap|UCITS|ETF|EUR|Acc|C|DR)(?= |$)/g,'').replace(/ (Swap|UCITS|ETF|EUR|Acc|C|DR)(?= |$)/g,'');return s||n};
const nf=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
const opn=new Set();
let hid=false,per='1M',exp='Zone',vue='c',tab='accueil',at=null,D=null,st={k:'load'},busy=false,PRIX=null,last=0;
try{hid=localStorage.getItem('masquer')==='1'}catch(e){}
const ok=Number.isFinite,plus=(n,s,p)=>`${n} ${n>1?p:s}`;
/* Un chiffre inconnu s'affiche « – », jamais « 0 € » */
const eur=x=>!ok(x)?'–':hid?'•••• €':(nf.format(Math.round(x)||0)+' €').replace(/-/,'−');
const sg=x=>(Math.round(x)>0?'+':'')+eur(x),pc=(x,s)=>{if(!ok(x))return'–';const y=Math.round(x*10)/10||0;return((s&&y>0?'+':'')+y.toFixed(1).replace('.',',')).replace('-','−')+' %'};
const cl=x=>x<0?'down':x>0?'up':'';
/* L'année est écrite dès qu'elle n'est pas l'année en cours */
const an=d=>d.getFullYear()===new Date().getFullYear()?{}:{year:'numeric'};
const day=d=>d?d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',...an(d)}).replace(' ','\u00a0'):'date inconnue';
const dy=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const ic=p=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I={accueil:'<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',contrats:'<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M7 4.5h10"/>',analyse:'<path d="M12 4a8 8 0 1 0 8 8h-8z"/><path d="M16 4.5A8 8 0 0 1 19.5 8H16z"/>',alertes:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 1.5h-15z"/><path d="M10 20.5h4"/>',
eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',off:'<path d="M4 4l16 16M9.5 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.500 6.500 9.500 6.500a16 16 0 0 1-3 3.700M6 7.800A16 16 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-1"/>',
ok:'<circle cx="12" cy="12" r="9"/><path d="M8 12.200l2.700 2.700L16 9.500"/>',warn:'<path d="M12 4l9 16H3z"/><path d="M12 10v4.500M12 17.300v.1"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',cal:'<rect x="4" y="5.500" width="16" height="15" rx="3"/><path d="M4 10.500h16M8.500 3v4M15.500 3v4"/>',cle:'<rect x="5" y="10.5" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>'};
const chev='<svg class="chev" viewBox="0 0 9 15" aria-hidden="true"><path d="M1.500 1.500l6 6-6 6"/></svg>';
/* ---------- Calculs, à partir du fichier ---------- */
const build=(v,prix)=>{
 const T=now(),lg=table(v.lignes,'Lignes',['Compte','Ligne','ISIN','Code cotation','Classe','Mode','Date cours manuel','Date relevé','Investi','Quantité','Cours','Valeur','Plus-value','Source valeur']);
 /* Anomalies à montrer dans Alertes : [titre, explication]. « flou » : lignes dont le gain ne peut pas être affiché. */
 const anom=[],flou=new Map(),dire=(t,d)=>{if(!anom.some(x=>x[0]===t&&x[1]===d))anom.push([t,d])},doute=(n,m)=>{if(!flou.has(n))flou.set(n,m)};
 for(const[k,n,max]of[['lignes','Lignes',77],['cours','Cours',77],['expo','Exposition',217],['rel','Relevés',197],['mouv','Mouvements',997],['hist','Historique',19997]])if((v[k]||[]).length>=max&&v[k][max-1].some(x=>String(x).trim()!==''))dire(`Onglet ${n} trop long`,"Les dernières lignes ne sont peut-être pas lues. Il faut agrandir la plage lue par le gardien.");
 const cs=table(v.cours,'Cours',['Code','Date du cours','Heure de récupération','Statut']),cm=new Map();for(const r of cs)if(!cm.has(r.Code))cm.set(r.Code,r);
 const L=lg.filter(r=>{if(r.Compte&&r.Ligne)return true;if(num(r.Valeur)!==0&&(r.Valeur||r.Compte||r.Ligne))throw{code:'calcul',message:'valeur sans contrat ou sans nom de ligne (onglet Lignes).'};return false}).map(r=>{const c=cm.get(r['Code cotation']),cours=r.Mode==='Cours',d=cours?date(c?c['Date du cours']:r['Date cours manuel']):date(r['Date relevé']),sv=c?c.Statut:'',age=d?dif(T,d):999;
  const lim=!cours?SEUIL[r.Compte]||183:WEEKLY.includes(r.Compte)?12:r.Classe==='Cryptomonnaies'?2:5,x={c:r.Compte,n:r.Ligne,s:short(r.Ligne),isin:r.ISIN,code:r['Code cotation'],cl:r.Classe,cours,d,inv:num(r.Investi),q:num(r['Quantité']),v:num(r.Valeur),g:num(r['Plus-value'])};
  for(const[k,t]of[['v','Valeur'],['g','Plus-value']])if(Number.isNaN(x[k]))throw{code:'calcul',message:`valeur ${r[t]===''?'vide':'illisible'} pour ${x.s} (onglet Lignes, colonne ${t}).`};
  for(const[k,t]of[['inv','Investi'],['q','Quantité']])if(Number.isNaN(x[k])&&r[t]!=='')throw{code:'calcul',message:`valeur illisible pour ${x.s} (onglet Lignes, colonne ${t}).`};
  x.vf=x.v;x.p=x.inv>0?x.g/x.inv*100:null;
  /* Sans cours ni relevé, le fichier compte la ligne à son prix d'achat : ce n'est pas une valeur, on ne l'affiche pas */
  x.ko=(x.v!==0||x.q>0)&&(/^(Au prix de revient|À saisir)/.test(r['Source valeur'])||(cours?!(num(r.Cours)>0):!d));
  x.fut=!!d&&age<-1;x.old=x.v>0&&!x.ko&&(x.fut||age>lim||/non actualis/i.test(sv));
  if(x.ko){x.v=x.g=x.p=null;doute(x.n,cours?'cours manquant':'relevé manquant')}
  else if(cours&&x.q>0&&Math.abs(x.q*num(r.Cours)-x.v)>Math.max(1,Math.abs(x.v)*.005))dire('Valeur à contrôler',`${x.s} : la valeur ne correspond pas à la quantité multipliée par le cours. Vérifie l'onglet Lignes.`);
  if(x.v<0)dire('Valeur négative',`${x.s} : une vente dépasse sans doute la quantité détenue. Vérifie l'onglet Mouvements.`);return x});
 for(const x of L)if(L.some(y=>y!==x&&y.n===x.n)){doute(x.n,'ligne en double');dire('Ligne en double',`${x.s} apparaît plusieurs fois dans l'onglet Lignes : ses mouvements sont comptés plusieurs fois, le total est sans doute trop haut. Donne un nom différent à chaque ligne.`)}
 const KO=L.filter(x=>x.ko),O=L.filter(x=>x.v>0||x.ko),TOTAL=O.some(x=>!x.ko)?sum(L,x=>x.v||0):null;
 if(!O.length)throw{code:'vide',message:'aucune ligne détenue.'};
 /* Mouvements qui fausseraient un gain */
 const mv=table(v.mouv,'Mouvements',['Date','Ligne','Type','Montant EUR','Quantité','Prix']),by=new Map(L.map(x=>[x.n,x])),nd=t=>[...PLUS,...MOINS,...COUT].find(k=>k.toLowerCase()===t.toLowerCase())||t;
 for(const r of mv){const x=by.get(r.Ligne),t=r.Type=nd(r.Type),d=date(r.Date),m=num(r['Montant EUR']),q=num(r['Quantité']);if(!r.Ligne&&!r.Type)continue;
  const ou=r.Date?` du ${r.Date}`:'';
  if(!x){if(m||q)dire('Mouvement sans ligne',`Mouvement${ou} : « ${r.Ligne||'nom vide'} » n'existe pas dans l'onglet Lignes, il n'est pas compté.`);continue}
  const e=m=>{doute(x.n,m);dire('Mouvement à compléter',`${x.s} : ${m}. Corrige l'onglet Mouvements.`)};
  if([...PLUS,...MOINS].includes(t)){if(Number.isNaN(q))e(`quantité absente ou illisible, ${t.toLowerCase()}${ou}`);else if(Number.isNaN(m)&&t!=='Staking')e(`montant absent ou illisible, ${t.toLowerCase()}${ou}`)}
  else if(COUT.includes(t)){if(Number.isNaN(q))e(`quantité absente ou illisible, frais${ou}`)}
  else if(PER.includes(x.c))e(`type « ${t||'vide'} » non prévu${ou}`);
  if(d&&d>T)e(`mouvement daté dans le futur (${r.Date})`);else if(!d&&PER.includes(x.c))e(r.Date?`date illisible (${r.Date})`:'mouvement sans date');
  /* Après la date du relevé, le fichier n'ajoute à la valeur que les types Versement et Retrait, pas les achats ni les ventes */
  if(d&&x.d&&!x.cours&&x.v>0&&d>x.d&&[...PLUS,...MOINS].includes(t)){const m=`mouvement${ou} plus récent que le relevé`;doute(x.n,m);dire('Relevé à mettre à jour',`${x.s} : ${m}, donc absent de sa valeur. Saisis un relevé plus récent.`)}}
 /* Achats programmés : le fichier compte l'argent dès l'échéance, même si la quantité manque */
 const gen=table(v.gen,'DCA auto',['Ligne','Date','Montant','Quantité','Prix réel','Qté réelle']).map(r=>({n:r.Ligne,d:date(r.Date),m:num(r.Montant),q:num(r['Quantité']),est:!(num(r['Qté réelle'])>0)})).filter(r=>r.n&&r.d&&r.d<=T);
 for(const r of gen){const x=by.get(r.n);if(!x){dire('Achat programmé sans ligne',`« ${r.n} » n'existe pas dans l'onglet Lignes.`);continue}
  if(!(r.q>0)){if(r.m!==0){doute(r.n,'achat programmé sans quantité');dire('Achat programmé incomplet',`${x.s}, le ${day(r.d)} : versement compté, mais sans quantité. Saisis le prix ou la quantité dans l'onglet DCA auto.`)}continue}
  if(Number.isNaN(r.m)){doute(r.n,'achat programmé sans montant');dire('Achat programmé incomplet',`${x.s}, le ${day(r.d)} : montant illisible dans l'onglet DCA auto.`)}
  if(r.est)x.est=(x.est||0)+1;
  if(mv.some(y=>y.Ligne===r.n&&y.Type==='Achat'&&date(y.Date)&&Math.abs(dif(date(y.Date),r.d))<=7&&Math.abs(num(y['Montant EUR'])-r.m)<=r.m*.1)){doute(r.n,'achat peut-être compté deux fois');dire('Achat peut-être compté deux fois',`${x.s}, autour du ${day(r.d)} : présent dans DCA auto et dans Mouvements.`)}}
 /* Quantités : l'onglet Lignes doit retrouver la somme des mouvements (écart toléré : 5 €) */
 const qm=new Map(),bad=[],sens=t=>PLUS.includes(t)?1:MOINS.includes(t)||COUT.includes(t)?-1:0,compte=(n,q,m,p)=>{const z=qm.get(n)||{q:0,p:0};z.q+=q||0;z.p=p||(q&&m?Math.abs(m/q):0)||z.p;qm.set(n,z)};
 for(const r of mv){const d=date(r.Date),x=by.get(r.Ligne),q=num(r['Quantité']);if(x&&PER.includes(x.c)&&d&&d<=T)compte(x.n,sens(r.Type)*Math.abs(q),num(r['Montant EUR']),num(r.Prix))}
 for(const r of gen)if(r.q>0&&by.has(r.n))compte(r.n,r.q,r.m);
 for(const x of L)if(PER.includes(x.c)&&!/neutralisation/.test(x.n)){const z=qm.get(x.n)||{q:0,p:1};if(Math.abs(z.q-(x.q||0))*(x.cl==='Fonds euros'?1:x.vf&&x.q?x.vf/x.q:z.p||1)>5){bad.push(x.s);doute(x.n,'quantités différentes')}}
 for(const x of L)if(flou.has(x.n))x.g=x.p=null;
 const C=[...new Set(O.map(x=>x.c))].map(n=>{const a=L.filter(x=>x.c===n),inv=sum(a,x=>x.inv||0),g=a.some(x=>x.g==null)?null:sum(a,x=>x.g),l=O.filter(x=>x.c===n).sort((a,b)=>b.v-a.v),ko=l.filter(x=>x.ko);return{n,l,ko,v:ko.length===l.length?null:sum(a,x=>x.v||0),g,p:g!=null&&inv>0?g/inv*100:null}}).sort((a,b)=>b.v-a.v);
 for(const n of new Set([...PER,...Object.keys(FEE)]))if(!L.some(x=>x.c===n))dire(`Contrat « ${n} » introuvable`,"Il a changé de nom ou disparu de l'onglet Lignes : courbe et frais ne le comptent plus.");
 /* Contrats affichés : lignes séparées si demandé, ouverture (Fiscalité) et TRI (Performance) */
 const pr=table(v.perf,'Performance',['Contrat','TRI par an','Depuis']),fo=table(v.fisc,'Fiscalité',['Enveloppe','Ouverture']);
 const K=C.flatMap(c=>CF.separer.includes(c.n)?c.l.map(x=>({n:x.s,l:[x],ko:x.ko?[x]:[],v:x.v,g:x.g,p:x.p,one:1})):[c]).map(c=>{const r=pr.find(r=>r.Contrat===c.n),f=fo.find(r=>r.Enveloppe.split(',')[0]===c.n),t=r?String(r['TRI par an']).trim():'';
  return{...c,o:f?date(f.Ouverture):null,f:r?date(r.Depuis):null,r:c.g!=null&&/%$/.test(t)&&!Number.isNaN(num(t))?num(t)*100:null,court:/moins/.test(t),err:c.g==null||/^#/.test(t)}}).sort((a,b)=>b.v-a.v);
 /* Exposition */
 const ex=table(v.expo,'Exposition',['Ligne','Dimension','Catégorie','Poids']);
 const expo=dim=>{const m=new Map();for(const x of O)if(!x.ko){const w=ex.filter(r=>r.Ligne===x.n&&r.Dimension===dim).map(r=>[r['Catégorie'],num(r.Poids)]).filter(r=>r[1]>0);
   if(dim==='Classe'&&!w.length)w.push([x.cl||'Non ventilé',1]);let t=sum(w,r=>r[1]);
   /* La part manquante est montrée, jamais répartie sur le reste */
   if(t<.98){w.push(['Non ventilé',1-t]);t=1}else if(t>1.02)dire('Répartition à contrôler',`${x.s} : les poids dépassent 100 % (onglet Exposition, ${dim}).`);for(const[k,p]of w){if(!m.has(k))m.set(k,[]);m.get(k).push([x.s,x.v*p/t])}}
  return[...m].map(([n,l])=>({n,l:l.filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),v:sum(l,x=>x[1])})).sort((a,b)=>b.v-a.v)};
 /* Versements programmés */
 const plan=table(v.dca,'DCA auto',['Ligne','Montant mensuel','Actif','Prochaine échéance']).filter(r=>r.Ligne&&!/^non$/i.test(r.Actif)).flatMap(r=>{const x=by.get(r.Ligne),m=num(r['Montant mensuel']),d=date(r['Prochaine échéance']),fin=date(r['Fin (facultatif)']);
  if(!r['Prochaine échéance']&&fin&&dif(fin,T)<=31)return[];
  const pb=!x?"ligne absente de l'onglet Lignes":!/^oui$/i.test(r.Actif)?'colonne Actif ni Oui ni Non':!(m>0)?'montant absent ou illisible':!d?'prochaine échéance absente ou illisible':d<T?`échéance passée (${day(d)})`:'';
  if(pb){dire('Versement programmé à vérifier',`${short(r.Ligne)} : ${pb}. Il n'est pas compté dans les versements à venir.`);return[]}
  return[{s:x.s,c:x.c,m,d}]}).sort((a,b)=>a.d-b.d);
 /* Fiscalité et MSCI World */
 const fi=table(v.fisc,'Fiscalité',['Enveloppe','Valeur','Ouverture','Impôts estimés','Net estimé']).filter(r=>r.Enveloppe),fk=fi.findIndex(r=>/^Total hors PER/.test(r.Enveloppe));
 if(fk<0)throw{code:'structure',message:"« Total hors PER » introuvable dans l'onglet Fiscalité."};
 const nt=r=>{const n=r.Enveloppe.split(',')[0],k=[...K,...C].find(c=>c.n===n),t=/^Total/.test(n)?L.some(x=>x.g==null):!!k&&k.g==null;return{n:r.Enveloppe,v:num(r.Valeur),i:t?null:num(r['Impôts estimés']),net:t?null:num(r['Net estimé'])}};
 const ta=/20\d\d/.exec((v.fisc.find(r=>/^Impôt, taux/.test(r[0]))||[]).join(' '));
 const tax={l:fi.slice(0,fk).map(nt),t:nt(fi[fk]),per:fi[fk+1]&&/PER/.test(fi[fk+1].Enveloppe)?nt(fi[fk+1]):null,an:ta?+ta[0]:null};
 const cv=(l,o)=>{const r=(v.calc||[]).find(r=>String(r[0]).trim()===l);if(!r){if(o)return'';throw{code:'structure',message:`« ${l} » introuvable dans l'onglet Calculs accueil.`}}return String(r[1]??'').trim()};
 /* « 8,1 » sans signe % serait lu 810 %. Seul le rendement de l'ETF arrive en fraction (0,16), donc toujours sous 1. */
 const ta2=(l,f)=>{const s=cv(l),x=num(s);return /%$/.test(s)||f&&Math.abs(x)<1?x*100:null},sur=!L.some(x=>x.g==null),md=date(cv('Date de clôture',1));
 const msci={me:sur?num(cv(CF.libelleMoi)):null,etf:num(cv("Mêmes versements, valeur de l'ETF"))||null,r:sur?ta2('Mon rendement annualisé'):null,rb:ta2("Rendement annualisé de l'ETF",1),d:md};
 if(sur&&(!ok(msci.r)||!ok(msci.me)))dire('Rendement global illisible',"Vérifie « Mon rendement annualisé » dans l'onglet Calculs accueil : il doit être en pourcentage.");
 if(!ok(msci.etf)||!ok(msci.rb))dire('Comparaison MSCI World indisponible',"Le fichier n'a pas reçu le cours de l'ETF. Rien à faire, il réessaie seul.");
 else if(!md||dif(T,md)<-1)dire('Date du cours MSCI World inconnue',"La comparaison peut reposer sur un cours ancien. Vérifie l'onglet Calculs accueil.");
 else if(dif(T,md)>5)dire('Cours du MSCI World ancien',`Le dernier date du ${day(md)}.`);
 /* Frais annuels connus */
 const fees=C.filter(c=>c.n in FEE).map(c=>({n:c.n,t:c.v,v:sum(c.l,x=>(x.v||0)*(FEE[c.n]+(TER[x.isin]||0))/100)})).filter(x=>x.v>=.005).sort((a,b)=>b.v-a.v);
 const sansTer=O.filter(x=>x.c in FEE&&(x.ko||x.isin&&!(x.isin in TER))).map(x=>x.s);
 const y1=new Date(T.getFullYear()-1,T.getMonth(),T.getDate());
 const paid=sum(mv.filter(r=>{const d=date(r.Date);return r.Type==='Frais'&&d>=y1&&d<=T}),r=>num(r['Quantité'])*num(r.Prix));
 /* Courbe : quantités datées du fichier × vrais cours de clôture */
 const ev=[];
 const add=(d,n,t,m,q,p)=>{const x=by.get(n);if(!d||!x||!PER.includes(x.c)||d>T)return;const s=sens(t);if(!s)return;ev.push({k:key(d),n,q:s*Math.abs(q),f:COUT.includes(t)?0:s*Math.abs(m),x:t==='Arbitrage sortie'?Math.abs(m):0,p:p||(q&&m?Math.abs(m/q):0)})};
 for(const r of mv)add(date(r.Date),r.Ligne,r.Type,num(r['Montant EUR'])||0,num(r['Quantité'])||0,num(r.Prix)||0);
 for(const r of gen)if(r.q>0)add(r.d,r.n,'Achat',r.m||0,r.q,0);
 ev.sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:0);
 const px={};for(const k in prix)px[k]={...prix[k]};
 for(const r of table(v.hist,'Historique',['Code','Prix','Devise','Date de cotation'])){if(r.Devise&&r.Devise!=='EUR'){dire('Cours en devise non converti',`${r.Code} est coté en ${r.Devise} dans l'onglet Historique : la courbe l'ignore.`);continue}const d=date(r['Date de cotation']),p=num(r.Prix);if(d&&p>0)(px[r.Code]??={})[key(d)]=p}
 const cur=PER.filter(p=>L.some(x=>x.c===p)),P={n:cur,part:sum(C.filter(c=>cur.includes(c.n)),c=>c.v)};
 const dates=[],val=[],inv=[],q={},lp={},W=new Map();const vu=new Set();let i=0,f=0;
 const wl=n=>{let w=W.get(n);if(!w){const z=dates.map(()=>0);W.set(n,w={v:[...z],f:[...z],c:[...z],r:[...z],i:[...z],x:[...z],F:0,C:0,R:0,I:0,X:0})}return w};
 if(ev.length){const[a,b,c]=ev[0].k.split('-');
  for(let d=new Date(+a,b-1,+c-1);d<=T;d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)){const k=key(d),td=[];
   for(;i<ev.length&&ev[i].k<=k;i++){const e=ev[i];q[e.n]=(q[e.n]||0)+e.q;f+=e.f;{const w=wl(e.n);w.F+=e.f;w.I+=Math.max(0,e.f);w.X+=e.x}if(!e.f)td.push(e);if(e.p&&!vu.has(e.n))lp[e.n]=e.p}
   let t=0;const vn={};for(const n in q){if(Math.abs(q[n])<1e-7&&!td.some(e=>e.n===n))continue;const x=by.get(n),co=/USDC/.test(n)?'USDC/EUR':x.code||EXTRA[x.isin];const z=co&&px[co]&&px[co][k];if(z){lp[n]=z;vu.add(n)}const pu=x.cl==='Fonds euros'?1:Math.abs(q[n])<1e-7?lp[n]||0:lp[n]||NaN;t+=vn[n]=q[n]*pu;for(const e of td)if(e.n===n)wl(n)[e.q<0?'C':'R']+=e.q*pu}
   for(const[n,w]of W){w.v.push(vn[n]??0);w.f.push(w.F);w.c.push(w.C);w.r.push(w.R);w.i.push(w.I);w.x.push(w.X)}
   dates.push(d);val.push(t);inv.push(f)}
  val[val.length-1]=KO.some(x=>cur.includes(x.c))?NaN:P.part;for(const x of L)if(cur.includes(x.c)&&(x.vf||W.has(x.n)))wl(x.n).v[dates.length-1]=x.ko?NaN:x.v}
 else if(cur.length)dire('Courbe indisponible',"L'onglet Mouvements ne contient aucune opération lisible.");
 /* Ce qui a fait bouger la valeur entre deux jours : versements, cours, frais, intérêts, par ligne */
 const n0=dates.length-1,ix=new Map(dates.map((d,i)=>[key(d),i]));
 /* 24 h : pour chaque ligne, l'avant-dernier cours connu, donc jamais un faux zéro un jour sans cotation */
 const prev=x=>{const co=x.code||EXTRA[x.isin];if(!x.cours||!x.v||!x.d||!px[co])return null;const k1=key(x.d);let k0='';for(const k in px[co])if(k<k1&&k>k0)k0=k;return ix.has(k0)?{i:ix.get(k0),d:x.d,k0,k1,co}:null};
 for(const x of O){const z=PER.includes(x.c)&&prev(x),a=z&&px[z.co][z.k0],b=z&&px[z.co][z.k1],l=x.cl==='Cryptomonnaies'?25:10;if(a&&b&&Math.abs(b/a-1)*100>l)dire('Variation inhabituelle',`${x.s} : ${pc((b/a-1)*100,1)} entre le ${day(dates[z.i])} et le ${day(x.d)}. Vérifie ce cours avant de t'y fier.`)}
 /* Lignes sans aucun cours de clôture : entre deux opérations, elles restent à leur dernier prix d'achat ou de vente */
 const fige=s=>[...W].filter(([n,w])=>{const x=by.get(n),co=/USDC/.test(n)?'USDC/EUR':x.code||EXTRA[x.isin];return x.cl!=='Fonds euros'&&!(co&&px[co])&&w.v.slice(s,-1).some(z=>z>1)}).map(([n])=>by.get(n).s);
 const flouP=[...flou].filter(([n])=>cur.includes(by.get(n).c)).map(([n,m])=>({s:by.get(n).s,c:by.get(n).c,m}));
 const why=s=>{const n=n0,l=[...W].map(([k,w])=>{const x=by.get(k),z=s==null?prev(x):null,o=s==null?(z?z.i:Math.max(0,n-1)):s,v=w.f[n]-w.f[o];return{k,s:x.s,c:x.c,a:w.v[o],b:w.v[n],v,g:w.v[n]-w.v[o]-v,f:w.c[n]-w.c[o],r:w.r[n]-w.r[o],i:w.i[n]-w.i[o],x:w.x[n]-w.x[o],held:x.v>0||x.ko,d0:z&&dates[z.i],d1:z&&z.d}}).sort((a,b)=>b.g-a.g),t=k=>sum(l,x=>x[k]),fr=t('f'),re=t('r');return{l,a:t('a'),b:t('b'),v:t('v'),g:t('g'),fr,re,co:t('g')-fr-re}};
 /* Performance d'un contrat : rendements quotidiens enchaînés, donc sans effet des versements */
 const debut=(ws,s)=>{const V=t=>sum(ws,w=>w.v[t]);let st=s,vide=0;while(st<n0&&V(st)<1)st++;for(let t=st+1;t<=n0;t++)if(V(t)<1)vide++;return{m:vide>5,o:st>s?dates[st]:null}};
 /* Une seule mesure partout : gain / (valeur de départ + achats de la période). Sur « Tout », c'est la colonne Perf de l'onglet Lignes.
    Pour un contrat, l'argent passé d'une ligne à l'autre (x) n'est pas compté deux fois. */
 const perfs=s=>{const w=why(s);return cur.map(c=>{const f=flouP.find(x=>x.c===c);if(f)return{c,h:[],p:null,g:null,f};const l=w.l.filter(x=>x.c===c),g=sum(l,x=>x.g),pj=(q,int)=>{const b=sum(q,x=>x.a+x.i)-(int?sum(q,x=>x.x):0);return b>=1?sum(q,x=>x.g)/b*100:null},
   h=l.filter(x=>x.held).sort((a,b)=>b.b-a.b).map(x=>({s:by.get(x.k).cl==='Fonds euros'?'Fonds euros':x.s,g:x.g,old:by.get(x.k).old,od:x.d1||by.get(x.k).d,...(s==null?{p:x.d0?pj([x]):null,no:!x.d0,d0:x.d0,d1:x.d1}:{p:pj([x]),...debut([W.get(x.k)],s)})})),z=l.filter(x=>!x.held),r={c,g,h,p:pj(l,1),z:sum(z,x=>x.g),nz:z.filter(x=>Math.abs(x.g)>=.005).length,vendu:!O.some(x=>x.c===c)};
   if(s==null){const q=l.filter(x=>x.d0);return q.length?{...r,d0:new Date(Math.min(...q.map(x=>+x.d0))),d1:new Date(Math.max(...q.map(x=>+x.d1)))}:{...r,p:null,no:h.length>0}}
   return{...r,...debut(l.map(x=>W.get(x.k)),s)}})};
 /* Mise à jour du matin */
 let maj=null;for(const r of cs)if(/^Actualis/.test(r.Statut)){const n=num(r['Heure de récupération']);if(n>40000&&n<(Date.now()-new Date(1899,11,30))/DAY+1&&(!maj||n>maj))maj=n}
 if(!maj&&O.some(x=>x.cours))dire('Mise à jour du matin inconnue',"L'heure du dernier passage est absente de l'onglet Cours.");
 const majd=maj?new Date(1899,11,30,0,Math.round(maj*1440)):null;
 const rl={};for(const r of table(v.rel,'Relevés',['Date','Compte','Contrôle'])){const d=date(r.Date);if(!C.some(c=>c.n===r.Compte))continue;if(!d||d>T)dire('Relevé à vérifier',`${r.Compte} : date ${!d?'absente ou illisible':'dans le futur'} dans l'onglet Relevés.`);else if((!rl[r.Compte]||d>=rl[r.Compte].d))rl[r.Compte]={d,ok:r['Contrôle']}}
 const tf=sum(L,x=>x.vf),ctl=Math.abs(tax.t.v+(tax.per?tax.per.v:0)-tf);
  for(const d of['Zone','Secteur','Classe'])expo(d);
 return{anom,ctl,flou,flouP,fige,KO,sansTer,why,perfs,T,L,O,C,K,TOTAL,expo,plan,tax,msci,fees,paid,P,dates,val,inv,bad,majd,rl}};
/* ---------- Lecture ---------- */
const TXT={reseau:'Pas de connexion internet, ou service momentanément indisponible.',onglet:'Un onglet du fichier a été renommé ou supprimé.',structure:'Le fichier a changé : ',calcul:'Le fichier contient une ',vide:'Le fichier ne contient '};
const msg=e=>{const c=e&&e.code,t=TXT[c];return t?t+(['structure','calcul','vide'].includes(c)?e.message||'':''):'Lecture du fichier impossible pour le moment.'};
const dezip=async s=>JSON.parse(await new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
const poser=async v=>{CF=v.cfg;TER=CF.ter;FEE=CF.frais;SEUIL=CF.seuil;WEEKLY=CF.hebdo;EXTRA=CF.extra;PER=CF.courbe;PRIX=v.prix||!PRIX?await dezip(v.prix):PRIX;D=build(v,PRIX);last=Date.now();st={k:'ok',t:new Date()}};
const rate=e=>{st=D?{k:'old',t:st.t||new Date(last),m:msg(e)}:{k:'ko',m:msg(e)}};
const load=async()=>{
 if(busy)return;busy=true;if(!D)st={k:'load'};all();const g=gen;
 try{const r=await Verrou.api('donnees',{s:Verrou.session()});if(g===gen)await poser(r.v)}
 catch(e){if(g!==gen)return;if(e.code==='session'||e.code==='appareil'){busy=false;Verrou.fermer();return}rate(e)}
 if(g===gen){busy=false;all()}};
/* Appelé par l'écran de verrouillage. Montants masqués à chaque déverrouillage (demande du propriétaire) ; l'œil les affiche. */
let gen=0;
window.Appli={ouvrir:async v=>{gen++;busy=false;hid=true;tab='';if(v){try{await poser(v)}catch(e){rate(e)}go()}else{go();load()}},
 vider:()=>{gen++;busy=false;D=null;PRIX=null;at=null;st={k:'load'};opn.clear();if($('dlg').open)$('dlg').close();for(const i of['din','wbody','elist','fees','msci','net','plan','flist','einfo','feen'])$(i).innerHTML='';all()}};
/* ---------- États affichés ---------- */
const noms=l=>{const s=l.map(x=>x.s);return s.length>2?s.slice(0,2).join(', ')+` et ${plus(s.length-2,'autre','autres')}`:s.join(' et ')};
const hm=d=>`${d.getHours()}\u00a0h\u00a0${String(d.getMinutes()).padStart(2,'0')}`;
const status=()=>{
 if(st.k==='load')return['cal','','Lecture de ton fichier…'];
 if(st.k==='ko')return['warn','down',st.m];
 if(st.k==='old')return['warn','down',`Lecture impossible. Tu vois les chiffres lus le ${day(st.t)} à ${hm(st.t)}. ${st.m||''}`];
 if(key(now())!==key(D.T))return['warn','warn',`Chiffres du ${day(D.T)}. Nouvelle lecture en cours…`];
 if(D.KO.length)return['warn','warn',`Total sans ${noms(D.KO)} : cours ou relevé manquant.`];
 const o=D.O.filter(x=>x.old);if(o.length)return['warn','warn',`${plus(o.length,'ligne non actualisée','lignes non actualisées')}. Le dernier cours connu est conservé.`];
 if(D.majd&&Date.now()-D.majd>30*36e5)return['warn','warn',`Mise à jour du matin non passée depuis le ${day(D.majd)}.`];
 const a=D.O.filter(x=>x.cours&&!WEEKLY.includes(x.c)),k=a.filter(x=>x.cl==='Cryptomonnaies'),e=a.filter(x=>x.cl!=='Cryptomonnaies'),du=l=>{const t=l.map(x=>+x.d),a=new Date(Math.min(...t)),b=new Date(Math.max(...t));return+a===+b?'du '+day(a):`du ${day(a)} au ${day(b)}`};
 return['ok','',`${cap([e.length?'cours '+du(e):'',k.length?'cryptos '+du(k):''].filter(Boolean).join(', ')||'aucun cours à suivre')}${Date.now()-last>36e5?`. Fichier lu à ${hm(st.t)}`:''}`]};
const alerts=()=>{const a=[];
 if(st.k==='old')a.push(['warn','down','Lecture du fichier impossible',`Chiffres lus le ${day(st.t)} à ${hm(st.t)}.`,'a-fresh','Date des cours']);
 const w=(t,d)=>a.push(['warn','warn',t,d,'a-fresh','Date des cours']);
 for(const x of D.KO)w(x.cours?'Cours manquant':'Relevé manquant',`${x.s} n'est pas dans le total. Le fichier la compte à son prix d'achat, ce qui n'est pas sa valeur.`);
 const o=D.O.filter(x=>x.old&&x.cours&&!x.fut),fu=D.O.filter(x=>x.fut),re=D.O.filter(x=>x.old&&!x.cours&&!x.fut&&!D.rl[x.c]);if(o.length)w(plus(o.length,'cours non actualisé','cours non actualisés'),o.map(x=>x.s).join(', '));
 if(fu.length)w('Date dans le futur',fu.map(x=>`${x.s} : ${x.d.toLocaleDateString('fr-FR')}`).join(', ')+". Vérifie l'année dans le fichier.");
 if(re.length)w('Relevé à renouveler',re.map(x=>x.s).join(', '));
 if(D.majd&&Date.now()-D.majd>30*36e5)a.push(['warn','warn','Mise à jour du matin non passée',`Dernier passage le ${day(D.majd)} à ${hm(D.majd)}.`,'a-fresh','Date des cours']);
 for(const c in D.rl){const r=D.rl[c],n=dif(D.T,r.d);if(n>(SEUIL[c]||183))a.push(['warn','warn',`Relevé ${c} à renouveler`,`Le dernier date du ${dy(r.d)}.`,'a-fresh','Date des cours']);else if(r.ok!=='OK')w(r.ok?`Écart avec le relevé ${c}`:`Relevé ${c} non contrôlé`,'Voir l\'onglet Relevés du fichier.')}
 for(const x of D.anom)w(...x);
 if(!(D.ctl<=2))w('Totaux à contrôler',ok(D.ctl)?`Écart de ${eur(D.ctl)} entre les onglets Lignes et Fiscalité.`:"Le total de l'onglet Fiscalité est vide ou illisible.");
 if(D.bad.length)w('Courbe à contrôler','Quantités différentes entre les onglets Lignes et Mouvements : '+D.bad.join(', '));
 const g=new Map();for(const p of D.plan)if(dif(p.d,D.T)<=7){const k=key(p.d)+p.c;g.has(k)?g.get(k).m+=p.m:g.set(k,{...p})}
 for(const p of g.values()){const n=dif(p.d,D.T);a.push(['cal','',`Versement de ${eur(p.m)} le ${day(p.d)}`,`${p.c}, ${n===0?"aujourd'hui":n===1?'demain':'dans '+n+' jours'}`,'a-plan','Versements à venir'])}
 return a};
/* ---------- Écrans ---------- */
let geo=null;
const N=()=>D.val.length-1,from=()=>{const n=N(),T=D.T;if(per==='1J')return Math.max(0,n-7);const m={'1M':1,'6M':6,'1A':12}[per];return m?Math.max(0,n-dif(T,new Date(T.getFullYear(),T.getMonth()-m,Math.min(T.getDate(),new Date(T.getFullYear(),T.getMonth()-m+1,0).getDate())))):0};
const seg=(id,o,c,fn)=>{$(id).innerHTML=o.map(([k,t])=>`<button data-k="${k}" aria-pressed="${k===c}">${t}</button>`).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(b){fn(b.dataset.k);all();$(id).querySelector(`[data-k="${b.dataset.k}"]`).focus({preventScroll:true})}}};
const row=(a,b,c,d)=>`<div class="row"><span><b>${a}</b>${b}</span><span><b>${c}</b>${d}</span></div>`;
const it=(k,t,d,v)=>`<li><button class="row" data-a="${k}" data-t="${t}"><span><b>${t}</b><small>${d}</small></span><span><b>${v}</b></span>${chev}</button></li>`;
// Contrats comptés dans le total mais pas dans la courbe ni dans le gain
const hors=()=>D.C.filter(c=>!D.P.n.includes(c.n)).map(c=>c.n),liste=l=>l.length>1?l.slice(0,-1).join(', ')+' et '+l.at(-1):l.join('');
const head=()=>{
 if(!D){$('lab').textContent='Patrimoine total';$('total').textContent=st.k==='load'?'…':'Indisponible';$('sub').textContent='';return}
 const n=N(),s=from();
 $('lab').className=D.KO.length?'warn':'soft';$('sub').style.minHeight=at!=null?$('sub').getBoundingClientRect().height+'px':'';if(at!=null){$('lab').className='soft';$('lab').textContent=D.P.n.join(', ');$('total').textContent=eur(D.val[at]);$('sub').innerHTML=`<span>${dy(D.dates[at])}</span>`}
 else{const g=n>0?D.why(per==='1J'?null:s).g:null,ho=esc(liste(hors()));$('lab').textContent=D.KO.length?`Total sans ${noms(D.KO)}`:'Patrimoine total';$('total').textContent=eur(D.TOTAL);
  $('sub').innerHTML=D.flouP.length?`<span class="warn">Gain non affiché : ${esc(noms(D.flouP))} à vérifier</span>`:!ok(g)?'<span class="soft">Gain non calculable</span>':n>0?`<button class="why" id="why" aria-haspopup="dialog" aria-label="Pourquoi ça a bougé : ${sg(g)}${ho?`, hors ${ho}`:''}"><span class="${cl(g)}">${sg(g)}</span> <span class="soft">${{'1J':'entre les deux derniers cours','1M':'sur 1 mois','6M':'sur 6 mois','1A':'sur 1 an',Max:'depuis '+D.dates[0].toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}[per]}, hors versements</span>${chev}${ho?`<span class="soft small hors">Hors ${ho}</span>`:''}</button>`:''}
 const c=$('chart');if(n<1){c.removeAttribute('aria-valuetext');return}c.setAttribute('aria-valuemin',0);c.setAttribute('aria-valuemax',n);c.setAttribute('aria-valuenow',at??n);c.setAttribute('aria-valuetext',dy(D.dates[at??n])+' : '+eur(D.val[at??n]))};
const draw=()=>{const c=$('chart'),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(!D||D.val.length<2){c.innerHTML='';return}
 const n=N(),s=from(),v=D.val.slice(s),vf=v.filter(ok),lo=Math.min(...vf),hi=Math.max(...vf),X=i=>(i-s)/(n-s)*(w-14),Y=x=>18+(hi-x)/((hi-lo)||1)*(h-56);geo={s,w};
 if(!vf.length){c.innerHTML='';return}let fin=n;while(!ok(D.val[fin]))fin--;
 const p='M'+v.map((x,i)=>ok(x)?X(i+s).toFixed(1)+' '+Y(x).toFixed(1):'').filter(Boolean).join('L'),k=at!=null&&ok(D.val[at])?at:fin;
 c.innerHTML=`<path d="${p}L${X(fin).toFixed(1)} ${h}L0 ${h}Z" fill="#8496ff" opacity=".13"/><path d="${p}" fill="none" stroke="#8496ff" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>`+(at!=null?`<path d="M${X(k)} 0V${h}" stroke="#a9b3cb" stroke-width="1"/>`:'')+`<circle cx="${X(k)}" cy="${Y(D.val[k])}" r="6" fill="#8496ff" stroke="#0b1120" stroke-width="3"/>`};
const move=x=>{if(!geo||!D)return;const n=N(),r=$('chart').getBoundingClientRect();at=Math.max(geo.s,Math.min(n,Math.round(geo.s+(x-r.left)/(geo.w-14)*(n-geo.s))));draw();head()};
const end=()=>{if(at!=null){at=null;draw();head()}};
const sheet=(id,t)=>{for(const p of document.querySelectorAll('.pane'))p.hidden=p.id!==id;$('dt').textContent=t;$('dlg').showModal();$('dlg').scrollTop=0};
const vieux=(x,f)=>`<small class="warn">${!x.d?'Non actualisé, date inconnue':x.d>D.T?`Date à vérifier : ${dy(x.d)}`:`Non actualisé depuis le ${f(x.d)}`}</small>`;
const fr=x=>x.ko?`<small class="warn">${x.cours?'Cours':'Relevé'} manquant</small>`:x.old?vieux(x,day):`<small>${x.cours?'Cours':'Relevé'} du ${day(x.d)}</small>`;
const pf=(x,l)=>`<small class="${cl(x)}">${pc(x,1)}</small>`;
const big=t=>`<p style="font-size:40px;line-height:1.1;font-weight:700;letter-spacing:-.03em">${t}</p>`;
const ouv=c=>c.o?'Ouvert le '+c.o.toLocaleDateString('fr-FR'):CF.sansOuverture.includes(c.n)&&c.f?'1re\u00a0opération\u00a0: '+c.f.toLocaleDateString('fr-FR'):'Ouverture à compléter';
const ann=c=>c.r!=null?`<small class="${cl(c.r)}">${pc(c.r,1)} par an</small>`:ok(c.p)?`<small class="${cl(c.p)}">${pc(c.p,1)} au total</small>`:'<small>Gain non affiché</small>';
const gp=(g,p)=>g==null?'<small>Gain non affiché</small>':`<small class="${cl(g)}">${sg(g)} · ${pc(p,1)}</small>`;
const openC=n=>{const c=D.K.find(x=>x.n===n);if(!c)return;const vd=c.g==null?0:c.g-sum(c.l,x=>x.g),pq=c.l.filter(x=>D.flou.has(x.n)),est=c.l.filter(x=>x.est);
 $('din').innerHTML=big(eur(c.v))+(c.g==null?`<p class="warn">${c.ko.length?`Sans ${esc(noms(c.ko))}. `:''}Gain non affiché : ${esc(pq.map(x=>x.s+', '+D.flou.get(x.n)).join(' ; ')||'une ligne vendue est à vérifier')}.</p>`:`<p class="${cl(c.g)}">${sg(c.g)}${c.p==null?'':` (${pc(c.p,1)})`} <span class="soft">depuis l'origine</span></p>`)+`<ul class="card" style="margin-top:20px"><li>${row('Performance par an',c.r!=null?'<small>Moyenne à ce jour, avant impôts</small>':`<small>${c.err?'Non calculable pour le moment':c.court?"Affichée après un an d'historique":'Dates des versements à compléter'}</small>`,c.r!=null?`<span class="${cl(c.r)}">${pc(c.r,1)}</span>`:'–','')}</li>${c.o||!CF.sansOuverture.includes(c.n)?`<li>${row('Ouverture','',c.o?dy(c.o):'À compléter','')}</li>`:''}${c.f?`<li>${row(CF.sansOuverture.includes(c.n)?'Première opération':'Premier versement','',dy(c.f),'')}</li>`:''}${c.one?`<li>${row('Valeur du relevé','',day(c.l[0].d),c.l[0].old?'<small class="warn">Non actualisé</small>':'')}</li>`:''}</ul>${c.one?'':`<h2>Lignes</h2><ul class="card">${c.l.map(x=>`<li>${row(esc(x.s),fr(x),eur(x.v),gp(x.g,x.p))}</li>`).join('')}${Math.abs(vd)>=.5?`<li>${row('Lignes vendues','<small>Gain déjà réalisé</small>','',`<small class="${cl(vd)}">${sg(vd)}</small>`)}</li>`:''}</ul><p class="note">% : gain depuis l'origine, ventes comprises, divisé par le total acheté.</p>`}${est.length?`<p class="note">${esc(est.map(x=>x.s+' : '+plus(x.est,'achat programmé compté','achats programmés comptés')).join(', '))} d'après le calendrier, pas encore confirmé par un relevé.</p>`:''}`;sheet('din',c.n)};
const wper=()=>({'1J':'Entre les deux derniers cours','1M':'Sur 1 mois','6M':'Sur 6 mois','1A':'Sur 1 an',Max:'Depuis le début'})[per];
const drawWhy=()=>{
 if(D.flouP.length){$('wbody').innerHTML='<p>Gain non affiché, car il serait faux.</p><ul class="card" style="margin-top:20px">'+D.flouP.map(x=>`<li>${row(esc(x.s),`<small>${esc(cap(x.m))}</small>`,'','')}</li>`).join('')+'</ul>';return}
 const s=from(),j=per==='1J',w=D.why(j?null:s),up=w.l.filter(x=>x.g>=.5),dn=w.l.filter(x=>x.g<=-.5).reverse(),mx=Math.max(1,...w.l.map(x=>Math.abs(x.g)).filter(ok)),fg=j?[]:D.fige(s);
 const li=(t,l,c)=>{if(!l.length)return'';const a=l.slice(0,5),o=l.slice(5),b=(k,d,g)=>`<li><div class="bar ${c}"><span>${esc(k)} <span class="soft small">${esc(d)}</span></span><b class="${cl(g)}">${sg(g)}</b><i style="--w:${Math.min(100,Math.abs(g)/mx*100)}%"></i></div></li>`;
  return`<h2>${t}</h2><ul class="card">${a.map(x=>b(x.s,x.c+(x.held?'':', vendu'),x.g)).join('')}${o.length?`<li>${row(o.length>1?o.length+' autres lignes':'1 autre ligne','',`<span class="${c}">${sg(sum(o,x=>x.g))}</span>`,'')}</li>`:''}</ul>`};
 const z=(k,d,x)=>Math.abs(x)<.5?'':`<li>${row(k,d,`<span class="${cl(x)}">${sg(x)}</span>`,'')}</li>`;
 $('wbody').innerHTML=big(`<span class="${cl(w.g)}">${sg(w.g)}</span>`)+`<p class="soft">${wper()}, hors versements</p><ul class="card" style="margin-top:20px"><li>${row('Valeur au départ',`<small>${j?'Cours précédents':dy(D.dates[s])}</small>`,eur(w.a),'')}</li>${Math.abs(w.v)<.5?'':`<li>${row(w.v<0?'Retraits':'Versements','<small>Ton argent, pas un gain</small>',sg(w.v),'')}</li>`}${z('Effet des cours','',w.co)}${z('Intérêts et bonus','',w.re)}${z('Frais prélevés','<small>Contrat et réseau</small>',w.fr)}<li>${row(D.O.some(x=>x.old)?'Dernière valeur connue':"Valeur aujourd'hui",hors().length?`<small>Hors ${esc(liste(hors()))}</small>`:'',eur(w.b),'')}</li></ul>`+li('Ce qui a aidé',up,'up')+li('Ce qui a pesé',dn,'down')+`<p class="note">${D.P.n.join(', ')} : ${Math.round(D.P.part/D.TOTAL*100)}\u00a0% du total. Frais des fonds déjà compris dans les cours.${fg.length?` Sans cours quotidien, comptées à leur dernier prix d'opération : ${esc(fg.join(', '))}.`:''}</p>`};
const fraicheur=()=>{const s=status();$('fresh').innerHTML=ic(I[s[0]])+`<span>${esc(s[2])}</span>`;$('fresh').className='fresh '+s[1];return s};
const all=()=>{
 $('hide').innerHTML=ic(hid?I.off:I.eye);$('hide').setAttribute('aria-label',hid?'Afficher les montants':'Masquer les montants');
 head();draw();const pp=[['1J','24\u00a0h'],['1M','1 mois'],['6M','6 mois'],['1A','1 an'],['Max','Tout']],pf2=k=>{per=k;at=null};seg('per',pp,per,pf2);if(D&&D.val.length>1){seg('wper',pp,per,pf2);drawWhy()}
 const s=fraicheur();
 $('retry').innerHTML=st.k==='ko'||st.k==='old'?`<button id="re" class="seg" style="width:100%;min-height:48px;justify-content:center;align-items:center;margin-top:12px;font-weight:600">${busy?'Lecture en cours…':'Réessayer'}</button>`:'';if($('re'))$('re').onclick=load;
 const al=D?alerts():[];
 $('nav').innerHTML=[['accueil','Accueil'],['contrats','Contrats'],['analyse','Analyse'],['alertes','Alertes']].map(([k,t])=>`<a href="#${k}"${k===tab?' aria-current="page"':''}>${ic(I[k])}<span>${t}</span>${k==='alertes'&&al.length?`<em aria-label="${al.length} alerte${al.length>1?'s':''}">${al.length}</em>`:''}</a>`).join('');
 for(const i of['chart','per','perim','perfs','next'])$(i).style.visibility=D?'':'hidden';
 if(!D){$('csum').textContent=s[2];for(const i of['vue','clist','menu','alist','fbtn','next','perim','perfs'])$(i).innerHTML='';return}
 const J=per==='1J',no=hors(),dc=d=>d.toLocaleDateString('fr-FR',{day:'numeric',month:'short',...an(d)}).replace(' ','\u00a0'),cb=D.bad.length?'Courbe à contrôler : voir Alertes.':D.val.length<2?'Courbe indisponible : voir Alertes.':J?'Un cours par jour : courbe sur 7 jours.':'';
 $('perim').textContent=cb;$('perim').hidden=!cb;$('perim').classList.toggle('warn',!!cb&&!cb.startsWith('Un'));$('pnote').hidden=false;
 const val=x=>x.p==null?`<b class="soft">–</b><small>${x.f?'Gain non affiché':x.no?'Sans cours quotidien':'Non calculable'}</small>`:`<b class="${Math.abs(x.g)<.5?'soft':cl(x.g)}">${sg(x.g)}</b><small class="${cl(x.p)}">${pc(x.p,1)}</small>`,quand=x=>x.f?`<small class="warn">${esc(x.f.s)} : ${esc(x.f.m)}</small>`:x.old?vieux({d:x.od},dc):x.vendu?'<small>Tout vendu</small>':x.m?'<small>Détenu en plusieurs fois</small>':x.o?`<small>Depuis le ${dy(x.o)}</small>`:'';
 $('perfs').innerHTML=D.perfs(J?null:from()).map(x=>{const on=opn.has(x.c);return`<li><button class="row" data-o="${esc(x.c)}" aria-expanded="${on}"><span><b>${esc(x.c)}</b>${x.d0&&!x.vendu?`<small>Du ${dc(x.d0)} au ${dc(x.d1)}</small>`:quand(x)}</span><span>${val(x)}</span>${chev}</button>${on?`<ul class="lig">${x.h.map(y=>`<li class="row"><span><b>${esc(y.s)}</b>${quand(y)}</span><span>${val(y)}</span></li>`).join('')}${x.nz?`<li class="row"><span><b>${x.nz>1?'Lignes vendues':'Ligne vendue'}</b></span><span><b class="${Math.abs(x.z)<.5?'soft':cl(x.z)}">${sg(x.z)}</b></span></li>`:''}</ul>`:''}</li>`}).join('')+(no.length?`<li><div class="row"><span><b>${esc(no.join(', '))}</b><small>Hors courbe : peu d'historique</small></span><span><b class="soft">–</b></span></div></li>`:'');
 const ab=a=>`<button class="row" data-a="${a[4]}" data-t="${a[5]}"><span class="${a[1]}" style="flex:none;display:flex">${ic(I[a[0]])}</span><span style="flex:1;text-align:left;white-space:normal"><b>${esc(a[2])}</b><small>${esc(a[3]).replace(/ ([:;»])/g,'\u00a0$1')}</small></span>${chev}</button>`;
 $('next').innerHTML=al.length?ab(al[0]):`<div class="row"><span style="flex:none;display:flex">${ic(I.ok)}</span><span style="flex:1;text-align:left"><b>Rien à signaler</b></span></div>`;
 $('alist').innerHTML=al.map(a=>`<li>${ab(a)}</li>`).join('')||'<li><div class="row"><span><b>Rien à signaler</b></span></div></li>';
 $('csum').textContent=D.KO.length?`${eur(D.TOTAL)}, sans ${noms(D.KO)}`:`${eur(D.TOTAL)} au total`;
 seg('vue',[['c','Contrats'],['l','5 plus grosses lignes']],vue,k=>{vue=k});
 $('clist').innerHTML=vue==='l'?[...D.O].sort((a,b)=>b.v-a.v).slice(0,5).map(x=>`<li>${row(esc(x.s),x.old||x.ko?fr(x):`<small>${esc(x.c)}</small>`,eur(x.v),x.g==null?'<small>Gain non affiché</small>':pf(x.p))}</li>`).join(''):D.K.map(c=>`<li><button class="row" data-c="${esc(c.n)}"><span><b>${esc(c.n)}</b>${c.ko.length?`<small class="warn">Sans ${esc(noms(c.ko))}</small>`:c.l.some(x=>x.old)?'<small class="warn">Non actualisé</small>':`<small>${ouv(c)}</small>`}</span><span><b>${eur(c.v)}</b>${ann(c)}</span>${chev}</button></li>`).join('');
 $('cnote').hidden=vue!=='c';
 /* Analyse */
 const z=D.expo('Zone')[0],ft=D.fees.length?sum(D.fees,x=>x.v):null,m=D.msci,t=D.tax,ta=t.an&&t.an<D.T.getFullYear(),none=D.C.filter(c=>!(c.n in FEE)&&!CF.sansFrais.includes(c.n)).map(c=>c.n);
 $('menu').innerHTML=it('a-exp','Exposition réelle',z?esc(z.n)+' en tête':'Indisponible',z?pc(z.v/D.TOTAL*100):'–')+it('a-fees','Frais par an',none.length?'Hors '+esc(none.join(', ')):D.sansTer.length?'Estimation incomplète':'Estimation',eur(ft))+it('a-msci','Rendement par an','MSCI World : '+pc(m.rb,1),`<span class="${cl(m.r)}">${pc(m.r,1)}</span>`)+it('a-net',"Net d'impôts",ta?`<span class="warn">Taux d'impôt de ${t.an}</span>`:'Si tout est vendu, hors PER',eur(t.t.net));
 seg('exp',[['Zone','Pays'],['Secteur','Secteurs'],['Classe','Types']],exp,k=>{exp=k});
 const ex=D.expo(exp),op=[...document.querySelectorAll('#elist details[open]')].map(d=>d.dataset.n);
 $('einfo').textContent=!ex.length?'Indisponible : aucune ligne valorisée.':`${ex[0].n} : ${pc(ex[0].v/D.TOTAL*100)} de ton patrimoine, à travers ${ex[0].l.length} ligne${ex[0].l.length>1?'s':''}. Touche une barre pour le détail.${D.KO.length?` Sans ${noms(D.KO)}.`:''}`;
 $('elist').innerHTML=ex.map(x=>`<li><details data-n="${esc(x.n)}"${op.includes(x.n)?' open':''}><summary class="bar"><span>${esc(x.n)}</span><b>${pc(x.v/D.TOTAL*100)}</b><i style="--w:${x.v/ex[0].v*100}%"></i></summary>${x.l.map(([n,v])=>`<p><span>${esc(n)}</span><span>${eur(v)}</span></p>`).join('')}</details></li>`).join('');
 $('fees').innerHTML=`<div class="lead"><b>${eur(ft)} par an</b><span class="soft">${D.sansTer.length?'Estimation incomplète.':'Estimation au plus haut, frais du contrat et des fonds compris.'}</span></div>`+D.fees.map(x=>`<div class="bar"><span>${esc(x.n)} <span class="soft small">${(x.v/x.t*100).toFixed(2).replace('.',',')}\u00a0%</span></span><b>${eur(x.v)}</b><i style="--w:${x.v/D.fees[0].v*100}%"></i></div>`).join('');
 $('feen').textContent=`${none.length?none.join(', ')+' : frais non renseignés. ':''}${D.sansTer.length?'Frais inconnus ou cours manquant, non comptés : '+D.sansTer.join(', ')+'. ':''}${CF.noteFrais} ${CF.notePreleves} : ${eur(D.paid)} déjà prélevés en parts sur 12 mois.`;
 const ec=ok(m.me)&&ok(m.etf)?m.me-m.etf:null;
 $('msci').innerHTML=row(esc(CF.libelleMoi),`<small>${pc(m.r,1)} par an</small>`,eur(m.me),'')+row('MSCI World',`<small>${pc(m.rb,1)} par an${m.d?', cours du '+day(m.d):''}</small>`,eur(m.etf),'')+row('Écart','',ec==null?'–':`<span class="${cl(ec)}">${sg(ec)}</span>`,'');
 const li=(r,n,d)=>row(esc(n),d||`<small>Impôts : ${eur(r.i)}</small>`,eur(r.net),'');
 $('net').innerHTML=t.l.map(r=>li(r,r.n.split(',')[0])).join('')+li(t.t,'Total hors PER')+(t.per?li(t.per,t.per.n,"<small>Théorique, bloqué jusqu'à la retraite</small>"):'');
 $('netan').textContent=ta?`Taux d'impôt relevés en ${t.an} : à confirmer pour ${D.T.getFullYear()}.`:'';
 /* Versements par date */
 const pt=sum(D.plan,p=>p.m),gd=new Map();for(const p of D.plan){const k=key(p.d);if(!gd.has(k))gd.set(k,[]);gd.get(k).push(p)}
 $('plan').innerHTML=big(eur(pt))+'<p class="soft">Prochaine échéance de chaque plan</p>'+[...gd.values()].map(l=>`<h2 style="display:flex;justify-content:space-between;gap:12px;font-size:19px;margin:26px 0 10px"><span>${cap(l[0].d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',...an(l[0].d)}))}</span><span class="soft" style="font-weight:500">${eur(sum(l,p=>p.m))}</span></h2><ul class="card">${l.map(p=>`<li>${row(esc(p.s),`<small>${esc(p.c)}</small>`,eur(p.m),'')}</li>`).join('')}</ul>`).join('')+'<p class="note">Montants prévus, d\'après l\'onglet DCA auto. Même calendrier chaque mois ensuite.</p>';
 $('fbtn').innerHTML=it('a-plan','Versements à venir',D.plan.length?plus(D.plan.length,'achat programmé','achats programmés'):'Aucun achat programmé',eur(pt))+it('a-fresh','Date des cours',s[0]==='ok'?'Tout est à jour':'<span class="warn">À vérifier</span>','');
 $('flist').innerHTML=D.C.map(c=>{const o=c.l.some(x=>x.old),q=c.l.filter(x=>x.cours),a=q.length?q:c.l,o2=c.ko.length,d=a.some(x=>!x.d)?null:new Date(Math.min(...a.map(x=>+x.d))),mm=q.length?c.l.filter(x=>!x.cours):[];return`<li>${row(esc(c.n),`<small>${q.length?(WEEKLY.includes(c.n)?'Cours chaque semaine':'Cours chaque jour'):'Sur relevé'}${mm.map(x=>'<br>'+esc(x.s)+' : relevé du '+day(x.d)).join('')}</small>`,cap(day(d)),`<small class="${o||o2?'warn':''}">${o2?(q.length?'Cours manquant':'Relevé manquant'):o?'Non actualisé':'À jour'}</small>`)}</li>`}).join('')+(st.t?`<li><div class="row"><span><b>Fichier lu</b></span><span><b>${day(st.t)}</b><small>${hm(st.t)}</small></span></div></li>`:'')};
const TABS=['accueil','contrats','analyse','alertes'];
const go=()=>{const h=location.hash.slice(1),k=TABS.includes(h)?h:'accueil',ch=k!==tab;tab=k;at=null;if($('dlg').open)$('dlg').close();for(const x of TABS)$('p-'+x).hidden=x!==k;all();if(ch)scrollTo(0,0)};
/* ---------- Gestes ---------- */
$('cx').innerHTML=ic(I.x);$('cx').onclick=()=>$('dlg').close();
for(const i of['menu','fbtn','next','alist'])$(i).onclick=e=>{const b=e.target.closest('[data-a]');if(b)sheet(b.dataset.a,b.dataset.t)};
$('sub').onclick=e=>{if(e.target.closest('#why'))sheet('a-why','Pourquoi ça a bougé')};
$('perfs').onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;const k=b.dataset.o;opn.has(k)?opn.delete(k):opn.add(k);all();[...$('perfs').querySelectorAll('[data-o]')].find(x=>x.dataset.o===k).focus({preventScroll:true})};
$('clist').onclick=e=>{const b=e.target.closest('[data-c]');if(b)openC(b.dataset.c)};
$('hide').onclick=()=>{hid=!hid;try{localStorage.setItem('masquer',hid?'1':'0')}catch(e){}all()};
const ch=$('chart');let down=false;
ch.addEventListener('pointerdown',e=>{down=true;move(e.clientX)});
ch.addEventListener('pointermove',e=>{if(down||e.pointerType==='mouse')move(e.clientX)});
for(const t of['pointerup','pointercancel','pointerleave','blur'])ch.addEventListener(t,()=>{down=false;end()});
ch.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d&&D&&geo){e.preventDefault();at=Math.max(geo.s,Math.min(N(),(at??N())+d*(e.shiftKey?30:1)));draw();head()}});
$('dlg').addEventListener('click',e=>{if(e.target===$('dlg'))$('dlg').close()});
addEventListener('hashchange',go);
const ro=new ResizeObserver(draw);ro.observe(ch);
/* Appli laissée ouverte : relire le fichier au changement de jour, et dire l'heure de lecture au bout d'une heure */
setInterval(()=>{if(!D||busy||document.hidden||!Verrou.session())return;key(now())!==key(D.T)?load():fraicheur()},6e4);
$('sec').innerHTML=ic(I.cle);$('sec').onclick=()=>sheet('a-sec','Sécurité');
all();
}
