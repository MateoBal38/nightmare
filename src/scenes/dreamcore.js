import gsap from 'gsap'
import { afficherRooms, afficherMessage } from '../engine/scenes.js'

const ORDRE = ['bleu', 'rouge', 'jaune', 'vert']
const TEXTE_ARRIVEE = 'Quatre ballons au-dessus de la maison… Lequel dois-je éclater en premier ?'
const BALLONS = [
  { nom: 'jaune', image: 'yellow', x: 39, y: 21, couleur: '#ffce32' },
  { nom: 'vert', image: 'green', x: 46.5, y: 13, couleur: '#15964b' },
  { nom: 'rouge', image: 'red', x: 54, y: 18, couleur: '#ce2035' },
  { nom: 'bleu', image: 'blue', x: 61.5, y: 12, couleur: '#165add' },
]

export function dreamcore(terminer) {
  let etape = 0
  let premiereVisite = true

  const dehors = {
    nom: 'Dreamcore - Dehors',
    image: 'img/dreamcore/outside.jpg',
    zones: [{
      nom: 'Maison', x: 38, y: 34, largeur: 26, hauteur: 31,
      action: () => afficherRooms([dedans]),
    }],
    preparer(room) {
      if (premiereVisite) {
        premiereVisite = false
        afficherMessage(TEXTE_ARRIVEE)
      }

      const animations = gsap.context(() => {}, room)
      const touches = BALLONS.map((ballon) => {
        const bouton = document.createElement('button')
        bouton.className = 'absolute w-[11%] -translate-x-1/2 -translate-y-1/2 cursor-pointer'
        bouton.style.left = ballon.x + '%'
        bouton.style.top = ballon.y + '%'
        // Exclure les marges transparentes du PNG de la zone cliquable.
        bouton.style.clipPath = 'ellipse(27% 32% at 50% 50%)'
        bouton.hidden = ORDRE.indexOf(ballon.nom) < etape
        const image = document.createElement('img')
        image.src = 'img/dreamcore/' + ballon.image + '.png'
        image.alt = 'Ballon ' + ballon.nom
        image.draggable = false
        image.className = 'block w-full'
        bouton.append(image)
        bouton.addEventListener('click', () => animations.add(() => eclater(bouton, ballon)))
        room.append(bouton)
        return bouton
      })

      function eclater(bouton, ballon) {
        if (room.inert || bouton.hidden) return
        document.querySelector('#message')?.remove()
        const correct = ballon.nom === ORDRE[etape]
        etape = correct ? etape + 1 : 0
        room.inert = !correct || etape === ORDRE.length
        bouton.hidden = true
        explosion(room, ballon)

        if (!correct) {
          gsap.delayedCall(0.55, () => {
            touches.forEach(touche => { touche.hidden = false })
            gsap.fromTo(touches, { scale: 0 }, {
              scale: 1, duration: 0.35, ease: 'back.out(2)',
              onComplete: () => { room.inert = false },
            })
          })
        } else if (etape === ORDRE.length) {
          gsap.delayedCall(0.7, terminer)
        }
      }

      return () => {
        animations.revert()
        document.querySelector('#message')?.remove()
      }
    },
  }

  const dedans = {
    nom: 'Dreamcore - Dedans',
    image: 'img/dreamcore/inside.jpg',
    fleches: { gauche: () => afficherRooms([dehors]) },
  }

  afficherRooms([dehors], 0, 'Dreamcore')
}

function explosion(room, { x, y, couleur }) {
  const centre = document.createElement('div')
  centre.className = 'pointer-events-none absolute'
  centre.style.left = x + '%'
  centre.style.top = y + '%'
  room.append(centre)
  const choc = document.createElement('div')
  choc.className = 'absolute size-[5cqw] -translate-x-1/2 -translate-y-1/2 rounded-full border-[0.3cqw] border-white'
  centre.append(choc)
  const animation = gsap.timeline({ onComplete: () => centre.remove() })
  animation.to(choc, { scale: 2.3, opacity: 0, duration: 0.22 }, 0)

  for (let i = 0; i < 22; i++) {
    const eclat = document.createElement('span')
    eclat.className = 'absolute h-[0.85cqw] w-[0.4cqw] rounded-sm'
    eclat.style.backgroundColor = i % 5 ? couleur : '#fff'
    centre.append(eclat)
    const angle = (i + Math.random()) * 2 * Math.PI / 22
    const distance = room.clientWidth * (0.04 + Math.random() * 0.06)
    animation.to(eclat, {
      x: Math.cos(angle) * distance, y: Math.sin(angle) * distance,
      rotation: Math.random() * 540, duration: 0.32, ease: 'power3.out',
    }, 0)
    animation.to(eclat, {
      y: '+=' + room.clientWidth * 0.035, opacity: 0, scale: 0, duration: 0.28, ease: 'power2.in',
    }, 0.32)
  }
}
