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

- `src/main.js` : l'ordre des scènes et des cinématiques
- `src/scenes/` : le contenu du jeu (intro, cauchemars, fin)
- `src/engine/` : le moteur (scènes, inventaire, vidéos)
- `public/img/`, `public/video/`, `public/son/` : les médias

## Les cauchemars et leurs solutions

| Cauchemar | Mécanique | Solution |
| --- | --- | --- |
| `black.js` | Lampe torche | Prendre la clé dans la flaque, puis ouvrir la porte |
| `bureau.js` | Mémoire | Cliquer sur le terminal, puis refaire l'ordre des yeux (3 manches) |
| `chambre.js` | Paralysie | Ne toucher à rien pendant 10 secondes |
| `horloge.js` | Déduction | Régler le mécanisme (carré du mur du fond) sur 3 h 40, puis cliquer sur la porte de lumière |
| `pylone.js` | Morse | Taper `• — •   •   • • • —   •` sur le boîtier |
| `house.js` | Ordre | Miroir, escalier, chaise, porte du fond |

Les réglages de difficulté sont en haut de chaque fichier (durée, nombre d'yeux, vitesse du morse...).

## Cinématique de fin

La première moitié de `public/video/dream.mp4`, puis un dézoom sur `chambre.jpg` avec un filtre jaune (le réveil), puis la fin de `dream.mp4`.
Les filtres bleu et jaune se règlent en haut de `src/engine/video.js`.
L'ordre du montage et l'endroit de la coupe (`COUPE`) se changent dans `src/scenes/fin.js`.

Dans le code, écrire les chemins sans `public` ni `/` au début : `'img/photo.jpg'`.

## Ajouter une room

Dans le fichier du cauchemar, créer la room puis l'ajouter à la liste de `afficherRooms` :

```js
const grenier = {
  nom: 'House - Le grenier',
  image: 'img/house3.jpg',
  zones: [
    // Positions et tailles en % de la room
    { nom: 'Coffre', x: 5, y: 35, largeur: 12, hauteur: 45, action: () => afficherMessage('Vide.') },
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

L'inventaire est sauvegardé dans le navigateur, mais pas la progression : recharger la page ramène à l'accueil. Pour vider l'inventaire pendant les tests, taper `localStorage.clear()` dans la console puis recharger.

## Déployer sur Netlify

1. Envoyer le projet sur GitHub.
2. Sur Netlify : **Add new project > Import an existing project**, puis choisir le dépôt.
3. Cliquer sur **Deploy** : les réglages sont déjà dans `netlify.toml`.

Chaque `git push` redéploie ensuite le site.
