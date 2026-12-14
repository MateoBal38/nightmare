import { afficherRooms, afficherMessage, reussir } from '../engine/scenes.js'

// Mécanique : déduire l'heure grâce aux horloges qui mentent (room 1),
// puis la régler sur le mécanisme (room 2).
// Solution : 4 h - 1 h = 3 h, 1 h + 2 h = 3 h, grande aiguille sur le 8 = 40 min. Donc 3 h 40.
const SOLUTION = { heure: 3, minute: 40 }

export function horloge(terminer) {
  let heure = 12
  let minute = 0
  let porteOuverte = false

  const murDHorloges = {
    nom: "Horloge - Le mur d'horloges",
    image: 'img/horloge.png',
    zones: [
      {
        nom: 'Horloge de gauche',
        x: 22,
        y: 8,
        largeur: 11,
        hauteur: 20,
        action: () => afficherMessage("Elle indique 4 h et murmure : « J'avance d'une heure. »"),
      },
      {
        nom: 'Horloge de droite',
        x: 77,
        y: 39,
        largeur: 12,
        hauteur: 22,
        action: () => afficherMessage('Elle indique 1 h et murmure : « Je retarde de deux heures. »'),
      },
      {
        nom: 'Horloge qui coule',
        x: 50.5,
        y: 54,
        largeur: 11,
        hauteur: 28,
        action: () =>
          afficherMessage('« Je ne mens que sur les heures. Ma grande aiguille est bien sur le 8. »'),
      },
    ],
    preparer() {
      afficherMessage("Les horloges mentent. Trois d'entre elles parlent encore.")
    },
  }

  const salle = {
    nom: 'Horloge - La salle',
    image: 'img/horloge2.png',
    zones: [
      { nom: 'Porte de lumière', x: 10.5, y: 46, largeur: 7.5, hauteur: 34, action: sortir },
      {
        nom: 'Mécanisme',
        x: 51,
        y: 53,
        largeur: 7,
        hauteur: 13,
        action: () => document.querySelector('#mecanisme').classList.remove('hidden'),
      },
    ],
    preparer(room) {
      ajouterMecanisme(room)
      afficherMessage('Une porte de lumière, et un carré étrange dans le mur du fond.')
    },
  }

  function sortir() {
    if (porteOuverte) {
      reussir('Le temps reprend. Tu passes dans la lumière.', terminer)
    } else {
      afficherMessage("La lumière est dure comme du verre. Ce n'est pas encore l'heure.")
    }
  }

  // Panneau avec une horloge à régler, caché au début
  function ajouterMecanisme(room) {
    const styleBouton = 'cursor-pointer rounded border border-white/40 p-1 hover:bg-white/20'
    const graduations = [...Array(12).keys()]
      .map((i) => `<line x1="50" y1="7" x2="50" y2="12" transform="rotate(${i * 30} 50 50)" />`)
      .join('')

    const panneau = document.createElement('div')
    panneau.id = 'mecanisme'
    panneau.className =
      'absolute inset-0 m-auto hidden h-fit w-[28cqw] rounded-xl border border-amber-200/40 bg-black/85 p-[1.5cqw] text-center text-[1.4cqw]'
    panneau.innerHTML = `
      <svg viewBox="0 0 100 100" class="mx-auto w-[18cqw]" stroke="#fde68a" stroke-width="2" stroke-linecap="round">
        <circle cx="50" cy="50" r="47" fill="#1c1917" />
        ${graduations}
        <line id="aiguille-heure" x1="50" y1="50" x2="50" y2="28" stroke-width="4" />
        <line id="aiguille-minute" x1="50" y1="50" x2="50" y2="15" />
      </svg>
      <div class="mt-[1cqw] grid grid-cols-2 gap-2">
        <button data-action="heure" class="${styleBouton}">+ 1 h</button>
        <button data-action="minute" class="${styleBouton}">+ 5 min</button>
        <button data-action="fermer" class="${styleBouton}">Fermer</button>
        <button data-action="valider" class="${styleBouton}">Valider</button>
      </div>`
    room.append(panneau)

    function tournerAiguilles() {
      const tourner = (id, angle) =>
        panneau.querySelector(id).setAttribute('transform', `rotate(${angle} 50 50)`)
      tourner('#aiguille-heure', heure * 30 + minute / 2)
      tourner('#aiguille-minute', minute * 6)
    }

    function valider() {
      porteOuverte = heure === SOLUTION.heure && minute === SOLUTION.minute
      if (porteOuverte) {
        panneau.classList.add('hidden')
        afficherMessage('Un déclic. À gauche, la lumière frémit.')
      } else {
        afficherMessage("Rien ne bouge. Ce n'est pas la bonne heure.")
      }
    }

    // Un seul écouteur pour les 4 boutons : data-action dit lequel a été cliqué
    panneau.addEventListener('click', (e) => {
      const action = e.target.dataset.action
      if (action === 'heure') heure = (heure % 12) + 1
      if (action === 'minute') minute = (minute + 5) % 60
      if (action === 'fermer') panneau.classList.add('hidden')
      if (action === 'valider') valider()
      tournerAiguilles()
    })

    tournerAiguilles()
  }

  afficherRooms([murDHorloges, salle])
}
