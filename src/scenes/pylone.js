import gsap from 'gsap'
import { afficherRooms, afficherMessage, placer, reussir } from '../engine/scenes.js'

// Mécanique : morse. La lumière rouge du grand pylône clignote (room 1),
// il faut recopier le signal avec les boutons • et — du boîtier (room 2).
// Solution : .-. . ...- .  (REVE en morse)
const CODE = '.-. . ...- .'
const SANS_ESPACES = CODE.replaceAll(' ', '')
const UNITE = 0.3 // durée d'un point, en secondes (plus grand = plus facile)

export function pylone(terminer) {
  let saisie = ''

  const desert = {
    nom: 'Pylône - Le désert',
    image: 'img/pylone.png',
    zones: [
      {
        nom: 'Boîtier',
        x: 7,
        y: 39.5,
        largeur: 10,
        hauteur: 20.5,
        action: () => afficherRooms(rooms, 1),
      },
    ],
    preparer: ajouterSignal,
  }

  const boitier = {
    nom: 'Pylône - Le boîtier',
    image: 'img/pylone2.png',
    zones: [
      { nom: '•', x: 22.5, y: 48, largeur: 13.5, hauteur: 24, action: () => appuyer('.') },
      { nom: '—', x: 38.5, y: 48, largeur: 12.5, hauteur: 23.5, action: () => appuyer('-') },
    ],
    preparer(room) {
      const ecran = document.createElement('p')
      ecran.id = 'ecran-morse'
      ecran.className =
        'pointer-events-none flex items-center justify-center font-mono text-[2cqw] font-bold tracking-[0.4em] text-lime-200'
      placer(ecran, { x: 23, y: 26.5, largeur: 27, hauteur: 13 })
      room.append(ecran)
      afficherSaisie()
    },
  }

  const rooms = [desert, boitier]

  // Montre les signes déjà tapés, et des _ pour ceux qui manquent
  function afficherSaisie() {
    const signes = saisie.padEnd(SANS_ESPACES.length, '_')
    document.querySelector('#ecran-morse').textContent = signes
      .replaceAll('.', '•')
      .replaceAll('-', '—')
  }

  function appuyer(signe) {
    saisie += signe
    afficherSaisie()
    if (saisie.length < SANS_ESPACES.length) return

    if (saisie === SANS_ESPACES) {
      reussir("R, Ê, V, E. Le courant revient, le désert s'efface.", terminer)
    } else {
      saisie = ''
      afficherSaisie()
      afficherMessage('Signal refusé. Regarde mieux la lumière.')
    }
  }

  afficherRooms(rooms, 0, 'Le désert des pylônes')
}

// Fait clignoter le code en boucle en haut du grand pylône
function ajouterSignal(room) {
  const lumiere = document.createElement('div')
  lumiere.className =
    'pointer-events-none rounded-full bg-red-400 opacity-0 shadow-[0_0_3cqw_1.5cqw_rgb(255_40_40/0.8)]'
  placer(lumiere, { x: 69.2, y: 30.4, largeur: 1.6, hauteur: 2.8 })
  room.append(lumiere)

  // Règles du morse : trait = 3 points, 1 point de pause entre les signes, 3 entre les lettres
  const signal = gsap.timeline({ repeat: -1, delay: 1, repeatDelay: UNITE * 8 })
  let temps = 0
  for (const signe of CODE) {
    if (signe === ' ') {
      temps += UNITE * 2
      continue
    }
    const duree = signe === '.' ? UNITE : UNITE * 3
    signal.set(lumiere, { opacity: 1 }, temps)
    signal.set(lumiere, { opacity: 0 }, temps + duree)
    temps += duree + UNITE
  }

  afficherMessage('Au loin, une lumière essaie de dire quelque chose.')
  return () => signal.kill()
}
