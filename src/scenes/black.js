import { afficherRooms, afficherMessage, reussir } from '../engine/scenes.js'
import { possedeItem, retirerItem } from '../engine/inventory.js'

// Mécanique : il fait noir, la souris sert de lampe torche.
// Solution : trouver la clé dans la flaque, puis ouvrir la porte au milieu du parking.
export function black(terminer) {
  const parking = {
    nom: 'Black - Le parking',
    image: 'img/black.png',
    items: [{ id: 'cle', x: 41, y: 69 }],
    zones: [{ nom: 'Porte', x: 39.5, y: 47, largeur: 5, hauteur: 13, action: ouvrirPorte }],
    preparer: ajouterObscurite,
  }

  function ouvrirPorte() {
    if (possedeItem('cle')) {
      retirerItem('cle')
      reussir('La porte ne mène nulle part. Tu entres quand même.', terminer)
    } else {
      afficherMessage("Fermée à clé. Quelque chose a brillé dans l'eau...")
    }
  }

  afficherRooms([parking], 0, 'Metropolis')
}

// Taille de la lampe torche, en % de la largeur de la room (plus petit = plus difficile)
const RAYON = 7

// Couvre la room de noir, sauf un cercle de lumière qui suit la souris
function ajouterObscurite(room) {
  const noir = document.createElement('div')
  noir.className = 'pointer-events-none absolute inset-0'
  room.append(noir)

  // x et y en pixels, depuis le coin en haut à gauche de la room
  function eclairer(x, y) {
    noir.style.background = `radial-gradient(circle ${RAYON}cqw at ${x}px ${y}px, transparent 20%, rgb(0 0 0 / 0.97))`
  }

  eclairer(room.offsetWidth / 2, room.offsetHeight / 4)
  room.addEventListener('pointermove', (e) => {
    const { left, top } = room.getBoundingClientRect()
    eclairer(e.clientX - left, e.clientY - top)
  })

  afficherMessage('Il fait noir. Ta lampe éclaire à peine.')
}
