import gsap from 'gsap'
import { afficherRooms, afficherMessage } from '../engine/scenes.js'
import { ajouterItem, dessinerItem, possedeItem } from '../engine/inventory.js'
import { ambiance, bruitage } from '../engine/son.js'

const TEXTE_ARRIVEE = "C'est étrange... J'ai l'impression d'être déjà venu ici..."
const BALLONS = [
  { nom: 'jaune', image: 'yellow', x: 39, y: 21, couleur: '#ffce32' },
  { nom: 'vert', image: 'green', x: 46.5, y: 13, couleur: '#15964b' },
  { nom: 'rouge', image: 'red', x: 54, y: 18, couleur: '#ce2035' },
  { nom: 'bleu', image: 'blue', x: 61.5, y: 12, couleur: '#165add' },
]

function permutations(indices) {
  if (!indices.length) return ['']
  return indices.flatMap(i =>
    permutations(indices.filter(j => j !== i)).map(suite => i + suite),
  )
}

const codes = permutations(BALLONS.map((_, i) => i))
let historique = []
function tirerOrdre() {
  const cle = 'dreamcore-codes'
  try {
    const sauvegarde = JSON.parse(localStorage.getItem(cle))
    if (Array.isArray(sauvegarde)) historique = sauvegarde.filter(code => codes.includes(code))
  } catch { /* Historique en mémoire si le stockage est indisponible. */ }

  let choix = codes.filter(code => !historique.includes(code))
  if (!choix.length) {
    choix = codes.filter(code => code !== historique.at(-1))
    historique = []
  }
  const code = choix[Math.floor(Math.random() * choix.length)]
  historique.push(code)
  try {
    localStorage.setItem(cle, JSON.stringify(historique))
  } catch { /* La partie peut continuer en mémoire. */ }
  return [...code].map(i => BALLONS[i])
}

