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

## Remplacer les placeholders

Il suffit de déposer les fichiers avec le bon nom, sans toucher au code :

- Images (format 16:9) : `public/img/cauchemar1-room1.jpg`, `cauchemar1-room2.jpg`, etc.
- Vidéos : `public/video/intro.mp4`, `dezoom.mp4`, `reve.mp4`, `reveil.mp4`

Dans le code, écrire les chemins sans `public` ni `/` au début : `'img/photo.jpg'`.

## Ajouter une room

Dans le fichier du cauchemar, par exemple `src/scenes/cauchemar1.js` :

```js
const room3 = {
  nom: 'Cauchemar 1 - Le grenier',
  image: 'img/cauchemar1-room3.jpg',
  couleur: '#222222',
  zones: [
    // Positions et tailles en % de l'image
    { nom: 'Retour', x: 5, y: 35, largeur: 12, hauteur: 45, action: () => afficherRoom(room2) },
  ],
}
```

Ajouter ensuite dans une autre room une zone avec `action: () => afficherRoom(room3)`.

Les zones deviennent invisibles quand l'image est chargée. Pour les placer, mettre `VOIR_ZONES` à `true` dans `src/engine/scenes.js`.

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
