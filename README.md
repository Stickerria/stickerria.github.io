# La Stickerria : le mode d'emploi

Trois morceaux, à installer une seule fois :

1. **Le site**, hébergé gratuitement sur GitHub. Un robot y recopie ton Google Site toutes les heures.
2. **Le tableur des auteurs**, sur ton Google Drive. Il reçoit les comptes, les stickers et les collections des auteurs.
3. **Un fil entre les deux** : une adresse à coller dans un fichier.

Le site marche déjà avec le morceau 1 seul. Sans le 2, le bouton « Ajouter un sticker » reste en mode essai.

---

## 1. Mettre le site en ligne

1. Va sur https://github.com, crée un compte et confirme ton adresse mail.
   GitHub est en anglais : refuse la traduction du navigateur, sinon les boutons changent de nom.
2. En haut à droite : **+**, puis **New repository**.
3. Dans **Repository name**, écris `stickerria`. Laisse **Public**. Clique sur **Create repository**.
4. Clique sur le lien **uploading an existing file**.
5. Ouvre ce dossier sur ton ordinateur, sélectionne **tout ce qu'il contient** et glisse-le dans la page.
   Clique sur le bouton vert **Commit changes**.
6. Onglet **Settings**, puis **Pages** à gauche. Sous **Source**, choisis **GitHub Actions**.
7. Reviens à l'onglet **Code**. Si `.github` n'est pas dans la liste, c'est normal : GitHub ignore souvent ce dossier.
   Clique sur **Add file > Create new file** et tape `.github/workflows/mise-a-jour.yml` comme nom.
   Sur ton ordinateur, ouvre ce même fichier avec le Bloc-notes, copie tout, colle dans la page, puis **Commit changes**.
8. Onglet **Actions** : le robot démarre tout seul. Attends le rond vert : plusieurs minutes, car il recopie tous les portraits.
   Rond rouge, ou rien ? Clique sur **Mise à jour de la Stickerria**, puis **Run workflow**.
9. Ton site est là : `https://TON-PSEUDO.github.io/stickerria/`

## 2. Créer le tableur des auteurs

1. Va sur https://sheets.new : un tableur vide s'ouvre. Appelle-le « Stickerria auteurs ».
2. Menu **Extensions > Apps Script**.
3. Efface tout ce qui est écrit et colle le contenu du fichier `google/Code.gs`.
   Il n'y a rien à modifier dedans. Clique sur la disquette pour enregistrer.
4. Dans la barre du haut, choisis la fonction **installer**, puis clique sur **Exécuter**.
   Google demande ton autorisation : choisis ton compte. Un avertissement dit que l'application n'est pas validée,
   parce que c'est ton propre script : **Paramètres avancés**, puis **Accéder à…**. Il parle de tous tes tableurs, c'est normal.
   S'il y a des cases, coche-les, puis **Autoriser**.
5. Retourne sur le tableur : les onglets sont créés. Ton **code d'invitation** est dans l'onglet **Reglages**.
   Tu peux le remplacer par un autre, il est pris en compte tout de suite.
