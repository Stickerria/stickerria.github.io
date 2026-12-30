// La Stickerria : comptes des auteurs, fiches, collections, propositions et journal.
// Tout est rangé dans ce tableur, un onglet par sujet. Ne partage le tableur qu'avec des gens de confiance.
// Il n'y a rien à modifier ici : le code d'invitation se trouve dans l'onglet « Reglages ».

// À lancer une fois avec le bouton « Exécuter » : crée les onglets et demande l'autorisation de Google.
function installer() {
  Object.keys(COLONNES).forEach(onglet);
  Logger.log('C’est prêt. Ton code d’invitation est dans l’onglet Reglages : ' + reglage('invitation'));
}

const COLONNES = {
  Auteurs: ['pseudo', 'role', 'date', 'sel', 'empreinte', 'secours'], // role : auteur, admin ou bloqué
  Fiches: ['id', 'date', 'nom', 'acteur', 'rayon', 'tags', 'lien', 'img', 'par', 'etat'], // etat : vide, retirée ou annulée
  Collections: ['id', 'maj', 'titre', 'auteur', 'publique', 'fiches', 'etat', 'fic'],
  Propositions: ['id', 'date', 'nom', 'ou', 'note', 'etat', 'pris', 'par'], // etat : vide, faite ou écartée
  Votes: ['id', 'votant', 'oui'],
  Nouveautes: ['date', 'id', 'nom', 'note', 'qui'],                    // « j'ai ajouté des stickers à cette fiche »
  Kheys: ['pseudo', 'texte', 'lien', 'image'],                        // remerciements, à remplir à la main
  Journal: ['quand', 'qui', 'action', 'quoi', 'detail', 'id', 'avant', 'annule'],
  Reglages: ['cle', 'valeur', 'aide'],
};

// ---------- Tableur ----------
function onglet(nom) {
  const t = SpreadsheetApp.getActive();
  let o = t.getSheetByName(nom);
  if (!o) {
    o = t.insertSheet(nom);
    o.getRange(1, 1, o.getMaxRows(), COLONNES[nom].length).setNumberFormat('@'); // du texte, jamais de formule
    o.getRange(1, 1, 1, COLONNES[nom].length).setValues([COLONNES[nom]]).setFontWeight('bold');
    o.setFrozenRows(1);
    if (nom === 'Reglages') o.getRange(2, 1, 2, 3).setValues([
      ['invitation', Utilities.getUuid().replace(/-/g, '').slice(0, 10), 'Le code à donner aux auteurs. Change-le ici quand tu veux : les comptes existants continuent de marcher.'],
      ['propositions', 'non', 'Écris « oui » pour ouvrir l’onglet Propositions aux visiteurs.']]);
    if (nom === 'Auteurs') try { // liste déroulante, pour éviter les fautes
      o.getRange(2, 2, o.getMaxRows() - 1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['auteur', 'admin', 'bloqué'], true).build());
    } catch (e) { console.warn(e); }
  }
  return o;
}
// Les colonnes sont retrouvées par leur titre : on peut les déplacer ou en ajouter, pas les renommer
function table(nom) {
  const o = onglet(nom), v = o.getDataRange().getDisplayValues(), titres = v[0].map(cleNom);
  const pos = COLONNES[nom].map(c => {
    const k = titres.indexOf(cleNom(c));
    if (k < 0) stop('L’onglet « ' + nom + ' » du tableur n’a plus de colonne « ' + c + ' ». Remets ce titre sur la première ligne.');
    return k;
  });
  return { o, v, pos };
}
function lire(nom) { // chaque ligne garde son numéro pour pouvoir être réécrite
  const { v, pos } = table(nom);
  return v.map((l, i) => Object.assign(Object.fromEntries(COLONNES[nom].map((c, k) => [c, String(l[pos[k]] || '').trim()])), { _n: i + 1 }))
    .slice(1).filter(l => l[COLONNES[nom][0]]);
}
function ecrire(nom, ligne) {
  const { o, v, pos } = table(nom), n = ligne._n || v.length + 1, l = v[0].map((_, k) => (v[n - 1] || [])[k] || '');
  COLONNES[nom].forEach((c, k) => { l[pos[k]] = String(ligne[c] == null ? '' : ligne[c]); });
  if (n > o.getMaxRows()) o.insertRowsAfter(o.getMaxRows(), 200);
  o.getRange(n, 1, 1, l.length).setNumberFormat('@').setValues([l]);
}
function reglage(cle) { const l = lire('Reglages').find(x => cleNom(x.cle) === cle); return l ? l.valeur : ''; }
const cleNom = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const estAdmin = a => /^admin/.test(cleNom(a.role));
const estBloque = a => /^bloqu/.test(cleNom(a.role));
const jour = f => Utilities.formatDate(new Date(), 'Europe/Paris', f || 'yyyy-MM-dd');
const texte = (v, max) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);
const note = (qui, action, quoi, detail, id, avant) => ecrire('Journal', { quand: jour('yyyy-MM-dd HH:mm'), qui, action, quoi, detail: texte(detail, 600), id: id || '', avant: avant || '', annule: '' });
const stop = (message, session) => { const e = new Error(message); e.prevu = true; e.session = session; throw e; };

