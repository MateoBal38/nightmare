# Escape game

Escape game point & click en 2D : Vite (JavaScript), GSAP et Tailwind CSS v4.

## Lancer le projet

Il faut Node.js 22.12 ou plus récent.

```bash
npm install
npm run dev      # serveur de développement
npm run build    # version finale dans dist/
npm run preview  # tester la version finale
```

## Organisation

- `src/main.js` : l'ordre des scènes et des cinématiques, la sauvegarde
- `src/textes.js` : **tous les textes du jeu**
- `src/scenes/` : le contenu du jeu (avertissement, accueil, prologue, cauchemars, fin)
- `src/engine/` : le moteur (scènes, messages, inventaire, vidéos, son, chrono, sauvegarde)
- `public/img/`, `public/video/`, `public/son/` : les médias

## Chargement

Tout est chargé pendant l'écran d'avertissement (`src/engine/prechargement.js`), pour qu'aucun décor, son ou vidéo n'arrive en retard :

- les images sont décodées et gardées en mémoire ;
- chaque vidéo a son lecteur préparé à l'avance (première image décodée) : elle démarre sans temps mort, et n'apparaît qu'une fois réellement lancée ;
- les sons sont décodés une seule fois à la fin du chargement ; les deux plus longs (`generale`, `foret`) sont lus en continu depuis la mémoire.

Tout ce qui est dans `public/img`, `public/son` et `public/video` est préchargé : un fichier qui ne sert plus doit en sortir (les anciens sont rangés dans `sources/archives/`).

## Le fil narratif

Nuit après nuit, l'Ombre qui attend derrière le volet de ta chambre t'a pris cinq fragments de toi, et les a cachés dans cinq cauchemars. Le fil est posé en trois temps :