export function dreamcore(terminer) {
  ambiance('dreamcore')
  const ordre = tirerOrdre()
  let etape = 0
  let premiereVisite = true
  let premiereEntreeMaison = true
  let mannequinAuSol = false
  let mannequinOuvert = false

  const dehors = {
    nom: 'Dreamcore - Dehors',
    image: 'img/dreamcore/outside.webp',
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
        bouton.className = 'absolute w-[11%] -translate-x-1/2 -translate-y-1/2 enabled:cursor-pointer'
        bouton.disabled = !possedeItem('couteau')
        bouton.style.left = ballon.x + '%'
        bouton.style.top = ballon.y + '%'
        // Exclure les marges transparentes du PNG de la zone cliquable.
        bouton.style.clipPath = 'ellipse(27% 32% at 50% 50%)'
        bouton.hidden = ordre.indexOf(ballon) < etape
        const image = document.createElement('img')
        image.src = 'img/dreamcore/' + ballon.image + '.webp'
        image.alt = 'Ballon ' + ballon.nom
        image.draggable = false
        image.className = 'block w-full'
        bouton.append(image)
        bouton.addEventListener('click', () => animations.add(() => eclater(bouton, ballon)))
        room.append(bouton)
        return bouton
      })

      function eclater(bouton, ballon) {
        if (room.inert || bouton.hidden || !possedeItem('couteau')) return
        document.querySelector('#message')?.remove()
        const correct = ballon === ordre[etape]
        etape = correct ? etape + 1 : 0
        room.inert = !correct || etape === ordre.length
        bouton.hidden = true
        bruitage('ballon')
        explosion(room, ballon)

        if (!correct) {
          gsap.delayedCall(0.55, () => {
            touches.forEach(touche => { touche.hidden = false })
            gsap.fromTo(touches, { scale: 0 }, {
              scale: 1, duration: 0.35, ease: 'back.out(2)',
              onComplete: () => { room.inert = false },
            })
          })
        } else if (etape === ordre.length) {
          bruitage('victoire') // des enfants applaudissent, quelque part
          gsap.delayedCall(1.45, terminer)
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
    image: 'img/dreamcore/inside.webp',
    fleches: { gauche: () => afficherRooms([dehors]) },
    preparer(room) {
      if (premiereEntreeMaison) {
        premiereEntreeMaison = false
        afficherMessage('... je ne devrais pas rester ici trop longtemps.')
      }

      function montrerCode() {
        const ouvert = document.createElement('div')
        ouvert.className = 'pointer-events-none absolute left-[21.4%] top-[62%] h-[45%] w-[62%]'
        const image = document.createElement('img')
        image.src = 'img/dreamcore/pendu_ouvert.webp'
        image.alt = 'Mannequin ouvert. De gauche à droite : ' + ordre.map(b => b.nom).join(', ')
        image.className = 'h-full w-full drop-shadow-lg'
        ouvert.append(image)
        const pastilles = document.createElement('div')
        pastilles.className = 'absolute left-[57.5%] top-[52%] flex -translate-x-1/2 -translate-y-1/2 gap-[0.55cqw]'
        for (const ballon of ordre) {
          const point = document.createElement('span')
          point.className = 'size-[1.9cqw] rounded-full shadow-inner'
          point.style.backgroundColor = ballon.couleur
          pastilles.append(point)
        }
        ouvert.append(pastilles)
        room.append(ouvert)
      }
      if (mannequinOuvert) {
        montrerCode()
        return
      }

      let fondu
      function permettreOuverture() {
        const zone = document.createElement('button')
        zone.className = 'absolute left-[29%] top-[76%] h-[18%] w-[45%] cursor-pointer'
        zone.setAttribute('aria-label', 'Ouvrir le mannequin en mousse')
        room.append(zone)
        zone.addEventListener('click', () => {
          if (!possedeItem('couteau') || fondu) return
          bruitage('decoupe')
          room.inert = true
          document.querySelector('#message')?.remove()
          const noir = document.createElement('div')
          noir.className = 'fixed inset-0 z-50 bg-black opacity-0'
          room.append(noir)
          fondu = gsap.timeline({
            onComplete() {
              noir.remove()
              room.inert = false
            },
          })
          fondu.to(noir, { opacity: 1, duration: 0.55 })
            .call(() => {
              mannequinOuvert = true
              zone.remove()
              mannequin.remove()
              montrerCode()
            })
            .to(noir, { opacity: 0, delay: 0.5, duration: 0.65 })
        })
      }
      const nettoyer = () => fondu?.kill()
      // Le PNG est déjà aligné sur le décor de 2560 × 1440.
      const mannequin = document.createElement('img')
      mannequin.src = 'img/dreamcore/pendu.webp'
      mannequin.alt = 'Mannequin en mousse'
      mannequin.className = 'pointer-events-none absolute inset-0 h-full w-full'
      mannequin.style.transformOrigin = '30% 77%'
      room.append(mannequin)

      const auSol = 'translateY(8%) rotate(90deg) scaleX(0.7)'
      function poser() {
        mannequin.style.transform = auSol
        mannequin.style.filter = 'drop-shadow(0 0.6cqw 0.5cqw rgb(0 0 0 / 0.55))'
      }
      if (mannequinAuSol) {
        poser()
        permettreOuverture()
        return nettoyer
      }
      if (!possedeItem('couteau')) return

      const zone = document.createElement('button')
      zone.className = 'absolute left-[24%] top-0 h-[78%] w-[13%] cursor-pointer'
      zone.setAttribute('aria-label', 'Couper la corde du mannequin')
      room.append(zone)
      zone.addEventListener('click', () => {
        if (!possedeItem('couteau')) return
        bruitage('corde')
        mannequinAuSol = true
        zone.remove()
        poser()
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          permettreOuverture()
          return
        }
        const chute = mannequin.animate([
          { transform: 'none', easing: 'ease-in' },
          { transform: 'translateY(8%) rotate(4deg)', offset: 0.26, easing: 'ease-in' },
          { transform: auSol, offset: 0.82, easing: 'ease-out' },
          { transform: 'translateY(8%) rotate(87deg) scaleX(0.7)', offset: 0.9 },
          { transform: auSol },
        ], 1000)
        chute.onfinish = permettreOuverture
      })
      return nettoyer
    },
    zones: [{
      nom: 'Couloir vers la cuisine', x: 76, y: 3, largeur: 8.5, hauteur: 50,
      action: () => afficherRooms([cuisine]),
    }],
  }

  const cuisine = {
    nom: 'Dreamcore - Cuisine',
    image: 'img/dreamcore/kitchen.webp',
    fleches: { gauche: () => afficherRooms([dedans]) },
    preparer(room) {
      if (possedeItem('couteau')) return
      const bouton = document.createElement('button')
      bouton.className = 'absolute left-[17%] top-[53%] w-[9%] cursor-pointer'
      const couteau = dessinerItem('couteau')
      couteau.className = 'block w-full drop-shadow-sm'
      couteau.style.transform = 'scaleY(0.75) rotate(18deg)'
      couteau.draggable = false
      bouton.append(couteau)
      bouton.addEventListener('click', () => {
        ajouterItem('couteau')
        bouton.remove()
        afficherMessage("Il est écrit sur la lame que ce couteau sert à ouvrir les corps...")
      })
      room.append(bouton)
    },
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

  const couleurs = [couleur, '#ff5489', '#ffdf36', '#58ecff', '#be80ff', '#69ee85', '#ff843c', '#fff']
  const hasard = gsap.utils.random
  const largeur = room.clientWidth
  const nombre = 48
  for (let i = 0; i < nombre; i++) {
    const eclat = document.createElement('span')
    eclat.className = 'absolute left-0 top-0'
    const taille = hasard(0.35, 0.65)
    eclat.style.width = taille + 'cqw'
    eclat.style.height = taille * [1, 1.8, 2.6][i % 3] + 'cqw'
    eclat.style.borderRadius = i % 3 === 0 ? '50%' : '12%'
    eclat.style.backgroundColor = i % 4 === 0 ? couleur : hasard(couleurs)
    centre.append(eclat)
    const angle = (i + Math.random()) * 2 * Math.PI / nombre
    const distance = largeur * hasard(0.05, 0.15)
    const duree = hasard(0.9, 1.4)
    const jet = duree * 0.24
    const dx = Math.cos(angle) * distance
    const dy = Math.sin(angle) * distance * 0.6
    animation.to(eclat, {
      x: dx, y: dy, duration: jet, ease: 'power2.out',
    }, 0)
    animation.to(eclat, {
      y: dy + largeur * hasard(0.09, 0.19), duration: duree - jet, ease: 'power1.in',
    }, jet)
    animation.to(eclat, {
      x: dx + largeur * hasard(-0.025, 0.025), duration: (duree - jet) / 3,
      repeat: 2, yoyo: true, ease: 'sine.inOut',
    }, jet)
    animation.to(eclat, {
      rotation: hasard(-540, 540), rotationX: hasard(360, 900), duration: duree, ease: 'none',
    }, 0)
    animation.to(eclat, { opacity: 0, duration: 0.35 }, duree - 0.35)
  }
}
