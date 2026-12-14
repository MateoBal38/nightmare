import { afficherRoom, afficherMessage } from '../engine/scenes.js'
import { possedeItem, retirerItem } from '../engine/inventory.js'

export function cauchemar1(terminer) {
  // Room 1 : on y trouve l'item
  const room1 = {
    nom: 'Cauchemar 1 - Le couloir',
    image: 'img/cauchemar1-room1.jpg',
    couleur: '#3f1d1d', // visible tant que l'image n'existe pas
    items: [{ id: 'cle', x: 25, y: 60 }],
    zones: [
      {
        nom: 'Aller : La cave',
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
    nom: 'Cauchemar 1 - La cave',
    image: 'img/cauchemar1-room2.jpg',
    couleur: '#292524',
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
        nom: 'Porte verrouillée',
        x: 42,
        y: 30,
        largeur: 16,
        hauteur: 45,
        action: essayerDeSortir,
      },
    ],
  }

  function essayerDeSortir() {
    if (possedeItem('cle')) {
      retirerItem('cle') // l'item est utilisé
      terminer()
    } else {
      afficherMessage("C'est fermé. Il faudrait une clé.")
    }
  }

  afficherRoom(room1)
}
