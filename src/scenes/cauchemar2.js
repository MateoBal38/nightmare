import { afficherRoom, afficherMessage } from '../engine/scenes.js'
import { possedeItem, retirerItem } from '../engine/inventory.js'

export function cauchemar2(terminer) {
  // Room 1 : on y trouve l'item
  const room1 = {
    nom: 'Cauchemar 2 - La forêt',
    image: 'img/cauchemar2-room1.jpg',
    couleur: '#14342b', // visible tant que l'image n'existe pas
    items: [{ id: 'bougie', x: 40, y: 65 }],
    zones: [
      {
        nom: 'Aller : La grotte',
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
    nom: 'Cauchemar 2 - La grotte',
    image: 'img/cauchemar2-room2.jpg',
    couleur: '#1c1917',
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
        nom: 'Passage obscur',
        x: 42,
        y: 30,
        largeur: 16,
        hauteur: 45,
        action: essayerDeSortir,
      },
    ],
  }

  function essayerDeSortir() {
    if (possedeItem('bougie')) {
      retirerItem('bougie') // l'item est utilisé
      terminer()
    } else {
      afficherMessage("Il fait trop noir. Il faudrait de la lumière.")
    }
  }

  afficherRoom(room1)
}