6. **Déployer > Nouveau déploiement**. Roue dentée : **Application Web**.
   - **Exécuter en tant que** : Moi
   - **Qui a accès** : Tout le monde (et pas le choix qui parle d'un compte Google)
7. Clique sur **Déployer**.
8. Copie l'adresse qui finit par `/exec`.

## 3. Relier les deux

1. Sur GitHub, ouvre `site/config.js` et clique sur le crayon.
2. Colle l'adresse sur la deuxième ligne, qui doit donner : `window.STICKERRIA_API = 'https://script.google.com/…/exec';`
   Puis **Commit changes**.
3. Attends le rond vert dans **Actions**, puis recharge le site.
4. **Crée ton compte en premier** (**Mon compte > Créer mon compte**) : le tout premier compte devient administrateur.
5. Envoie l'adresse du site et le code d'invitation aux auteurs. C'est tout.

N'écris jamais le code d'invitation dans les fichiers GitHub : ils sont publics.

## 4. Installer une nouvelle version, plus tard

1. **Dans le nouveau dossier, supprime d'abord `site/config.js`** : celui de GitHub contient l'adresse de ton tableur.
   Puis, sur GitHub, **Add file > Upload files** et glisse le reste. Si `mise-a-jour.yml` a changé, ouvre-le sur GitHub,
   clique sur le crayon et remplace son contenu.
2. **Si `google/Code.gs` a changé** : colle-le dans Apps Script à la place de l'ancien, enregistre, puis
   **Déployer > Gérer les déploiements**, crayon, **Version : Nouvelle version**, **Déployer**. L'adresse ne change pas.

---

## Pour les auteurs

**La première fois :** **Mon compte > Créer mon compte**, avec un pseudo, un mot de passe à soi et le code d'invitation.
Prends un mot de passe que tu n'utilises nulle part ailleurs.

**Ajouter un sticker**

1. Mets ton sticker sur Risibank, comme d'habitude.
2. Ouvre-le sur Risibank et copie l'adresse tout en haut du navigateur.
3. Sur la Stickerria : **Ajouter un sticker**, colle, vérifie le nom et le rayon, valide. C'est en ligne.

Risibank accepte 15 tags par sticker, mais ses recherches s'arrêtent à 120 caractères. Un compteur prévient sous les tags,
et le lien est raccourci tout seul si besoin.

**Beaucoup de stickers d'un coup :** colle toutes les adresses ensemble dans la même case, une par ligne. Le site te les présente l'une après l'autre.

Une seule fiche par personnage suffit : son portrait ouvre tous ses stickers sur Risibank.

**Pokémon :** mets au moins un tag comme `dresseur`, `championne`, `femme` ou `homme` pour un humain. C'est ce qui le range dans
« Dresseurs et humains ». Pour une créature, mets son type et sa génération (`type feu`, `1g`).

**Modifier :** le bouton **Modifier** est sous chaque portrait quand on est connecté.
**Des stickers en plus sur une fiche existante :** **Modifier**, puis **Annoncer les nouveaux stickers**.
La liste « Mise à jour des stickers » de l'accueil du Google Site est aussi reprise toute seule.
**Partager :** le lien sous chaque portrait ouvre directement la fiche.
**Collections :** elles suivent l'auteur sur tous ses appareils. Elles sont privées ; un lien permet de les partager.

L'ancienne méthode marche encore : ce qui est ajouté sur le Google Site arrive dans l'heure ou les deux heures.

## Qui a le droit de quoi

| | Visiteur | Auteur | Administrateur |
|---|---|---|---|
| Chercher, faire des collections | oui | oui | oui |
| Ajouter une fiche | non | oui | oui |
| Corriger une fiche | non | les siennes, et celles du Google Site | toutes |
| Retirer une fiche | non | les siennes | toutes |
| Voir « Qui a fait quoi » | non | oui | oui |
| Proposer un personnage, voter (si tu ouvres l'onglet) | oui | oui | oui |
| Annuler, bloquer, remettre une fiche | non | non | oui |

## Gérer les comptes

Tout se fait sur le site : **Mon compte > Gérer les comptes** (administrateurs seulement).

- **Mot de passe oublié** : clique dessus à côté du pseudo. Tu obtiens un code de secours valable 24 heures, à envoyer en privé.
  L'auteur refait **Créer mon compte** avec le même pseudo et ce code. Il retrouve tout.
- **Quelqu'un fait n'importe quoi** : **Bloquer**, puis change le code d'invitation dans l'onglet « Reglages »,
  sinon il peut recréer un compte. Ensuite, dans **Mon compte**, **Annuler tout ce que … a fait en 24 h**.
  Une fiche corrigée depuis par quelqu'un d'autre n'est pas touchée.
- **Fiche retirée par erreur** : **Remettre**.
- **Nomme un deuxième administrateur** de confiance : le site continue de vivre quand tu n'es pas là.


## Le tableur

- Ne renomme pas les titres de colonnes. Tu peux les déplacer ou en ajouter.
- Pour enlever une fiche, passe par **Retirer** plutôt que de supprimer la ligne : elle reste récupérable.
- Grosse bêtise dans le tableur ? **Fichier > Historique des versions** permet de revenir en arrière.
- Il contient toutes les données : ne le partage qu'avec des gens de confiance.

## Propositions et votes (fermées au départ)

Pour ouvrir l'onglet « Propositions » : dans l'onglet « Reglages » du tableur, écris `oui` en face de `propositions`.
Écris `non` pour le refermer.

Une fois ouvert, tout le monde peut proposer un personnage et voter, sans compte : une voix par appareil. Un auteur connecté peut choisir
« Je m'en occupe », « Ajouter le sticker », « Déjà fait » ou « Écarter ». Les textes des visiteurs s'affichent tout de suite :
écarte ce qui n'a rien à faire là. Pour remettre une proposition écartée, efface sa case `etat` dans l'onglet « Propositions ».

## Les filtres par apparence

Ils lisent les tags. Quand une fiche ne dit rien de ses yeux ou de ses cheveux, le site le signale sous les résultats et propose de la montrer.
Pour la compléter : **Modifier**, puis ajoute par exemple `yeux verts` ou `cheveux roux` aux tags. Attention, ces mots entrent aussi dans la recherche Risibank.
Pour renseigner une apparence sans toucher aux tags, ajoute une ligne dans `scripts/looks.json` : `"nom du personnage": "femme cheveux roux yeux vert"`,
en minuscules, sans accents ni ponctuation.

Le filtre **Style** vient du rayon : films et personnes réelles pour Réaliste, animés pour Dessiné, jeux pour Jeu vidéo.
Pour une exception, ajoute `@reel`, `@dessin` ou `@jeu` dans `scripts/looks.json`. Pour le filtre **Qui**, `@creature` range dans
« Animaux et créatures » et `@autre` dans « Autres ». Exemple : `"golem plusieurs versions": "@creature @dessin"`.

## Les trois thèmes

Le bouton **Thème** du menu propose Pizzeria (celui de départ), Originale et Nuit. Chaque visiteur garde son choix sur son appareil.
Les couleurs sont tout en haut de `site/index.html`, une ligne par thème.

## Méga Évolution et Donjon Mystère

Ces deux pages du Google Site n'ont pas de rayon à elles : leurs fiches rejoignent la génération du Pokémon, comme une apparence de plus (Méga-Lucario avec Lucario). Continue à les remplir comme avant. Pour changer cette liste, cherche `FONDUS` dans `site/index.html`.

## Ajouter plusieurs stickers d'un coup

Dans « Ajouter un sticker », colle les adresses l'une après l'autre, ou toute une liste d’adresses en une fois : elles s'empilent sous la case. « Ajouter les … d'un coup » envoie tout, et s'arrête sur une fiche si elle a un souci.
L'aide du site (« Comment ça marche ? », en bas de page) explique la même chose aux auteurs.

## Les bannières des rayons

Les cinq visages sont tirés au hasard à chaque ouverture d'un rayon. Quelques personnages y sont toujours quand ils font partie du rayon : Fubuki, Yumeko Jabami, Edelgard, Artoria, 2B, Jennifer Connelly, et Massko et Noctunoir côté Pokémon. Pour changer cette liste, cherche `HABITUES` dans `site/index.html`.

Chaque rayon a la sienne toute seule : son nom et quelques-uns de ses portraits.
Pour mettre ta propre image à la place du nom, dépose-la dans le dossier `site/bannieres`, avec le nom exact du rayon :
`Dragon Ball.png`, `One Piece.png`… Pour un nom avec une barre, mets un espace : `Disney Pixar.png`. Sur GitHub, crée ce dossier avec **Add file > Create new file** en tapant `site/bannieres/lisez-moi.txt`,
puis ajoute tes images dedans. Prends un PNG vraiment transparent : si un quadrillage gris se voit à l'ouverture, il se verra aussi sur le site.

## Les images en haut du site

Par défaut, trois parts de pizza tirées au hasard parmi plus de vingt recettes (liste `PIZZAS` dans `site/index.html`). Pour mettre les tiennes, dépose une à trois images (PNG transparent de préférence) dans le dossier `site/entete` :
elles s'affichent dans l'ordre alphabétique, sur ordinateur seulement.

## Icône et aperçus dans Discord

Le bouton **Partager** donne une adresse qui affiche le portrait, le nom et l'univers dans Discord et la plupart des messageries.
Une fiche ajoutée depuis le site a son aperçu après le prochain passage du robot. Discord garde ses aperçus en mémoire un moment :
après un changement de portrait, l'ancien peut rester quelque temps.
Pour changer l'icône ou l'image du site, remplace `icone.svg`, `icone-32.png`, `icone-180.png` ou `apercu.png` dans le dossier `site`.
Les logos du menu et du bas de page sont `risibank.webp`, `ficenlivre.webp` et `ficenlivre-logo.webp`, au même endroit.

## Les Kheys de l'Ombre

La page du Google Site est reprise toute seule. Pour ajouter quelqu'un directement, remplis une ligne dans l'onglet « Kheys »
du tableur : pseudo, texte, lien du profil, et image (adresse NoelShack ou Risibank).

## Si ça coince

- « … n’a plus de colonne … » : un titre a été changé dans le tableur. Remets-le comme avant.
- Rond rouge dans **Actions** : le site garde sa dernière version. Copie le message d'erreur à Claude ou à Gemini.
- Un portrait changé sur le Google Site est repris le lundi.
- GitHub suspend le robot après 60 jours sans activité : **Actions > Mise à jour de la Stickerria > Enable workflow**.
- Revenir à une version d'avant : sur GitHub, ouvre le fichier, **History**, choisis la date et copie le contenu.
  Reviens au fichier actuel, crayon, colle, **Commit changes**.
