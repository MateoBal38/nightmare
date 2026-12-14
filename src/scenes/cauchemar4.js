import { afficherRoom, afficherMessage } from '../engine/scenes.js'
import { possedeItem, retirerItem } from '../engine/inventory.js'

export function cauchemar4(terminer) {
  // Room 1 : on y trouve l'item
  const room1 = {
    nom: 'Cauchemar 4 - La falaise',
    image: 'img/cauchemar4-room1.jpg',
    couleur: '#334155', // visible tant que l'image n'existe pas
    items: [{ id: 'plume', x: 55, y: 70 }],
    zones: [
      {
        nom: 'Aller : Le vide',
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
    nom: 'Cauchemar 4 - Le vide',
    image: 'img/cauchemar4-room2.jpg',
    couleur: '#0f172a',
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
        nom: 'Sauter',
        x: 42,
        y: 30,
        largeur: 16,
        hauteur: 45,
        action: essayerDeSortir,
      },
    ],
  }

  function essayerDeSortir() {
    if (possedeItem('plume')) {
      retirerItem('plume') // l'item est utilisé
      terminer()
    } else {
      afficherMessage("Impossible de sauter, je suis trop lourd.")
    }
  }

  afficherRoom(room1)
}