// ---------- Comptes ----------
let SECRET = ''; // gardé en mémoire : une seule lecture par demande
function secret() {
  if (SECRET) return SECRET;
  const p = PropertiesService.getScriptProperties();
  SECRET = p.getProperty('secret');
  if (!SECRET) { SECRET = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('secret', SECRET); }
  return SECRET;
}
const signe = t => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(t, secret(), Utilities.Charset.UTF_8));
function empreinte(mdp, sel) { let h = sel + '|' + mdp; for (let i = 0; i < 300; i++) h = signe(h + sel); return h; }
const meme = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
function jeton(a) { // reste valable 90 jours, ou jusqu'au changement de mot de passe
  const fin = Date.now() + 90 * 864e5, qui = encodeURIComponent(a.pseudo);
  return [qui, fin, signe(qui + '|' + fin + '|' + a.empreinte)].join('~');
}
function qui(d) {
  const m = String(d.jeton || '').split('~'), a = m.length === 3 && lire('Auteurs').find(x => encodeURIComponent(x.pseudo) === m[0]);
  if (!a || !a.empreinte || +m[1] < Date.now() || signe(m[0] + '|' + m[1] + '|' + a.empreinte) !== m[2]) stop('Reconnecte-toi pour continuer.', true);
  if (estBloque(a)) stop('Ce compte est bloqué.', true);
  return a;
}
function chef(d) { const a = qui(d); if (!estAdmin(a)) stop('Réservé aux administrateurs.'); return a; }
function freine(cle, max) { // plafond d'essais ratés par quart d'heure
  const c = CacheService.getScriptCache(), n = +c.get(cle) || 0;
  if (n >= max) stop('Trop d’essais ratés. Réessaie dans un quart d’heure.');
  return () => c.put(cle, String(n + 1), 900);
}
const ouvre = a => ({ ok: true, pseudo: a.pseudo, admin: estAdmin(a), jeton: jeton(a) });

