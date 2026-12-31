// Lit le Google Site, copie les portraits et fabrique site/catalogue.json.
// Lancé automatiquement par .github/workflows/mise-a-jour.yml
import {readFile,writeFile,mkdir,access,readdir,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const BLAGUES=/\s*\([^)]*\bgecko\b[^)]*\)/i; // commentaires du Google Site à ne pas afficher dans les noms

const ORIGINE=process.env.ORIGINE||'https://sites.google.com';
const BASE='/view/stickerriaduchef/';
const REFAIRE_IMAGES=process.env.REFAIRE_IMAGES==='1'; // reprend aussi les portraits déjà copiés
const RACINES={'les-op-leurs-fics':'Fics','animés-mangas':'Animés et mangas','films-séries':'Films et séries','jeux-vidéos':'Jeux vidéo','personnes-réelles':'Personnes réelles','monstres-animaux':'Monstres et animaux','bric-à-brac':'Bric-à-brac'};

const PAUSE=+(process.env.PAUSE??400);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function telecharge(url,essais=3){
  for(let i=1;;i++){
    try{const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(r.ok)return r;throw Object.assign(new Error('HTTP '+r.status),{code:r.status})}
    catch(e){if(i>=essais||e.code===404)throw Object.assign(new Error(`${e.message} : ${url.slice(0,120)}`),{code:e.code});await pause(1500*i)}
  }
}
async function parLots(liste,taille,f){const out=[];for(let i=0;i<liste.length;i+=taille)out.push(...await Promise.all(liste.slice(i,i+taille).map(f)));return out}
const texte=s=>s.replace(/<\/?(span|b|i|em|strong)\b[^>]*>/g,'').replace(/<[^>]*>/g,' ').replace(/&#(\d+);/g,(m,n)=>String.fromCodePoint(n)).replace(/&quot;/g,'"').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/[\s\u200b]+/g,' ').replace(/\( /g,'(').replace(/ \)/g,')').trim();
const lireJson=async(f,d)=>{try{return JSON.parse(await readFile(f,'utf8'))}catch(e){if(e.code==='ENOENT')return d;throw e}};
const simple=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const mots=l=>{let t=l.split('/tag/').pop();try{t=decodeURIComponent(t)}catch{}return t};
const cleLien=l=>simple(mots(l));
const fabrique=t=>'https://risibank.fr/recherche/tag/'+encodeURIComponent(t);

// Risibank cherche des mots séparés par des espaces : « kristen-stewart-actrice » ne trouve rien.
// Et si le lien ne parle pas du tout du personnage, on le refait à partir de ses tags.
export function repare(nom,tags,lien){
  if(!lien.includes('/tag/'))return{lien};
  const t=mots(lien),l=new Set(simple(t).split(' ')),nomMots=simple(nom).split(' ').filter(m=>m.length>2),tagMots=simple(tags).split(' ').filter(Boolean);
  const connus=[...l].filter(m=>tagMots.includes(m)).length/l.size;
  if(tagMots.length>1&&nomMots.length&&!nomMots.some(m=>l.has(m))&&connus<.5)return{lien:fabrique(tags),faux:true};
  return{lien:fabrique(/\s/.test(t.trim())?t.trim():t.replace(/-/g,' ').trim())};
}
const titres=z=>[...z.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/g)].map(m=>texte(m[1])).filter(Boolean);
const precision=s=>/^[("«]/.test(s);

const direct=l=>{l=l.replace(/&amp;/g,'&');const q=/[?&]q=([^&]+)/.exec(l);return /google\.com\/url/.test(l)&&q?decodeURIComponent(q[1]):l};
// Toutes les images de la page, avec le lien qui les entoure et le texte qui les suit
function portraits(html,garde){
  const re=/<a [^>]*href="([^"]*)"[^>]*>|<\/a>|<img[^>]*?src="([^"]+)"/g,l=[];let m,lien='';
  while((m=re.exec(html))){if(m[2]){if(garde(lien))l.push({i:m.index,fin:re.lastIndex,lien,src:m[2].replace(/&amp;/g,'&')})}else lien=m[1]?direct(m[1]):''}
  return l.map((p,k)=>({...p,zone:html.slice(p.fin,k+1<l.length?l[k+1].i:html.length)}));
}
const estRisibank=l=>/^https?:\/\/([\w-]+\.)?risibank\.fr\//.test(l);

// Une fiche = un portrait qui pointe vers Risibank (ou sans lien), suivi d'un titre (nom) et d'un paragraphe (tags).
// Un deuxième titre entre parenthèses ou guillemets précise le nom ; les autres titres n'ont pas de portrait.
export function extraire(html){
  return portraits(html,l=>!l||estRisibank(l)).map(p=>{
    const h=titres(p.zone);
    let nom=h.shift()||'';
    if(precision(nom)&&h.length&&!precision(h[0]))nom=h.shift()+' '+nom;
    while(h.length&&precision(h[0]))nom+=' '+h.shift();
    const t=/<p[\s>][\s\S]*?<\/p>/.exec(p.zone);
    return{nom:nom.replace(/\s*\(/g,' ('),tags:t?texte(t[0]):'',lien:p.lien,src:p.src};
  }).filter(p=>p.nom&&(p.lien||p.tags.split(' ').length>1));
}
// « 05/12/2026 : Cizayox (Pokémon 2G) & Fubuki (One Punch Man) » sur la page d'accueil
export function misesAJour(html){
  return [...html.matchAll(/<li\b[\s\S]*?<\/li>/g)].flatMap(m=>{
    const x=/^(\d\d)\/(\d\d)\/(\d{4})\s*:\s*(.+)$/.exec(texte(m[0]));if(!x)return[];
    return [...x[4].matchAll(/([^(),&][^(&]*?)\s*(?:\(([^)]*)\)?|(?=&|$))/g)].map(y=>({date:`${x[3]}-${x[2]}-${x[1]}`,nom:y[1].trim(),ou:(y[2]||'').trim()})).filter(y=>y.nom);
  });
}
// La page de remerciements : portrait, un ou plusieurs pseudos, un texte
export function remerciements(html){
  return portraits(html,l=>/jeuxvideo\.com\/profil/.test(l)).map(p=>({
    noms:[...p.zone.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/g)].map((m,i)=>({nom:texte(m[1]),lien:[...m[1].matchAll(/href="([^"#][^"]*)"/g)].map(x=>direct(x[1]))[0]||(i?'':p.lien)})).filter(x=>x.nom),
    texte:[...p.zone.matchAll(/<p[\s>][\s\S]*?<\/p>/g)].map(m=>texte(m[0])).filter(Boolean).join(' '),src:p.src})).filter(k=>k.noms.length&&k.texte);
}

const accueil=await (await telecharge(ORIGINE+BASE+'accueil')).text();
const chemins=[...new Set([...accueil.matchAll(/href="(\/view\/stickerriaduchef\/[^"#?]+)"/g)].map(m=>m[1]))];
console.log(chemins.length+' pages trouvées');
const ancien=await lireJson('site/catalogue.json',{personnages:[]});
const datesTableur=await lireJson('scripts/dates-initiales.json',{});
const dates=new Map([...Object.entries(ancien.disparues||{}),...ancien.personnages.map(p=>[p.id,p.date])]);
const jour=new Date().toISOString().slice(0,10);

const pages=(await parLots(chemins,5,async c=>{
  try{return{c:decodeURIComponent(c.slice(BASE.length)),html:await (await telecharge(ORIGINE+c)).text()}}
  catch(e){if(e.code!==404)throw e;console.warn('Page supprimée, ignorée : '+c);return null} // un lien mort ne doit pas tout arrêter
})).filter(Boolean);
const nomPage=new Map(pages.map(({c,html})=>[c,RACINES[c.normalize('NFC')]||texte((/<title>([^<]*)/.exec(html)||[])[1]||c).replace(/^La Stickerria - /,'')]));
const cheminDe=c=>c.split('/').map((x,i,t)=>nomPage.get(t.slice(0,i+1).join('/'))||RACINES[x.normalize('NFC')]||x);
const index=new Map(),arbre=[],alertes=[],ordres={};let kheys=[];
const premiere=!ancien.personnages.length; // au premier passage, on ne sait pas dater les fiches absentes du tableur
for(const {c,html} of pages){
  if(c==='accueil')continue;
  if(c.endsWith('/les-kheys-de-lombre')){kheys=remerciements(html);continue}
  const chemin=cheminDe(c),fiches=extraire(html);
  // on garde les pages vides de sous-parties (Gigantamax), pas les pages de texte
  if(fiches.length||chemin.length>2||pages.some(p=>p.c.startsWith(c+'/')))arbre.push(chemin);
  // Les pages Pokémon listent tout le Pokédex régional : on retient l'ordre, portraits manquants compris
  if(chemin[1]==='Pokémon'&&chemin.length>2){const l=[];for(const t of titres(html)){if(t===chemin.at(-1))continue;if(precision(t)&&l.length)l.push(l.pop()+' '+t);else l.push(t)}ordres[chemin.join('>')]=[...new Set(l)]}
  for(const p of fiches){
    const r=p.lien?repare(p.nom,p.tags,p.lien):{lien:fabrique(p.tags)};
    if(r.faux||!p.lien)alertes.push({nom:p.nom,page:chemin.at(-1),sansLien:!p.lien});
    const id=createHash('sha1').update(p.nom+'|'+cleLien(r.lien)).digest('hex').slice(0,12),deja=index.get(id);
    if(deja){deja.chemins.push(chemin);continue}
    index.set(id,{id,nom:p.nom.replace(BLAGUES,''),tags:p.tags,lien:r.lien,chemins:[chemin],date:dates.has(id)?dates.get(id):datesTableur[cleLien(r.lien)]||(premiere?'':jour),src:p.src});
  }
}
// Les pages de fics n'ont pas de rayon : leurs montages vont avec les créations du Bric-à-brac,
// et les personnages déjà rangés ailleurs (Harry Potter…) y restent.
export function rangeFics(liste,arbre){
  const creations=arbre.find(m=>m[0]==='Bric-à-brac'&&/^Créations/.test(m[1]||''))||['Bric-à-brac'];
  for(const p of liste){const autres=p.chemins.filter(m=>m[0]!=='Fics');p.chemins=autres.length?autres:[[...creations]];if(!autres.length)p.look='@reel'}
  return arbre.filter(m=>m[0]!=='Fics');
}
const liste=[...index.values()];arbre.splice(0,arbre.length,...rangeFics(liste,[...arbre]));
console.log(`${liste.length} fiches, ${alertes.length} liens faux ou manquants refaits`);
// Garde-fou : si Google change ses pages, on garde l'ancien catalogue au lieu de publier un site vide
if(liste.length<Math.max(50,ancien.personnages.length*.7)){console.error('Trop peu de personnages trouvés : rien n’est modifié.');process.exit(1)}

await mkdir('site/img',{recursive:true});
let copies=0,rates=0,suite=0; // suite : échecs d'affilée
for(const k of kheys)k.id='k'+createHash('sha1').update(k.noms[0].nom).digest('hex').slice(0,11);
// Google freine quand on lui demande trop d'images d'un coup : on va doucement, et s'il refuse quand même,
// on s'arrête là. Le passage suivant ne reprend que les portraits manquants.
await parLots([...liste,...kheys],3,async p=>{
  const f=`site/img/${p.id}.webp`,existe=await access(f).then(()=>1,()=>0);
  if(!existe||REFAIRE_IMAGES)try{
    if(suite>=15)throw new Error('Google ne répond plus, on réessaiera au prochain passage');
    await pause(PAUSE);
    const b=Buffer.from(await (await telecharge(new URL(p.src,ORIGINE).href)).arrayBuffer());
    await writeFile(f,await sharp(b,{animated:true}).resize(560,560,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer());copies++;suite=0;
  }catch(e){rates++;suite++;console.warn('Portrait raté : '+(p.nom||p.id)+' ('+e.message+')');if(!existe){delete p.src;return}}
  p.img=`img/${p.id}.webp`;delete p.src;
});
const utiles=new Set([...liste,...kheys].map(p=>p.id+'.webp'));
for(const f of await readdir('site/img'))if(!utiles.has(f))await unlink('site/img/'+f);
// Une petite page par fiche : les messageries y lisent le nom et le portrait, les visiteurs sont envoyés sur le site
const [proprio='',depot='']=(process.env.GITHUB_REPOSITORY||'').split('/');
const SITE=process.env.SITE||(proprio?`https://${proprio.toLowerCase()}.github.io/${depot.toLowerCase()===proprio.toLowerCase()+'.github.io'?'':depot+'/'}`:'');
const html=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pageFiche=(p,ou,img)=>`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${html(p.nom)}, La Stickerria</title><link rel="icon" href="../icone.svg" type="image/svg+xml">
<meta name="theme-color" content="#c4161c"><meta property="og:site_name" content="La Stickerria">
<meta property="og:title" content="${html(p.nom)}"><meta property="og:description" content="${html(ou)}">
<meta property="og:image" content="${html(img)}"><meta name="twitter:card" content="summary_large_image">
<script>location.replace(${JSON.stringify('../#'+new URLSearchParams({fiche:p.id,nom:p.nom}))})</script></head>
<body><a href="../">Voir ${html(p.nom)} sur La Stickerria</a></body></html>
`;
let pagesAjouts=ancien.pages||[];
if(SITE){
  let ajouts=[];
  const api=/STICKERRIA_API\s*=\s*['"](https:[^'"]+)/.exec(await readFile('site/config.js','utf8').catch(()=>''))?.[1];
  if(api)try{
    const t=await (await telecharge(api)).json();if(!Array.isArray(t.fiches))throw new Error(t.erreur||'réponse inattendue');
    ajouts=t.fiches;await writeFile('site/ajouts.json',JSON.stringify(t,null,1)); // copie de secours, utilisée si Google ne répond pas
    pagesAjouts=ajouts.filter(f=>!f.retiree&&/^g\w{8}$/.test(f.id)).map(f=>f.id).sort();
    for(const f of await readdir('site/f').catch(()=>[]))if(/^g\w+\.html$/.test(f)&&!pagesAjouts.includes(f.slice(0,-5)))await unlink('site/f/'+f);
  }catch(e){console.warn('Tableur indisponible : '+e.message);ajouts=(await lireJson('site/ajouts.json',{})).fiches||[]}
  const corrige=new Map(ajouts.map(f=>[f.id,f]));
  await mkdir('site/f',{recursive:true});
  const pose=async(f,t)=>{if(await readFile(f,'utf8').catch(()=>'')!==t)await writeFile(f,t)};
  const absolue=i=>{try{if(i)return new URL(i,SITE).href}catch{}return SITE+'apercu.png'};
  for(const p of liste){
    const c=corrige.get(p.id);if(c?.retiree){await unlink(`site/f/${p.id}.html`).catch(()=>{});continue}
    await pose(`site/f/${p.id}.html`,pageFiche({id:p.id,nom:c?.nom||p.nom},c?.rayon?.split(' > ').at(-1)||p.chemins.at(-1).at(-1),absolue(c?.img||p.img)));
  }
  for(const f of ajouts)if(pagesAjouts.includes(f.id))await pose(`site/f/${f.id}.html`,pageFiche(f,String(f.rayon).split(' > ').at(-1),absolue(f.img)));
  // l'aperçu de la page d'accueil a besoin de l'adresse complète de son image
  const accueilSite=await readFile('site/index.html','utf8');
  await pose('site/index.html',accueilSite.replace(/(<meta property="og:image" content=")[^"]*/,(m,a)=>a+SITE+'apercu.png'));
}
// genre et couleur de cheveux que les tags ne disent pas
const looks=await lireJson('scripts/looks.json',{});for(const p of liste){const l=looks[simple(p.nom.replace(/œ/g,'oe'))];if(l)p.look=l}
// Tous les Pokémon, avec ou sans sticker, ont leur dessin officiel : il vient de PokéAPI (scripts/pokedex.json dit lequel)
const cleDex=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/[^a-z0-9♀♂]+/g,' ').trim();
const pokedex=await lireJson('scripts/pokedex.json',{}),dex={};
await mkdir('site/dex',{recursive:true});let suiteDex=0,ratesDex=0;
const nomsDex=[...Object.entries(ordres).flatMap(([k,l])=>k.endsWith('>Fakemons')?[]:l),...liste.filter(p=>p.chemins.some(m=>m[1]==='Pokémon'&&m[2]!=='Fakemons')).map(p=>p.nom)];
await parLots([...new Set(nomsDex.map(cleDex))].filter(k=>pokedex[k]),6,async k=>{
  const [n,tags]=pokedex[k],f=`site/dex/${n.replace('/','-')}.webp`;
  if(!await access(f).then(()=>1,()=>0))try{
    if(suiteDex>=15)throw new Error('PokéAPI ne répond plus');
    const b=Buffer.from(await (await telecharge(`${process.env.POKEAPI||'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'}${n}.png`)).arrayBuffer());
    await writeFile(f,await sharp(b).trim().resize(400,400,{fit:'inside'}).webp({quality:75}).toBuffer());suiteDex=0;
  }catch(e){suiteDex++;ratesDex++;return}
  dex[k]=[n,tags];
});
const dexTrie=Object.fromEntries(Object.entries(dex).sort(([a],[b])=>a<b?-1:1)),dexUtiles=new Set(Object.values(dex).map(x=>x[0].replace('/','-')+'.webp'));
if(!ratesDex)for(const f of await readdir('site/dex'))if(!dexUtiles.has(f))await unlink('site/dex/'+f);
console.log(`${Object.keys(dex).length} dessins de Pokémon, ${ratesDex} ratés`);
// images déposées dans site/bannieres : « dragon ball.png » remplace le titre du rayon Dragon Ball
const bannieres=Object.fromEntries((await readdir('site/bannieres').catch(()=>[])).filter(f=>/\.(png|webp|svg|jpe?g|gif)$/i.test(f)).sort().map(f=>[simple(f.replace(/\.\w+$/,'').toLowerCase().replace(/œ/g,'oe')),f]));
// images déposées dans site/entete : elles remplacent les parts de pizza en haut du site (trois au plus)
const entete=(await readdir('site/entete').catch(()=>[])).filter(f=>/\.(png|webp|svg|jpe?g|gif)$/i.test(f)).sort().slice(0,3);
const contenu={bannieres,entete,disparues:Object.fromEntries([...dates].filter(([id])=>!index.has(id))),pages:pagesAjouts,arbre,alertes,ordres,dex:dexTrie,kheys,majs:misesAJour(accueil),personnages:liste},{maj,...avant}=ancien;
const change=JSON.stringify(avant)!==JSON.stringify(contenu);
if(change)await writeFile('site/catalogue.json',JSON.stringify({maj:new Date().toISOString(),...contenu},null,1));
console.log(`${copies} portraits copiés, ${rates} ratés, catalogue ${change?'mis à jour':'inchangé'}`);
