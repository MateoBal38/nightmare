import gsap from 'gsap'
import { afficherRooms, afficherMessage, reussir, envoyerDansInventaire } from '../engine/scenes.js'
import { possedeItem, dessinerItem } from '../engine/inventory.js'
import { ambiance, bruitage } from '../engine/son.js'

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
  ambiance('horloge')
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
    image: 'img/horloge.webp',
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
    image: 'img/horloge2.webp',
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
      document.querySelector('#mecanisme').classList.replace('hidden', 'grid')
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
    amo.src = 'img/horloge_amo.webp'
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

  // Panneau caché au début : une des horloges fondues du mur (horloge_cadran.webp,
  // détourée dans horloge.png) avec des aiguilles dessinées par-dessus, à régler.
  function ajouterMecanisme(room) {
    // Centre du cadran dans horloge_cadran.webp (520 × 570 px)
    const CENTRE = { x: 253, y: 237 }

    const bouton = (action, texte, label) =>
      `<button data-action="${action}" aria-label="${label}" class="grid size-[2.6cqw] cursor-pointer place-items-center border border-amber-100/25 text-amber-100/70 transition-colors hover:border-amber-100/60 hover:text-amber-50">${texte}</button>`

    const panneau = document.createElement('div')
    panneau.id = 'mecanisme'
    panneau.className = 'absolute inset-0 z-10 hidden place-items-center font-serif text-amber-100/85'
    panneau.style.background =
      'radial-gradient(ellipse at 50% 45%, rgb(24 16 9 / 0.72), rgb(0 0 0 / 0.94) 70%)'
    panneau.innerHTML = `
      <button data-action="fermer" aria-label="Fermer" class="absolute top-[4%] right-[3%] cursor-pointer p-[0.6cqw] text-[2cqw] leading-none text-amber-100/50 hover:text-amber-50">×</button>
      <div class="flex h-full flex-col items-center justify-center gap-[2.2cqw]">
        <p class="text-[1cqw] tracking-[0.45em] text-amber-100/45 uppercase">Le carré s'ouvre sur un cadran</p>
        <div data-horloge class="relative h-[58%] aspect-[520/570]">
          <img src="img/horloge_cadran.webp" alt="" draggable="false"
            class="absolute inset-0 h-full w-full select-none [filter:brightness(1.55)_sepia(0.15)_drop-shadow(0_1.2cqw_1.6cqw_rgb(0_0_0/0.7))]" />
          <svg viewBox="0 0 520 570" class="absolute inset-0 h-full w-full [filter:drop-shadow(0.25cqw_0.35cqw_0.2cqw_rgb(0_0_0/0.55))]">
            <g data-aiguille="heure">
              <path d="M-7 20 L-5 0 Q-12 -46 0 -92 Q12 -46 5 0 L7 20 Z" fill="#1d140d" />
              <circle cx="0" cy="-58" r="9" fill="none" stroke="#1d140d" stroke-width="4" />
            </g>
            <g data-aiguille="minute">
              <path d="M-4 28 L-3 0 Q-6 -78 0 -134 Q6 -78 3 0 L4 28 Z" fill="#1d140d" />
            </g>
            <circle cx="${CENTRE.x}" cy="${CENTRE.y}" r="9" fill="#2b1d12" stroke="#b8935a" stroke-width="2" />
          </svg>
        </div>
        <div class="flex items-center gap-[3cqw] text-[1.1cqw] tracking-[0.3em] uppercase">
          <div class="flex items-center gap-[0.9cqw]">
            ${bouton('heure-', '‹', 'Reculer d’une heure')}
            <span class="w-[7cqw] text-center">Heures</span>
            ${bouton('heure+', '›', 'Avancer d’une heure')}
          </div>
          <div class="flex items-center gap-[0.9cqw]">
            ${bouton('minute-', '‹', 'Reculer de 5 minutes')}
            <span class="w-[7cqw] text-center">Minutes</span>
            ${bouton('minute+', '›', 'Avancer de 5 minutes')}
          </div>
        </div>
        <button data-action="valider" class="cursor-pointer border border-amber-100/40 px-[2.4cqw] py-[0.8cqw] text-[1.1cqw] tracking-[0.3em] uppercase transition-[letter-spacing,background-color] duration-500 hover:bg-amber-100/10 hover:tracking-[0.4em]">
          Arrêter le temps
        </button>
      </div>`
    room.append(panneau)

    const cadran = panneau.querySelector('[data-horloge]')
    const aiguilleHeure = panneau.querySelector('[data-aiguille="heure"]')
    const aiguilleMinute = panneau.querySelector('[data-aiguille="minute"]')

    // Angles cumulés (sans revenir à 0 après un tour) pour que les aiguilles
    // tournent toujours dans le sens du réglage
    const angles = { heure: 0, minute: 0 }
    function angleVoulu(nom) {
      return nom === 'heure' ? (heure % 12) * 30 + minute / 2 : minute * 6
    }
    function poser() {
      aiguilleHeure.setAttribute('transform', `translate(${CENTRE.x} ${CENTRE.y}) rotate(${angles.heure})`)
      aiguilleMinute.setAttribute('transform', `translate(${CENTRE.x} ${CENTRE.y}) rotate(${angles.minute})`)
    }
    function tournerAiguilles(animer = true) {
      const cible = {}
      for (const nom of ['heure', 'minute']) {
        // Plus court chemin vers le nouvel angle
        const ecart = ((((angleVoulu(nom) - angles[nom]) % 360) + 540) % 360) - 180
        cible[nom] = angles[nom] + ecart
      }
      gsap.to(angles, { ...cible, duration: animer ? 0.45 : 0, ease: 'back.out(2.2)', onUpdate: poser })
    }

    function valider() {
      porteOuverte = heure === SOLUTION.heure && minute === SOLUTION.minute
      if (porteOuverte) {
        gsap.timeline()
          .to(cadran, { scale: 1.04, filter: 'brightness(1.35)', duration: 0.5, ease: 'power2.out' })
          .to(panneau, { opacity: 0, duration: 0.6, delay: 0.3, onComplete: () => panneau.classList.replace('grid', 'hidden') })
          .set(panneau, { opacity: 1 })
        afficherMessage('Un déclic. À gauche, la lumière frémit.')
      } else {
        gsap.fromTo(cadran, { rotation: -3 }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1.2, 0.3)' })
        afficherMessage("Rien ne bouge. Ce n'est pas la bonne heure.")
      }
    }

    // Un seul écouteur pour tous les boutons : data-action dit lequel a été cliqué
    panneau.addEventListener('click', (e) => {
      if (e.target === panneau) return panneau.classList.replace('grid', 'hidden') // clic à côté
      const action = e.target.closest('[data-action]')?.dataset.action
      if (!action) return
      if (action === 'heure+') heure = (heure % 12) + 1
      if (action === 'heure-') heure = ((heure + 10) % 12) + 1
      if (action === 'minute+') minute = (minute + 5) % 60
      if (action === 'minute-') minute = (minute + 55) % 60
      if (action === 'fermer') panneau.classList.replace('grid', 'hidden')
      if (action === 'valider') valider()
      if (action.startsWith('heure') || action.startsWith('minute')) {
        bruitage('clic')
        tournerAiguilles()
      }
    })

    tournerAiguilles(false)
  }

  afficherRooms([murDHorloges, salle], 0, 'La salle des horloges')
}
