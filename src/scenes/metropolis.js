import { afficherRooms, reussir } from '../engine/scenes.js'

export function metropolis(terminer) {
  const retourRue = () => afficherRooms([rue])
  const rue = {
    nom: 'Metropolis - Rue',
    image: 'img/metropolis/street.png',
    fleches: { gauche: () => afficherRooms([parking]) },
    zones: [
      {
        nom: 'Panneau P',
        x: 44, y: 52, largeur: 3.5, hauteur: 7,
        action: () => afficherRooms([panneau]),
      },
      {
        nom: 'Entrée du bâtiment',
        x: 81, y: 57, largeur: 5.3, hauteur: 20,
        action: () => afficherRooms([ascenseur]),
      },
    ],
  }

  const parking = {
    nom: 'Metropolis - Parking',
    image: 'img/metropolis/parking.png',
    fleches: { droite: retourRue },
  }

  const panneau = {
    nom: 'Metropolis - Panneau de parking',
    image: 'img/metropolis/parking_sign.png',
    fleches: { gauche: retourRue },
  }

  const ascenseur = {
    nom: 'Metropolis - Ascenseur',
    image: 'img/metropolis/elevator.png',
    fleches: { gauche: retourRue },
    zones: [{
      nom: 'Portes de l’ascenseur',
      x: 35, y: 11, largeur: 30, hauteur: 73,
      action: () => afficherRooms([boutons]),
    }],
  }

  const boutons = {
    nom: 'Metropolis - Boutons de l’ascenseur',
    image: 'img/metropolis/elevator_buttons.png',
    fleches: { gauche: () => afficherRooms([ascenseur]) },
    // Sortie provisoire en attendant l’énigme de Metropolis.
    zones: [{
      nom: 'Lobby',
      x: 40.3, y: 52.8, largeur: 7.6, hauteur: 5,
      action: () => reussir('Les portes se referment.', terminer),
    }],
  }

  afficherRooms([rue], 0, 'Metropolis')
}
