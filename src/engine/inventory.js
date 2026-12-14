import gsap from 'gsap'

// Liste de tous les items du jeu.
// "icone" est un emoji. Pour utiliser une vraie image, ajouter par exemple : image: 'img/cle.png'
export const ITEMS = {
  cle: { nom: 'Clé rouillée', icone: '🗝️' },
  bougie: { nom: 'Bougie', icone: '🕯️' },
  miroir: { nom: 'Miroir', icone: '🪞' },
  plume: { nom: 'Plume', icone: '🪶' },
}

// Nom de la sauvegarde dans le localStorage
const SAUVEGARDE = 'escape-game-inventaire'

// Identifiants des items possédés, par exemple ['cle', 'bougie']
let inventaire = charger()

function charger() {
  try {
    const ids = JSON.parse(localStorage.getItem(SAUVEGARDE)) ?? []
    // On ignore les items qui n'existent plus dans ITEMS
    return ids.filter((id) => ITEMS[id])
  } catch {
    return [] // sauvegarde illisible : on repart de zéro
  }
}

// À appeler après chaque changement : sauvegarde puis met à jour l'affichage
function mettreAJour() {
  localStorage.setItem(SAUVEGARDE, JSON.stringify(inventaire))
  afficherInventaire()
}

export function possedeItem(id) {
  return inventaire.includes(id)
}

export function ajouterItem(id) {
  if (possedeItem(id)) return
  inventaire.push(id)
  mettreAJour()
  // Petit rebond du carré d'inventaire
  gsap.fromTo('#inventory', { scale: 1.2 }, { scale: 1, duration: 0.4, ease: 'back.out' })
}

export function retirerItem(id) {
  inventaire = inventaire.filter((autre) => autre !== id)
  mettreAJour()
}

export function viderInventaire() {
  inventaire = []
  mettreAJour()
}

export function afficherInventaire() {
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