// Proposer et voter se font sans compte : une voix par appareil, et des plafonds contre les abus
function appareil(d) {
  if (!/^[a-z0-9]{16,40}$/.test(d.appareil || '')) stop('Recharge la page et réessaie.');
  return signe('appareil|' + d.appareil).slice(0, 22);
}
function plafond(cle, max, secondes, message) {
  const c = CacheService.getScriptCache(), n = +c.get(cle) || 0;
  if (n >= max) stop(message);
  c.put(cle, String(n + 1), secondes);
}
function vote(id, votant, oui) {
  const v = lire('Votes').find(x => x.id === id && x.votant === votant);
  if (v || oui) ecrire('Votes', Object.assign(v || { id, votant }, { oui: oui ? 'oui' : '' }));
}
const ACTIONS = {
  proposer(d) {
    const v = appareil(d), nom = texte(d.nom, 60), ou = texte(d.ou, 50), mot = texte(d.note, 140);
    if (cleNom(reglage('propositions')) !== 'oui') stop('Les propositions sont fermées pour le moment.');
    if (cleNom(nom).length < 2) stop('Écris le nom du personnage avec au moins deux lettres ou chiffres.');
    if (/https?:|www\.|\.(com|fr|net|org)\b/i.test(nom + ou + mot)) stop('Les liens ne sont pas acceptés ici.');
    const deja = lire('Propositions').find(p => !p.etat && cleNom(p.nom) === cleNom(nom) && (!ou || !p.ou || cleNom(p.ou) === cleNom(ou)));
    if (deja) { vote(deja.id, v, true); return { ok: true, id: deja.id, deja: true, propositions: propositions() }; }
    plafond('p' + v, 5, 21600, 'Tu as déjà fait 5 propositions. Reviens dans quelques heures.');
    plafond('ptous', 40, 3600, 'Beaucoup de propositions arrivent en ce moment. Réessaie dans une heure.');
    const p = { id: 'p' + Utilities.getUuid().slice(0, 8), date: jour(), nom, ou, note: mot, etat: '', pris: '', par: 'visiteur' };
    if (d.jeton) p.par = qui(d).pseudo;
    ecrire('Propositions', p);
    vote(p.id, v, true);
    return { ok: true, id: p.id, propositions: propositions() };
  },
  voter(d) {
    const v = appareil(d), id = texte(d.id, 20);
    if (!lire('Propositions').some(p => p.id === id && !p.etat)) stop('Cette proposition n’est plus ouverte.');
    plafond('v' + v, 60, 3600, 'Tu votes très vite. Réessaie dans une heure.');
    plafond('vtous', 600, 3600, 'Beaucoup de votes arrivent en ce moment. Réessaie dans une heure.');
    vote(id, v, !!d.oui);
    return { ok: true, propositions: propositions() };
  },
  suivre(d) { // réservé aux auteurs : je m'en occupe, c'est fait, on écarte
    const a = qui(d), p = lire('Propositions').find(x => x.id === texte(d.id, 20));
    if (!p) stop('Cette proposition n’existe plus.');
    const mots = { prendre: 's’occupe de', laisser: 'ne s’occupe plus de', faite: 'proposition réalisée', ecarter: 'proposition écartée' };
    if (!Object.prototype.hasOwnProperty.call(mots, d.quoi)) stop('Demande inconnue.');
    if (d.quoi === 'prendre') { if (p.pris && !meme(p.pris, a.pseudo)) stop(p.pris + ' s’en occupe déjà.'); p.pris = a.pseudo; }
    if (d.quoi === 'laisser') { if (!meme(p.pris, a.pseudo) && !estAdmin(a)) stop('Seule la personne qui s’en occupe peut la rendre.'); p.pris = ''; }
    if (d.quoi === 'faite') p.etat = 'faite';
    if (d.quoi === 'ecarter') p.etat = 'écartée';
    ecrire('Propositions', p);
    note(a.pseudo, mots[d.quoi], p.nom, p.ou);
    return { ok: true, propositions: propositions() };
  },
  inscription(d) {
    const pseudo = texte(d.pseudo, 30), mdp = String(d.mdp || ''), code = String(d.invitation || '').trim();
    const rate = freine('invitation', 50), tous = lire('Auteurs'), deja = tous.find(a => meme(a.pseudo, pseudo));
    if (deja) { // seul un code de secours personnel permet de reprendre un compte existant
      const [secours, fin] = deja.secours.split('|');
      if (estBloque(deja) || !secours || secours !== code || (fin && +fin < Date.now())) { rate(); stop('Ce pseudo est déjà pris. Mot de passe oublié ? Demande un code de secours à un administrateur.'); }
    } else if (!reglage('invitation') || code !== reglage('invitation')) { rate(); stop('Code d’invitation incorrect.'); }
    if (!/^[\p{L}\d][\p{L}\d _.\-]{1,29}$/u.test(pseudo)) stop('Choisis un pseudo de 2 à 30 lettres ou chiffres.');
    if (mdp.length < 8) stop('Choisis un mot de passe d’au moins 8 caractères.');
    const sel = Utilities.getUuid();
    // le tout premier compte est celui du propriétaire
    const a = Object.assign(deja || { pseudo, role: tous.length ? 'auteur' : 'admin', date: jour() }, { sel, empreinte: empreinte(mdp, sel), secours: '' });
    ecrire('Auteurs', a);
    note(a.pseudo, deja ? 'nouveau mot de passe' : 'inscription', a.pseudo, '');
    return ouvre(a);
  },
  connexion(d) {
    const rate = freine('c' + signe(texte(d.pseudo, 30).toLowerCase()).slice(0, 20), 10);
    const a = lire('Auteurs').find(x => meme(x.pseudo, texte(d.pseudo, 30)));
    if (!a || !a.empreinte || empreinte(String(d.mdp || ''), a.sel) !== a.empreinte) { rate(); stop('Pseudo ou mot de passe incorrect.'); }
    if (estBloque(a)) stop('Ce compte est bloqué.');
    return ouvre(a);
  },
  fiche(d) { // ajoute, ou modifie si l'identifiant existe
    const a = qui(d), toutes = lire('Fiches'), neuf = /^g[0-9a-f]{8}$/.test(d.neuf || '') ? d.neuf : '',
      id = texte(d.id, 20) || (toutes.some(f => f.id === neuf && f.par === a.pseudo) ? neuf : ''), vieille = id && toutes.find(f => f.id === id);
    if (id && !vieille && !/^[0-9a-f]{12}$/.test(id)) stop('Cette fiche n’existe plus.');
    if (vieille && cleNom(vieille.etat) === 'retiree') stop('Cette fiche a été retirée.');
    if (vieille && !vieille.etat && !estAdmin(a) && !/^(google site)?$/.test(cleNom(vieille.par)) && !meme(vieille.par, a.pseudo)) stop('Cette fiche appartient à ' + vieille.par + '. Demande-lui, ou à un administrateur, de la corriger.');
    const f = { nom: texte(d.nom, 90), acteur: texte(d.acteur, 60), rayon: texte(d.rayon, 150), tags: texte(d.tags, 400), lien: texte(d.lien, 900), img: texte(d.img, 300) };
    if (vieille && !vieille.etat && d.avant) ['nom', 'acteur', 'rayon', 'tags', 'img'].forEach(k => {
      if (f[k] === texte(d.avant[k], 400)) { f[k] = vieille[k]; if (k === 'tags') f.lien = vieille.lien; } // champ non touché : on garde la version du tableur
    });
    if (!f.nom || !/[^>\s]/.test(f.rayon)) stop('Il manque le nom ou le rayon.');
    const image = /^https:\/\/(risibank\.fr|image\.noelshack\.com)\//.test(f.img) || (id && !/^g/.test(id) && /^(img\/[0-9a-f]{12}\.webp)?$/.test(f.img));
    if (!/^https:\/\/risibank\.fr\//.test(f.lien) || !image) stop('Le lien ou l’image ne vient pas de Risibank ou de NoelShack.');
    const avant = vieille && !vieille.etat ? vieille : (id ? d.avant || {} : null);
    const copie = vieille && !vieille.etat ? sansNumero(vieille) : id ? 'site' : '';
    const ligne = Object.assign({}, vieille || { id: id || (toutes.some(f => f.id === neuf) ? '' : neuf) || 'g' + Utilities.getUuid().slice(0, 8), date: id ? texte(d.date, 10) : jour(), par: id ? 'Google Site' : a.pseudo }, f, { etat: '' });
    ecrire('Fiches', ligne);
    note(a.pseudo, avant ? 'modification' : 'ajout', f.nom, avant ? ['nom', 'acteur', 'rayon', 'tags', 'img'].filter(k => String(avant[k] || '') !== f[k]).map(k => k + ' : ' + (avant[k] || 'vide') + ' → ' + (f[k] || 'vide')).join(' ; ') : f.rayon, ligne.id, copie);
    delete ligne._n;
    return { ok: true, ligne };
  },
  nouveaute(d) { // des stickers en plus pour une fiche déjà en ligne
    const a = qui(d), id = texte(d.id, 20), nom = texte(d.nom, 90), mot = texte(d.note, 120);
    if (!/^(g\w{8}|[0-9a-f]{12})$/.test(id) || !nom) stop('Fiche inconnue.');
    const n = { date: jour(), id, nom, note: mot, qui: a.pseudo }, deja = lire('Nouveautes').find(x => x.id === id && x.date === n.date);
    ecrire('Nouveautes', Object.assign(deja || {}, n));
    note(a.pseudo, 'nouveaux stickers', nom, mot);
    return { ok: true, nouveaute: { date: n.date, id, nom, note: mot } };
  },
  retirer(d) {
    const a = qui(d), id = texte(d.id, 20), f = lire('Fiches').find(x => x.id === id);
    if (!estAdmin(a) && !(f && meme(f.par, a.pseudo))) stop('Seul un administrateur ou l’auteur de la fiche peut la retirer.');
    if (!f && !/^[0-9a-f]{12}$/.test(id)) stop('Cette fiche n’existe plus.');
    if (f && cleNom(f.etat) === 'retiree') return { ok: true };
    const copie = f && !f.etat ? sansNumero(f) : 'site';
    ecrire('Fiches', Object.assign(f || { id, date: jour(), nom: texte(d.nom, 90), par: 'Google Site' }, { etat: 'retirée' }));
    note(a.pseudo, 'retrait', (f && f.nom) || texte(d.nom, 90), '', id, copie);
    return { ok: true };
  },
  annuler(d) { // une action précise, ou tout ce qu'une personne a fait depuis quelques jours
    const a = chef(d), depuis = Utilities.formatDate(new Date(Date.now() - (+d.jours || 0) * 864e5), 'Europe/Paris', 'yyyy-MM-dd HH:mm');
    const lignes = lire('Journal').filter(l => l.id && !l.annule && /^(ajout|modification|retrait)$/.test(l.action));
    const visees = d.ligne ? lignes.filter(l => l._n === +d.ligne) : lignes.filter(l => meme(l.qui, d.qui) && l.quand >= depuis);
    if (!visees.length) stop('Rien à annuler.');
    let faites = 0, passees = 0;
    [...new Set(visees.map(l => l.id))].forEach(id => {
      const suite = lignes.filter(l => l.id === id), cible = [];
      while (suite.length && visees.includes(suite[suite.length - 1])) cible.unshift(suite.pop());
      if (!cible.length) { passees++; return; } // quelqu'un d'autre a modifié la fiche depuis : on n'écrase pas son travail
      const f = lire('Fiches').find(x => x.id === id), avant = cible[0].avant;
      if (!f) { passees++; return; }
      if (!avant) f.etat = 'retirée'; else if (avant === 'site') Object.assign(f, { etat: 'annulée', lien: '' }); else Object.assign(f, JSON.parse(avant));
      ecrire('Fiches', f);
      cible.forEach(l => ecrire('Journal', Object.assign(l, { annule: 'oui' })));
      faites++;
    });
    if (!faites) stop('Ces fiches ont été modifiées par quelqu’un d’autre depuis. Corrige-les à la main.');
    note(a.pseudo, 'annulation', d.qui || visees[0].quoi, faites + ' fiche(s) rétablie(s)' + (passees ? ', ' + passees + ' laissée(s) car modifiée(s) depuis' : ''));
    return { ok: true, faites, passees };
  },
  remettre(d) {
    const a = chef(d), f = lire('Fiches').find(x => x.id === texte(d.id, 20));
    if (!f) stop('Cette fiche n’existe plus.');
    f.etat = f.lien ? '' : 'annulée'; // une fiche du Google Site redevient simplement visible
    ecrire('Fiches', f);
    note(a.pseudo, 'fiche remise', f.nom, '');
    return { ok: true };
  },
  gestion(d) {
    const a = chef(d);
    return { ok: true, moi: a.pseudo, invitation: reglage('invitation'), auteurs: lire('Auteurs').map(x => ({ pseudo: x.pseudo, role: estBloque(x) ? 'bloqué' : estAdmin(x) ? 'admin' : 'auteur', date: x.date })),
      retirees: lire('Fiches').filter(f => cleNom(f.etat) === 'retiree').slice(-60).reverse().map(f => ({ id: f.id, nom: f.nom, rayon: f.rayon })) };
  },
  compte(d) { // gérer le compte de quelqu'un d'autre
    const a = chef(d), x = lire('Auteurs').find(y => meme(y.pseudo, d.pseudo)), roles = { bloquer: 'bloqué', debloquer: 'auteur', admin: 'admin', auteur: 'auteur' };
    if (!x) stop('Compte introuvable.');
    if (meme(x.pseudo, a.pseudo)) stop('Demande à un autre administrateur de modifier ton propre compte.');
    let code = '';
    if (d.quoi === 'secours') { code = Utilities.getUuid().replace(/-/g, '').slice(0, 10); x.secours = code + '|' + (Date.now() + 864e5); }
    else if (Object.prototype.hasOwnProperty.call(roles, d.quoi)) x.role = roles[d.quoi];
    else stop('Demande inconnue.');
    ecrire('Auteurs', x);
    note(a.pseudo, 'compte : ' + (code ? 'code de secours' : x.role), x.pseudo, '');
    return { ok: true, code };
  },
  ecarterJour(d) { // coup de balai après un envoi massif : les propositions du jour faites sans compte
    const a = chef(d), l = lire('Propositions').filter(p => !p.etat && p.par === 'visiteur' && p.date === jour());
    l.forEach(p => ecrire('Propositions', Object.assign(p, { etat: 'écartée' })));
    note(a.pseudo, 'propositions du jour écartées', String(l.length), '');
    return { ok: true, propositions: propositions() };
  },
  sync(d) { // collections de l'auteur : on rejoue ce que chaque appareil a changé, rien n'est écrasé
    const a = qui(d), toutes = lire('Collections');
    (Array.isArray(d.collections) ? d.collections : []).slice(0, 100).forEach(c => {
      if (!/^c\w{4,19}$/.test(c.id)) return;
      const v = toutes.find(x => x.id === c.id);
      if (v && !meme(v.auteur, a.pseudo)) return;
      if (v && c.supprimee && v.etat) return;
      if (v && !c.supprimee) {
        if (!c.sale) return;
        const b = c.base;
        if (!v.etat && b && Array.isArray(b.fiches)) {
          const s = liste(v.fiches), f = Array.isArray(c.fiches) ? c.fiches : [];
          c.fiches = s.filter(x => !b.fiches.includes(x) || f.includes(x)).concat(f.filter(x => !b.fiches.includes(x) && !s.includes(x)));
          if (c.titre === b.titre) c.titre = v.titre;
          if ((c.fic || '') === b.fic) c.fic = v.fic;
          if (!!c.publique === b.publique) c.publique = !!v.publique;
        }
      }
      if (!v && c.supprimee) return;
      if (c.supprimee) { // le contenu reste dans le tableur : efface « supprimée » pour la récupérer
        ecrire('Collections', Object.assign(v, { maj: Math.min(+c.maj, Date.now() + 6e4), etat: 'supprimée' }));
        if (v.publique) note(a.pseudo, 'collection supprimée', v.titre, '');
        return;
      }
      const n = { id: c.id, maj: Math.min(+c.maj || 0, Date.now() + 6e4), titre: texte(c.titre, 80) || 'Sans titre', auteur: a.pseudo, publique: c.publique ? 'oui' : '', fiches: JSON.stringify((c.fiches || []).slice(0, 300).map(x => texte(x, 120))), etat: '', fic: /^[\w-]{1,120}$/.test(c.fic || '') ? c.fic : '', _n: v && v._n };
      ecrire('Collections', n);
      if (!v) toutes.push(n);
      if ((v && v.publique) !== n.publique && (v || n.publique)) note(a.pseudo, n.publique ? 'collection publiée' : 'collection rendue privée', n.titre, '');
    });
    const miennes = lire('Collections').filter(c => meme(c.auteur, a.pseudo)).map(c => ({ id: c.id, maj: +c.maj, titre: c.titre, publique: !!c.publique, fic: c.fic, fiches: liste(c.fiches), supprimee: !!c.etat }));
    const par = {}; lire('Fiches').forEach(f => { if (!f.etat) par[f.id] = f.par; });
    return { ok: true, pseudo: a.pseudo, admin: estAdmin(a), collections: miennes, par };
  },
  journal(d) {
    qui(d);
    return { ok: true, journal: lire('Journal').slice(-150).reverse().map(l => ({ quand: l.quand, qui: l.qui, action: l.action, quoi: l.quoi, detail: l.detail, annule: !!l.annule, ligne: l.id && !l.annule && /^(ajout|modification|retrait)$/.test(l.action) ? l._n : 0 })) };
  },
};

// ---------- Portes d'entrée ----------
const liste = t => { try { const l = JSON.parse(t || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
const sansNumero = f => JSON.stringify(Object.assign({}, f, { _n: undefined }));
const reponse = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function propositions() {
  const n = {}; lire('Votes').forEach(v => { if (v.oui) n[v.id] = (n[v.id] || 0) + 1; });
  return lire('Propositions').filter(p => !p.etat).map(({ id, date, nom, ou, note, pris }) => ({ id, date, nom, ou, note, pris, votes: n[id] || 0 }));
}
function doGet() { // visible par tous : ni comptes, ni journal, ni collections privées
  let bloques;
  try { bloques = lire('Auteurs').filter(estBloque).map(a => cleNom(a.pseudo)); } catch (x) { return reponse({ erreur: x.message }); }
  const visible = f => !f.etat || (cleNom(f.etat) === 'retiree' && !/^g/.test(f.id));
  try { return reponse({
    fiches: lire('Fiches').filter(visible).map(f => f.etat ? { id: f.id, retiree: true } : { id: f.id, date: f.date, nom: f.nom, acteur: f.acteur, rayon: f.rayon, tags: f.tags, lien: f.lien, img: f.img }),
    nouveautes: lire('Nouveautes').slice(-80).map(({ date, id, nom, note }) => ({ date, id, nom, note })),
    ouvert: cleNom(reglage('propositions')) === 'oui',
    propositions: propositions(),
    kheys: lire('Kheys').map(({ pseudo, texte, lien, image }) => ({ pseudo, texte, lien, image })),
    collections: lire('Collections').filter(c => c.publique && !c.etat && !bloques.includes(cleNom(c.auteur))).map(c => ({ id: c.id, titre: c.titre, auteur: c.auteur, fic: c.fic, fiches: c.fiches })),
  }); } catch (x) { return reponse({ erreur: x.message }); }
}
function doPost(e) {
  const verrou = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (!Object.prototype.hasOwnProperty.call(ACTIONS, d.action)) stop('Demande inconnue.');
    verrou.waitLock(20000);
    return reponse(ACTIONS[d.action](d));
  } catch (x) {
    return reponse({ erreur: x.prevu ? x.message : 'Le tableur n’a pas pu répondre : ' + x.message, session: !!x.session });
  } finally {
    try { SpreadsheetApp.flush(); } catch (x) { console.warn(x); } // tout est écrit avant de laisser passer le suivant
    verrou.releaseLock();
  }
}
