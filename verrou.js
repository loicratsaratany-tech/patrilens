/* Écran de verrouillage. Le code n'est jamais vérifié ni conservé ici : le gardien décide. */
window.Verrou=(()=>{
const $=i=>document.getElementById(i),B=document.body,V=$('verrou'),CLE='patrilens-appareil';
let s='',cache=0,etape='',saisie='',envoi=false,tour=0;
const lireCle=()=>{try{return localStorage.getItem(CLE)||''}catch(e){return''}};
const ecrireCle=x=>{try{x?localStorage.setItem(CLE,x):localStorage.removeItem(CLE)}catch(e){}};
/* Demande de mail en cours : gardée 10 minutes, car l'iPhone peut fermer l'appli pendant la lecture du mail */
const DEM='patrilens-demande';
const demande=x=>{try{if(x!==undefined){x?localStorage.setItem(DEM,JSON.stringify(x)):localStorage.removeItem(DEM)}const d=JSON.parse(localStorage.getItem(DEM));return d&&d.fin>Date.now()?d:null}catch(e){return null}};
const api=async(a,q)=>{let r;
 if(!window.GARDIEN)throw{code:'config'};
 try{const x=await fetch(window.GARDIEN,{method:'POST',body:JSON.stringify({a,...q}),credentials:'omit',signal:AbortSignal.timeout(60000)});r=await x.json()}catch(e){throw{code:'reseau'}}
 if(r.err)throw{code:r.err,reste:r.reste};return r};
const T={reseau:'Connexion impossible. Vérifie internet puis réessaie.',occupe:'Service occupé. Réessaie dans quelques secondes.',trop:'Trop de mails demandés. Réessaie dans une heure, ou demain.',facile:'Code trop facile à deviner. Évite les suites et les chiffres identiques.',expire:'Ce code a expiré. Demande un nouveau mail.',config:"L'appli n'est pas encore reliée à ton fichier.",session:'Session terminée. Entre ton code.'};
const essais=n=>`Il reste ${n} essai${n>1?'s':''}.`;
const err=e=>e.code==='pin'?'Code faux. '+essais(e.reste):e.code==='code'?'Ce code ne correspond pas. '+essais(e.reste):T[e.code]||'Un problème est survenu. Réessaie.';
const cadre=(t,aide,corps,e)=>{V.innerHTML=`<img src="icone-180.png" alt=""><h1>${t}</h1><p class="aide${e?' err':''}" id="aide" role="status">${e||aide}</p>${corps}`};
const montrer=()=>{B.classList.add('ferme')};
const liens=l=>l.map(([id,t])=>`<button class="lien" id="${id}">${t}</button>`).join('');
/* Pavé à 4 chiffres : fn(code) est appelé au quatrième chiffre */
let surCode=null;
const pave=(nom,t,aide,l,fn,e)=>{etape='pin';saisie='';surCode=fn;tour++;
 cadre(t,aide,`<div class="pts" aria-hidden="true">${'<i></i>'.repeat(4)}</div><div class="pave" id="pave">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-n="${n}">${n}</button>`).join('')}<span></span><button data-n="0">0</button><button class="nu" data-n="x" aria-label="Effacer le dernier chiffre">Effacer</button></div><div>${liens(l)}</div>`,e);montrer()};
const points=()=>[...V.querySelectorAll('.pts i')].forEach((x,i)=>x.classList.toggle('on',i<saisie.length));
const attente=x=>{envoi=x;const p=$('pave');if(p)p.setAttribute('aria-busy',x)};
const touche=async n=>{if(envoi||etape!=='pin')return;
 if(n==='x'){saisie=saisie.slice(0,-1);points();return}
 if(saisie.length>3)return;saisie+=n;points();if(saisie.length<4)return;
 const c=saisie,k=tour;attente(true);$('aide').className='aide';$('aide').textContent='Vérification…';
 try{await surCode(c)}catch(x){if(k===tour){saisie='';points();$('aide').className='aide err';$('aide').textContent=err(x)}}
 attente(false)};
V.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b)touche(b.dataset.n)});
addEventListener('keydown',e=>{if(!B.classList.contains('ferme')||etape!=='pin'||e.metaKey||e.ctrlKey)return;if(/^\d$/.test(e.key))touche(e.key);else if(e.key==='Backspace')touche('x')});
const entrer=r=>{if(r.d)ecrireCle(r.d);s=r.s;etape='';V.innerHTML='';B.classList.remove('ferme');cache=0;Appli.ouvrir(r.v)};
/* Écrans */
const ouvrir=e=>{pave('ouvrir','Entre ton code','',[['oubli','Code oublié ?']],async c=>{
  try{entrer(await api('ouvrir',{d:lireCle(),pin:c}))}
  catch(x){if(x.code==='bloque')return accueil('5 codes faux : cet appareil est bloqué. Passe par le mail.',1);if(x.code==='appareil'){ecrireCle('');return accueil("Cet appareil n'est plus reconnu. Passe par le mail.")}throw x}},e);
 $('oubli').onclick=()=>accueil('',1)};
const accueil=(e,oubli)=>{etape='mail';tour++;
 cadre(oubli?'Code oublié':'Premier accès',oubli?'Je t\'envoie un code de vérification par mail. Tu choisiras ensuite un nouveau code à 4 chiffres.':'Pour reconnaître cet appareil, un code de vérification est envoyé à ton adresse mail.',
  `<button class="act" id="env">Recevoir le mail</button><div>${liens(oubli&&lireCle()?[['ret','Retour']]:[])}</div>`,e);montrer();
 if($('ret'))$('ret').onclick=()=>ouvrir();
 $('env').onclick=async()=>{const b=$('env'),k=tour;b.disabled=true;b.textContent='Envoi en cours…';
  try{const r=await api('demander');if(k===tour){demande({r:r.r,oubli:oubli?1:0,fin:Date.now()+6e5});mail(r.r,oubli)}}catch(x){if(k===tour)accueil(err(x),oubli)}}};
const mail=(r,oubli)=>{etape='code';tour++;
 cadre('Regarde tes mails','Entre le code à 8 chiffres. Il est valable 10 minutes. Pense aux indésirables.',`<input id="mc" inputmode="numeric" autocomplete="one-time-code" maxlength="11" aria-label="Code reçu par mail"><button class="act" id="val">Valider</button><div>${liens([['ret','Demander un autre mail']])}</div>`);montrer();$('mc').focus();
 $('ret').onclick=()=>{demande(null);accueil('',oubli)};
 const go=async()=>{const c=$('mc').value.replace(/\D/g,''),a=$('aide'),b=$('val'),k=tour;if(b.disabled)return;if(c.length!==8){a.className='aide err';a.textContent='Le code du mail contient 8 chiffres.';return}
  b.disabled=true;a.className='aide';a.textContent='Vérification…';
  try{const x=await api('verifier',{r,code:c});demande(null);if(k!==tour)return;x.existe&&!oubli?associer(x.t):choisir(x.t)}
  catch(x){if(k!==tour)return;if(x.code==='expire'){demande(null);return accueil(err(x),oubli)}b.disabled=false;a.className='aide err';a.textContent=err(x);$('mc').value=''}};
 $('val').onclick=go;$('mc').oninput=()=>{if($('mc').value.replace(/\D/g,'').length===8)go()};$('mc').onkeydown=e=>{if(e.key==='Enter')go()}};
const associer=t=>{pave('associer','Entre ton code','Celui que tu utilises déjà.',[['oubli','Code oublié ?']],async c=>{
  try{entrer(await api('associer',{t,pin:c}))}catch(x){if(x.code==='expire')return accueil(err(x));throw x}});
 $('oubli').onclick=()=>choisir(t)};
/* Choix d'un nouveau code, saisi deux fois */
const deuxFois=(titre,l,fin,e)=>{pave('un',titre,'4 chiffres. Évite ta date de naissance et ton code de carte.',l,async a=>{
  if(/^(\d)\1{3}$/.test(a)||'01234567890'.includes(a)||'09876543210'.includes(a))throw{code:'facile'};
  pave('deux','Entre-le encore une fois','Pour vérifier.',l,async b=>{if(a!==b)return deuxFois(titre,l,fin,'Les deux codes sont différents. Recommence.');await fin(a)});brancher(l)},e);brancher(l)};
const brancher=l=>{for(const[id,,f]of l)$(id).onclick=f};
const choisir=t=>deuxFois('Choisis ton nouveau code',[],async p=>{try{entrer(await api('definir',{t,pin:p}))}catch(x){if(x.code==='expire')return accueil(err(x),1);throw x}});
const retour=()=>{etape='';tour++;V.innerHTML='';B.classList.remove('ferme')};
const changer=()=>{$('dlg').close();const l=[['ann','Annuler',retour]];
 pave('ancien','Ton code actuel','',l,async a=>{const n=e=>deuxFois('Choisis ton nouveau code',l,async p=>{
   try{await api('changer',{d:lireCle(),s,pin:a,nouveau:p});cadre('Code modifié','Utilise-le dès la prochaine ouverture.','<button class="act" id="fin">Continuer</button>');etape='';$('fin').onclick=retour}
   catch(x){if(x.code==='pin')return debut('Ton code actuel était faux. '+essais(x.reste));if(x.code==='bloque'){fermer();return accueil('5 codes faux : cet appareil est bloqué. Passe par le mail.',1)}if(x.code==='session')return fermer(T.session);throw x}},e);n()});brancher(l);
 const debut=e=>{changer();$('aide').className='aide err';$('aide').textContent=e}};
const fermer=e=>{const x=s;s='';Appli.vider();if(x)api('fermer',{s:x}).catch(()=>{});lireCle()?ouvrir(e):accueil(e)};
/* Arrière-plan : on cache tout de suite, on verrouille au bout de 2 minutes */
document.addEventListener('visibilitychange',()=>{if(!s)return;
 if(document.hidden){cache=Date.now();if(!etape&&!V.innerHTML)V.innerHTML='<img src="icone-180.png" alt="">';montrer()}
 else if(Date.now()-cache>120000)fermer();
 else if(!etape&&!$('fin'))retour()});
return{api,session:()=>s,fermer,demarrer(){
 $('s-chg').onclick=changer;$('s-ver').onclick=()=>fermer();$('s-oub').onclick=()=>{fermer();accueil('',1)};
 const q=demande();window.GARDIEN?q?mail(q.r,q.oubli):lireCle()?ouvrir():accueil():accueil(T.config)}}})();
