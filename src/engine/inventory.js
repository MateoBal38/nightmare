import gsap from 'gsap'

// Liste de tous les items du jeu.
// "icone" est un emoji. Pour utiliser une vraie image, ajouter par exemple : image: 'img/cle.webp'
export const ITEMS = {
  camera: { nom: 'Caméra', image: 'img/bureau/camera.png' },
  couteau: { nom: 'Couteau', image: 'img/dreamcore/knife.webp' },
  cle: { nom: 'Clé rouillée', icone: '🗝️' },
  montre: { nom: 'Montre à gousset', icone: '⌚', image: 'img/montre.webp' },
}

// Comme la progression, les objets restent en mémoire uniquement.
let inventaire = []

export function possedeItem(id) {
  return inventaire.includes(id)
}

export function ajouterItem(id) {
  if (possedeItem(id)) return
  inventaire.push(id)
  afficherInventaire()
  // Petit rebond du carré d'inventaire
  gsap.fromTo('#inventory', { scale: 1.2 }, { scale: 1, duration: 0.4, ease: 'back.out' })
}

export function retirerItem(id) {
  inventaire = inventaire.filter((autre) => autre !== id)
  afficherInventaire()
}

export function viderInventaire() {
  inventaire = []
  afficherInventaire()
}

function afficherInventaire() {
  document.querySelector('#inventory').replaceChildren(...inventaire.map(dessinerItem))
}

// Crée le dessin d'un item (image si elle existe, sinon emoji)
export function dessinerItem(id) {
  const item = ITEMS[id]
  const dessin = document.createElement(item.image ? 'img' : 'span')
  dessin.title = item.nom
  if (item.image) {
    dessin.src = item.image
    dessin.alt = item.nom
    dessin.className = 'size-9 object-contain'
  } else {
    dessin.textContent = item.icone
    dessin.className = 'text-3xl leading-none'
  }
  return dessin
}
