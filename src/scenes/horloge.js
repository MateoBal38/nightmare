import gsap from 'gsap'
import { afficherRooms, afficherMessage, reussir, envoyerDansInventaire } from '../engine/scenes.js'
import { possedeItem, dessinerItem } from '../engine/inventory.js'
import { ambiance } from '../engine/son.js'

// Mécanique :
//   room 1 : trois horloges ont encore des aiguilles. Leurs heures s'additionnent :
//            4 h + 6 h 10 + 40 min = 10 h 50.
//            Une horloge fondue se déplace : derrière, une montre à gousset.
//   room 2 : avec la montre, le carré du mur s'ouvre. On y règle 10 h 50 pour ouvrir la porte.
const SOLUTION = { heure: 10, minute: 50 }

// Position de départ de l'horloge fondue (en % de la room), dans le trou en haut à droite
const LARGEUR_AMO = 9
const DEPART_AMO = { x: 81.5, y: 20.1 }
// La montre est cachée juste derrière
const MONTRE = { x: 84, y: 24.9, largeur: 4 }

export function horloge(terminer) {
  ambiance({ tictac: 0.6 })
  let heure = 12
  let minute = 0
  let porteOuverte = false
  // Devient vrai quand la montre a servi à ouvrir le carré du mur
  let carreDeverrouille = false
  // Animation de la montre en cours (arrêtée si on quitte la room)
  let animation = null
  // Gardée ici pour que l'horloge fondue reste où on l'a laissée en revenant dans la room
  const positionAmo = { ...DEPART_AMO }

  const murDHorloges = {
    nom: "Horloge - Le mur d'horloges",
    image: 'img/horloge.png',
    zones: [
      {
        nom: 'Horloge en haut',
        x: 34.4,
        y: 2.8,
        largeur: 14.3,
        hauteur: 25.7,
        action: () => afficherMessage("Il ne lui reste qu'une petite aiguille, plantée sur le 4. Il est 4 h."),
      },
      {
        nom: 'Horloge en bas à gauche',
        x: 12.3,
        y: 61,
        largeur: 12.3,
        hauteur: 22,
        action: () => afficherMessage('La petite aiguille tombe sur le 6, la grande sur le 2. Elle indique 6 h 10.'),
      },
      {
        nom: 'Horloge en bas à droite',
        x: 77,
        y: 65,
        largeur: 11.3,
        hauteur: 19.5,
        action: () => afficherMessage("Seule sa grande aiguille tient encore, sur le 8. Elle compte 40 minutes."),
      },
    ],
    preparer(room) {
      ajouterHorlogeAmo(room)
      afficherMessage("Presque toutes les horloges ont perdu leurs aiguilles. Trois s'accrochent encore au temps.")
    },
  }

  const salle = {
    nom: 'Horloge - La salle',
    image: 'img/horloge2.png',
    zones: [
      { nom: 'Porte de lumière', x: 10.5, y: 46, largeur: 7.5, hauteur: 34, action: sortir },
      { nom: 'Carré du mur', x: 51, y: 53, largeur: 7, hauteur: 13, action: ouvrirMecanisme },
    ],
    preparer(room) {
      ajouterMecanisme(room)
      afficherMessage('Une porte de lumière, et un carré étrange dans le mur du fond.')
      // En quittant la room : on arrête l'animation de la montre
      return () => {
        animation?.kill()
        animation = null
        document.querySelector('#montre-volante')?.remove()
      }
    },
  }

  function sortir() {
    if (porteOuverte) {
      reussir('Le temps reprend. Tu passes dans la lumière.', terminer)
    } else {
      afficherMessage("La lumière est dure comme du verre. Ce n'est pas encore l'heure.")
    }
  }

  // Le carré ne s'ouvre que si on a la montre.
  // La première fois, la montre sort de l'inventaire pour aller le déverrouiller.
  function ouvrirMecanisme(e) {
    if (carreDeverrouille) {
      document.querySelector('#mecanisme').classList.remove('hidden')
    } else if (possedeItem('montre')) {
      if (!animation) animation = deverrouiller(e.currentTarget)
    } else {
      afficherMessage("Un carré de pierre froide, gravé d'un petit cadran. Il attend quelque chose qui fait tic-tac.")
    }
  }

  // La montre file de l'inventaire jusqu'au carré en tournant, s'y enfonce, puis le mécanisme s'ouvre
  function deverrouiller(carre) {
    const room = carre.parentElement
    room.inert = true // pas de clic pendant l'animation

    const depart = document.querySelector('#inventory').getBoundingClientRect()
    const arrivee = carre.getBoundingClientRect()
    const montre = dessinerItem('montre')
    montre.id = 'montre-volante'
    montre.className = 'pointer-events-none fixed z-40 size-12 object-contain'
    montre.style.left = `${depart.left + depart.width / 2 - 24}px`
    montre.style.top = `${depart.top + depart.height / 2 - 24}px`
    document.body.append(montre)

    afficherMessage('La montre tremble dans ta poche...')

    return gsap
      .timeline({
        onComplete: () => {
          montre.remove()
          room.inert = false
          animation = null
          carreDeverrouille = true
          afficherMessage('Un cliquetis. Le carré du mur se déverrouille.')
          ouvrirMecanisme()
        },
      })
      .to(montre, { scale: 1.4, duration: 0.3, ease: 'back.out(3)' })
      .to(montre, {
        left: arrivee.left + arrivee.width / 2 - 24,
        top: arrivee.top + arrivee.height / 2 - 24,
        scale: 1,
        rotation: 720,
        duration: 1.3,
        ease: 'power2.inOut',
      })
      // La montre tourne sur place comme une clé, puis s'enfonce dans le mur
      .to(montre, { rotation: '+=90', duration: 0.25, ease: 'power1.inOut', yoyo: true, repeat: 1 })
      .to(montre, { scale: 0, opacity: 0, duration: 0.4, ease: 'power2.in' })
  }

  // ---------- Room 1 : l'horloge fondue et la montre ----------

  function ajouterHorlogeAmo(room) {
    // La montre, ajoutée en premier pour être derrière l'horloge
    if (!possedeItem('montre')) {
      const montre = document.createElement('button')
      montre.className = 'absolute cursor-pointer'
      montre.style.left = `${MONTRE.x}%`
      montre.style.top = `${MONTRE.y}%`
      montre.style.width = `${MONTRE.largeur}%`
      montre.title = 'Montre à gousset'
      const image = dessinerItem('montre')
      image.className = 'block w-full brightness-75'
      montre.append(image)
      montre.addEventListener('click', () => envoyerDansInventaire(montre, 'montre'))
      room.append(montre)
    }

    const amo = document.createElement('img')
    amo.src = 'img/horloge_amo.png'
    amo.alt = 'Horloge fondue'
    amo.draggable = false // empêche le glisser-déposer d'image du navigateur
    amo.className = 'absolute cursor-grab touch-none select-none'
    amo.style.width = `${LARGEUR_AMO}%`
    room.append(amo)

    function placerAmo() {
      amo.style.left = `${positionAmo.x}%`
      amo.style.top = `${positionAmo.y}%`
    }
    placerAmo()

    // Glisser l'horloge en gardant le clic enfoncé
    amo.addEventListener('pointerdown', (e) => {
      amo.setPointerCapture(e.pointerId)
      amo.classList.replace('cursor-grab', 'cursor-grabbing')
      const taille = room.getBoundingClientRect()
      const debut = { souris: { x: e.clientX, y: e.clientY }, ...positionAmo }
      let aBouge = false

      function bouger(ev) {
        const dx = ((ev.clientX - debut.souris.x) / taille.width) * 100
        const dy = ((ev.clientY - debut.souris.y) / taille.height) * 100
        if (Math.abs(dx) + Math.abs(dy) > 0.5) aBouge = true
        // L'horloge reste dans la room
        positionAmo.x = Math.min(Math.max(debut.x + dx, 0), 100 - LARGEUR_AMO)
        positionAmo.y = Math.min(Math.max(debut.y + dy, 0), 88)
        placerAmo()
      }

      function lacher() {
        amo.classList.replace('cursor-grabbing', 'cursor-grab')
        amo.removeEventListener('pointermove', bouger)
        amo.removeEventListener('pointerup', lacher)
        amo.removeEventListener('pointercancel', lacher)
        // Simple clic, sans glisser : l'horloge glisse un peu sur le côté
        if (!aBouge) pousserAmo()
      }

      amo.addEventListener('pointermove', bouger)
      amo.addEventListener('pointerup', lacher)
      amo.addEventListener('pointercancel', lacher)
    })

    function pousserAmo() {
      const cible = {
        x: Math.min(positionAmo.x + 8, 100 - LARGEUR_AMO),
        y: Math.min(positionAmo.y + 5, 88),
      }
      gsap.to(positionAmo, { ...cible, duration: 0.6, ease: 'power2.out', onUpdate: placerAmo })
      gsap.fromTo(amo, { rotation: 0 }, { rotation: 8, duration: 0.3, yoyo: true, repeat: 1 })
    }
  }

  // ---------- Room 2 : le carré du mur et le mécanisme ----------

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

  afficherRooms([murDHorloges, salle], 0, 'La salle des horloges')
}
