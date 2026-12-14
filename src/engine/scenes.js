import gsap from 'gsap'
import { ajouterItem, dessinerItem, possedeItem, ITEMS } from './inventory.js'

// Mettre à true pour voir le contour des zones cliquables par-dessus les vraies images
const VOIR_ZONES = false

const jeu = document.querySelector('#game')

// Fonction de nettoyage de la room affichée (arrête ses minuteurs, ses écouteurs...)
let nettoyer = null

// Joue les scènes l'une après l'autre.
// Chaque scène reçoit une fonction à appeler quand elle est terminée.
export function enchainerScenes(scenes) {
  let numero = 0

  function suivante() {
    const scene = scenes[numero]
    numero++
    if (scene) cacherScene(() => scene(suivante))
  }

  suivante()
}

// Fondu vers le noir, vide #game, puis appelle "suite"
export function cacherScene(suite) {
  jeu.inert = true // bloque les clics pendant la transition
  nettoyer?.()
  nettoyer = null
  gsap.to(jeu, {
    opacity: 0,
    duration: jeu.children.length > 0 ? 0.4 : 0,
    onComplete: () => {
      jeu.replaceChildren()
      suite()
    },
  })
}

// Remplace ce qui est affiché dans #game par un nouvel élément, en fondu
export function afficherScene(element) {
  cacherScene(() => {
    jeu.append(element)
    jeu.inert = false
    gsap.to(jeu, { opacity: 1, duration: 0.4 })
  })
}

// Écran simple avec un titre, un texte et un bouton (accueil, fin)
export function afficherEcran({ titre, texte, bouton, action }) {
  const ecran = document.createElement('div')
  ecran.className = 'flex flex-col items-center gap-6 px-8 text-center'

  const h1 = document.createElement('h1')
  h1.className = 'text-5xl font-bold'
  h1.textContent = titre

  const p = document.createElement('p')
  p.className = 'text-xl text-white/70'
  p.textContent = texte

  const b = document.createElement('button')
  b.className = 'cursor-pointer rounded border border-white px-6 py-3 text-xl hover:bg-white/20'
  b.textContent = bouton
  b.addEventListener('click', action)

  ecran.append(h1, p, b)
  afficherScene(ecran)
}

// Affiche les rooms d'un cauchemar, en commençant par la première.
// S'il y en a plusieurs, des flèches à gauche et à droite permettent de passer de l'une à l'autre.
export function afficherRooms(rooms, numero = 0) {
  // Le modulo (%) fait une boucle : après la dernière room, on revient à la première
  const aller = (pas) => afficherRooms(rooms, (numero + pas + rooms.length) % rooms.length)
  afficherRoom(rooms[numero], rooms.length > 1 ? aller : null)
}

// Affiche une room. Voir src/scenes/black.js pour un exemple simple.
//   image    : image de fond, recadrée en 16:9
//   cadrage  : partie de l'image à garder si elle n'est pas en 16:9 ('50% 0%' = le haut)
//   filtre   : filtre CSS appliqué à l'image
//   zones, items : positions en % de la room (x = gauche, y = haut)
//   preparer : fonction appelée quand la room s'affiche, pour y ajouter une mécanique.
//              Elle peut renvoyer une fonction de nettoyage, appelée quand on quitte la room.
async function afficherRoom(
  { nom, image, couleur = '#111', cadrage = '50% 50%', filtre = '', zones = [], items = [], preparer },
  aller,
) {
  jeu.inert = true // pas de clic pendant le chargement de l'image

  // La room garde toujours le format 16:9, donc les zones restent
  // bien placées sur l'image quelle que soit la taille de l'écran
  const room = document.createElement('div')
  room.className = '@container relative aspect-video w-[min(100vw,177.78vh)]'
  room.style.backgroundColor = couleur

  const boutonsZones = zones.map(creerZone)
  // On ne montre pas les items déjà ramassés
  const boutonsItems = items.filter((item) => !possedeItem(item.id)).map(creerItem)

  const fond = document.createElement('img')
  fond.className = 'absolute inset-0 h-full w-full object-cover'
  fond.alt = ''
  fond.src = image
  fond.style.objectPosition = cadrage
  fond.style.filter = filtre

  try {
    await fond.decode() // attend que l'image soit prête
    room.append(fond)
    // Avec une vraie image, les zones deviennent invisibles
    if (!VOIR_ZONES) boutonsZones.forEach((zone) => zone.classList.add('opacity-0'))
  } catch {
    // Image absente : on affiche le nom de la room à la place
    const titre = document.createElement('p')
    titre.className = 'absolute inset-x-0 top-6 text-center text-2xl text-white/70'
    titre.textContent = nom
    room.append(titre)
  }

  room.append(...boutonsZones, ...boutonsItems)

  cacherScene(() => {
    jeu.append(room)
    nettoyer = preparer?.(room) ?? null
    // Les flèches sont ajoutées en dernier pour rester au-dessus du reste
    if (aller) room.append(creerFleche('gauche', aller), creerFleche('droite', aller))
    jeu.inert = false
    gsap.to(jeu, { opacity: 1, duration: 0.4 })
  })
}