1. **Le prologue** (`src/scenes/prologue.js`), juste après la vidéo d'introduction, dans la chambre de nuit : cinq lueurs quittent le lit, l'Ombre derrière le volet les avale une à une (leur nom s'éteint), puis les recrache au loin, vers les cinq cauchemars.
2. **L'arrivée** dans chaque cauchemar : sous le titre du lieu, une phrase dit ce qui manque ici (« Ici, ta voix ne porte plus. »).
3. **La sortie** : le message de fin du cauchemar annonce le fragment retrouvé.
4. **La fin**, l'envers du prologue : au premier défilement, les cinq lueurs reviennent des bords de l'écran, leur nom se rallume, et elles frappent l'Ombre une à une jusqu'à la dissoudre.

Les lueurs et les noms des fragments sont communs au prologue et à la fin : `src/engine/lueurs.js`.

| Ordre | Cauchemar | Fichier | Fragment |
| --- | --- | --- | --- |
| 1 | Metropolis | `metropolis.js` | la Voix |
| 2 | Le poste de surveillance | `bureau.js` | le Regard |
| 3 | La salle des horloges | `horloge.js` | le Temps |
| 4 | Le désert des pylônes | `pylone.js` | la Lumière |
| 5 | Dreamcore | `dreamcore.js` | le Souvenir |

Une fois les cinq fragments réunis, tu affrontes l'Ombre qui t'attend derrière le volet de ta chambre (`fin.js`).
Le fragment est annoncé sous le message de sortie (`reussir(texte, terminer, 'metropolis')`) et gardé dans la sauvegarde :
`fragmentsRetrouves()` (dans `src/engine/sauvegarde.js`) renvoie la liste des fragments obtenus, par exemple pour la dernière pièce.

## Les cauchemars et leurs solutions

| Cauchemar | Mécanique | Solution |
| --- | --- | --- |
| `metropolis.js` | Lampe torche, mot, étage | Lire le mot murmuré au pied de l'arbre (parking, tiré au hasard), le donner à la créature de l'ascenseur, puis appuyer sur l'étage 6 (le nombre de graffitis ; le papier à la bombe de peinture, sous le panneau P, y fait penser) |
| `bureau.js` | Terminal | `ls`, `cd cameras`, `ls`, `cd archives`, `ls`, `cd 2h47`, `ls`, `cat mdp.txt`, puis taper `INSOMNIE` sur le boîtier du mur de gauche |
| `horloge.js` | Déduction | Pousser l'horloge fondue (en haut à droite) pour prendre la montre, ouvrir le carré du mur du fond avec, le régler sur 10 h 50 (4 h + 6 h 10 + 40 min), puis cliquer sur la porte de lumière |
| `pylone.js` | Morse | Taper `• — •   •   • • • —   •` (RÊVE) sur le boîtier du pylône de gauche |
| `dreamcore.js` | Ordre | Prendre le couteau dans la cuisine, couper la corde du mannequin, l'ouvrir, puis éclater les ballons dans l'ordre des pastilles (tiré au hasard) |

Les réglages de difficulté sont en haut de chaque fichier (mot de passe, heure, code morse...).

## Les textes

Tous les textes affichés au joueur sont dans `src/textes.js`, rangés par cauchemar. Les règles d'écriture sont en haut du fichier :

- le narrateur **tutoie** le joueur, au présent ;
- ce que disent les créatures et les voix est entre « » ;
- un indice reste abstrait : il oriente le regard, sans donner la réponse.

Pas besoin de soigner la typographie : écrire `'`, `...`, `?`, `:` et `« »` normalement. Le fichier pose tout seul les apostrophes courbes, les points de suspension et les espaces insécables (sauf pour les textes du terminal, laissés bruts).

Les messages en bas de l'écran restent 0,1 s par caractère (2,5 s au minimum). Un clic dessus les ferme.

## Progression et sauvegarde

- Sous le bouton du son et le chrono, une barre de 2 px se remplit au fil de la partie (`progression()` dans `src/engine/scenes.js`).
- La partie est sauvegardée dans le `localStorage` du navigateur : la scène en cours, le temps du chrono et les fragments.
  Après un rechargement, l'accueil propose **Reprendre le rêve** (ou de recommencer depuis le début). Un cauchemar interrompu reprend depuis son début.
- La sauvegarde est effacée en arrivant à la fin, en recommençant, ou avec **↺ Reset** dans le menu 🐞.
- Pour tout effacer pendant les tests : taper `localStorage.clear()` dans la console puis recharger.

## Fin

`src/scenes/fin.js` : le joueur fait défiler la page pour se réveiller. Les cinq fragments reviennent chasser l'Ombre derrière le volet, le volet se lève sur un rêve, puis la chambre revient au matin et l'écran de fin affiche le temps de la partie.
Les images sont dans `public/img/dream/` (les originaux en PNG dans `sources/dream/`). La longueur du défilement se règle avec `LONGUEUR`, celle de l'affrontement avec `AFFRONTEMENT`.

Dans le code, écrire les chemins sans `public` ni `/` au début : `'img/photo.jpg'`.

## Ajouter une room

Dans le fichier du cauchemar, créer la room puis l'ajouter à la liste de `afficherRooms` :

```js
const grenier = {
  nom: 'House - Le grenier',
  image: 'img/house3.jpg',
  zones: [
    // Positions et tailles en % de la room. Le texte est rangé dans src/textes.js.
    { nom: 'Coffre', x: 5, y: 35, largeur: 12, hauteur: 45, action: () => afficherMessage(T.coffre) },
  ],
}

afficherRooms([dehors, dedans, grenier])
```

Le jeu commence sur la première room. Dès qu'il y en a deux, les flèches gauche et droite apparaissent toutes seules.

Les images sont recadrées en 16:9. Pour une image verticale, choisir la partie visible avec `cadrage: '50% 66%'`.

Les zones sont invisibles sur les vraies images. Pour les placer, mettre `VOIR_ZONES` à `true` dans `src/engine/scenes.js`.

## Ajouter un item

1. Le déclarer dans `ITEMS`, dans `src/engine/inventory.js` :

   ```js
   lampe: { nom: 'Lampe', icone: '🔦' }, // ou image: 'img/lampe.png'
   ```

2. Le placer dans une room : `items: [{ id: 'lampe', x: 30, y: 60 }]`
3. L'utiliser dans une action : `possedeItem('lampe')` pour vérifier, `retirerItem('lampe')` pour le consommer.

L'inventaire est vidé au début de chaque cauchemar : chaque objet ne sert que dans son cauchemar.

## Déploiement

Le jeu est en ligne sur GitHub Pages : https://mateobal38.github.io/nightmare/

Chaque `git push` sur `main` le redéploie tout seul (workflow `.github/workflows/deploy.yml` :
`npm ci`, `npm run build`, puis publication du dossier `dist`). Les pushs sur les autres branches
ne déploient rien. Le suivi se fait dans l'onglet **Actions** du dépôt, d'où l'on peut aussi
relancer un déploiement à la main (**Run workflow**).

`base: './'` dans `vite.config.js` garde des chemins relatifs : le site marche aussi bien sous
`/nightmare/` qu'à la racine, et `npm run dev` n'est pas touché.
