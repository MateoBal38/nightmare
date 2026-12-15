import { afficherRooms, reussir } from '../engine/scenes.js'

export function metropolis(terminer) {
  // Conserver la position du faisceau entre les vues.
  let x = 50
  let y = 25
  function ajouterObscurite(room) {
    const voile = document.createElement('div')
    voile.className = 'obscurite-metropolis pointer-events-none absolute inset-0'
    room.append(voile)

    function eclairer() {
      voile.style.background = `radial-gradient(circle 7cqw at ${x}% ${y}%, transparent 20%, rgb(0 0 0 / 0.95))`
    }

    function suivrePointeur(event) {
      const cadre = room.getBoundingClientRect()
      x = 100 * (event.clientX - cadre.left) / cadre.width
      y = 100 * (event.clientY - cadre.top) / cadre.height
      eclairer()
    }

    eclairer()
    room.addEventListener('pointermove', suivrePointeur)
    room.addEventListener('pointerdown', suivrePointeur)
  }

  function eclairerDecor(room, effet) {
    ajouterObscurite(room)
    const fond = room.querySelector('img')
    if (!fond) return
    const lumiere = fond.cloneNode()
    lumiere.classList.add(effet, 'pointer-events-none')
    room.append(lumiere)
  }

  const retourRue = () => afficherRooms([rue])
  const rue = {
    nom: 'Metropolis - Rue',
    image: 'img/metropolis/street.png',
    preparer(room) {
      ajouterObscurite(room)
      const halo = document.createElement('div')
      halo.className = 'lampadaire-metropolis pointer-events-none absolute'
      room.append(halo)
    },
    fleches: { gauche: () => afficherRooms([parking]) },
    zones: [
      {
        nom: 'Panneau P',
        x: 44, y: 52, largeur: 3.5, hauteur: 7,
        action: () => afficherRooms([panneau]),
      },
      {
        nom: 'Entrée du bâtiment',
        x: 81, y: 57, largeur: 7.3, hauteur: 20,
        action: () => afficherRooms([ascenseur]),
      },
    ],
  }

  const parking = {
    nom: 'Metropolis - Parking',
    image: 'img/metropolis/parking.png',
    preparer: ajouterObscurite,
    fleches: { droite: retourRue },
  }

  const panneau = {
    nom: 'Metropolis - Panneau de parking',
    image: 'img/metropolis/parking_sign.png',
    preparer: ajouterObscurite,
    fleches: { gauche: retourRue },
  }

  const ascenseur = {
    nom: 'Metropolis - Ascenseur',
    image: 'img/metropolis/elevator.png',
    preparer: (room) => eclairerDecor(room, 'lumiere-ascenseur'),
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
    preparer: (room) => eclairerDecor(room, 'lumiere-boutons'),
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