// Flèche de navigation entre les rooms
function creerFleche(cote, aller) {
  const fleche = document.createElement('button')
  fleche.className = `absolute top-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-black/50 px-4 py-3 text-3xl hover:bg-white/30 ${
    cote === 'gauche' ? 'left-[1%]' : 'right-[1%]'
  }`
  fleche.textContent = cote === 'gauche' ? '❮' : '❯'
  fleche.title = `Aller à ${cote}`
  fleche.addEventListener('click', () => aller(cote === 'gauche' ? -1 : 1))
  return fleche
}

// Place un élément dans une room, avec une position et une taille en %
export function placer(element, { x, y, largeur, hauteur }) {
  element.style.position = 'absolute'
  element.style.left = `${x}%`
  element.style.top = `${y}%`
  element.style.width = `${largeur}%`
  element.style.height = `${hauteur}%`
  return element
}

// Énigme résolue : bloque les clics, affiche un message, puis termine le cauchemar
export function reussir(texte, terminer) {
  jeu.inert = true
  afficherMessage(texte)
  gsap.delayedCall(2.5, terminer)
}

// Zone cliquable rectangulaire
function creerZone({ nom, x, y, largeur, hauteur, action }) {
  const zone = document.createElement('button')
  zone.className =
    'cursor-pointer border-2 border-dashed border-white/60 hover:bg-white/10'
  placer(zone, { x, y, largeur, hauteur })
  zone.textContent = nom
  zone.addEventListener('click', action)
  return zone
}

// Item ramassable : il flotte, puis s'envole vers l'inventaire quand on clique dessus
function creerItem({ id, x, y }) {
  const item = document.createElement('button')
  item.className = 'absolute cursor-pointer p-2'
  item.style.left = `${x}%`
  item.style.top = `${y}%`
  item.append(dessinerItem(id))

  // Flottement en boucle
  gsap.to(item, { y: -10, duration: 1, repeat: -1, yoyo: true, ease: 'sine.inOut' })

  item.addEventListener('click', () => {
    item.disabled = true // un seul clic possible
    gsap.killTweensOf(item)

    // Distance entre l'item et le centre de l'inventaire
    const depart = item.getBoundingClientRect()
    const arrivee = document.querySelector('#inventory').getBoundingClientRect()
    const dx = arrivee.left + arrivee.width / 2 - (depart.left + depart.width / 2)
    const dy = arrivee.top + arrivee.height / 2 - (depart.top + depart.height / 2)

    gsap.to(item, {
      x: `+=${dx}`,
      y: `+=${dy}`,
      rotation: 360,
      duration: 0.7,
      ease: 'power2.in',
      onComplete: () => {
        item.remove()
        ajouterItem(id)
        afficherMessage(`${ITEMS[id].nom} : ajouté à l'inventaire`)
      },
    })
  })

  return item
}

// Petit message en bas de l'écran, qui disparaît tout seul
export function afficherMessage(texte) {
  document.querySelector('#message')?.remove() // un seul message à la fois

  const message = document.createElement('p')
  message.id = 'message'
  message.className =
    'pointer-events-none fixed inset-x-0 bottom-8 z-30 mx-auto w-fit max-w-[90vw] rounded bg-black/80 px-6 py-3 text-lg'
  message.textContent = texte
  document.body.append(message)

  gsap
    .timeline({ onComplete: () => message.remove() })
    .from(message, { opacity: 0, y: 20, duration: 0.3 })
    // Plus le texte est long, plus il reste affiché
    .to(message, { opacity: 0, duration: 0.3, delay: Math.max(2, texte.length * 0.06) })
}
