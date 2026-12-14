import { afficherRoom, afficherMessage } from '../engine/scenes.js'
import { possedeItem, retirerItem } from '../engine/inventory.js'

export function cauchemar3(terminer) {
  // Room 1 : on y trouve l'item
  const room1 = {
    nom: 'Cauchemar 3 - Le manège',
    image: 'img/cauchemar3-room1.jpg',
    couleur: '#4a1d4f', // visible tant que l'image n'existe pas
    items: [{ id: 'miroir', x: 15, y: 50 }],
    zones: [
      {
        nom: 'Aller : Le palais des glaces',
        x: 78,
        y: 35,
        largeur: 14,
        hauteur: 45,
        action: () => afficherRoom(room2),
      },
    ],
  }

  // Room 2 : il faut l'item pour sortir du cauchemar
  const room2 = {
    nom: 'Cauchemar 3 - Le palais des glaces',
    image: 'img/cauchemar3-room2.jpg',
    couleur: '#1e3a5f',
    zones: [
      {
        nom: 'Retour',
        x: 5,
        y: 35,
        largeur: 12,
        hauteur: 45,
        action: () => afficherRoom(room1),
      },
      {
        nom: 'Cadre vide',
        x: 42,
        y: 30,
        largeur: 16,
        hauteur: 45,
        action: essayerDeSortir,
      },
    ],
  }

  function essayerDeSortir() {
    if (possedeItem('miroir')) {
      retirerItem('miroir') // l'item est utilisé
      terminer()
    } else {
      afficherMessage("Il manque quelque chose dans ce cadre.")
    }
  }

  afficherRoom(room1)
}
