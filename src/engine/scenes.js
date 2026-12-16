import gsap from 'gsap'
import brume from './brume.svg?url'
import { url } from './prechargement.js'
import { ajouterItem, dessinerItem, possedeItem, viderInventaire, ITEMS } from './inventory.js'

// Mettre à true pour voir le contour des zones cliquables par-dessus les vraies images
const VOIR_ZONES = false

const jeu = document.querySelector('#game')

// Fonction de nettoyage de la room affichée (arrête ses minuteurs, ses écouteurs...)
let nettoyer = null

// Liste des scènes du jeu, et numéro de la prochaine à jouer
let scenesDuJeu = []
let numero = 0
// Change à chaque saut du menu debug : les anciennes scènes encore en cours
// (cinématique, minuteur de reussir...) ne peuvent alors plus lancer la suite
let partie = 0

// Joue les scènes l'une après l'autre.
// Chaque scène reçoit une fonction à appeler quand elle est terminée.
export function enchainerScenes(scenes) {
  scenesDuJeu = scenes
  allerALaScene(0)
}

// Démarre le jeu à partir de la scène numéro "depart" (utilisé par le menu debug)
export function allerALaScene(depart) {
  partie++
  const cettePartie = partie
  numero = depart

  // Coupe une éventuelle cinématique en cours
  document.querySelectorAll('[data-cinematique]').forEach((ecran) => {
    ecran.querySelector('video')?.pause()
    ecran.remove()
  })

  function suivante(finDeScene = true) {
    if (cettePartie !== partie) return // une autre partie a été lancée depuis
    const scene = scenesDuJeu[numero]
    numero++
    const room = finDeScene && jeu.querySelector('[data-room]')
    if (scene) cacherScene(() => {
      if (cettePartie !== partie) return
      // Les changements de vue dans un même cauchemar passent par afficherRooms.
      viderInventaire()
      scene(() => suivante())
    }, room)
  }

  suivante(false)
}

// Le masque passe de sa partie opaque à sa partie transparente en remontant.
function evaporer(room, suite) {
  document.querySelector('#inventory').hidden = true
  const sortie = gsap.timeline({ onComplete: suite })
  sortie.set(room, {
    maskImage: `url("${brume}")`, maskSize: '100% 300%', maskPosition: '50% 0%',
    filter: 'blur(0px) saturate(1) brightness(1)',
  })
  sortie.to(room, {
    duration: 1.65, maskPosition: '50% 100%', yPercent: -6, scale: 1.07,
    filter: 'blur(10px) saturate(0.25) brightness(1.45)', ease: 'sine.inOut',
  }, 0)
  sortie.to(room, { opacity: 0, duration: 0.85 }, 0.8)
  // Le menu debug peut interrompre la sortie avant la vidéo.
  nettoyer = () => sortie.kill()
}

export function cacherScene(suite, room = null) {
  jeu.inert = true // bloque les clics pendant la transition
  nettoyer?.()
  nettoyer = null
  function finir() {
    nettoyer = null
    jeu.replaceChildren()
    suite()
  }
  if (room && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    evaporer(room, finir)
    return
  }
  gsap.to(jeu, {
    opacity: 0,
    duration: jeu.children.length > 0 ? 0.4 : 0,
    onComplete: finir,
  })
}

// Écran plein cadre avec un titre, un texte et un bouton (accueil, fin)
//   fond    : image ou vidéo affichée derrière le texte
//   couleur : couleur du texte et du bouton
//   voile   : dégradé placé entre le fond et le texte, pour que le texte reste lisible
export function afficherEcran({ fond, couleur, voile, titre, texte, bouton, note, action }) {
  const ecran = document.createElement('div')
  ecran.className = 'fixed inset-0 overflow-hidden'
  ecran.style.color = couleur

  fond.className = 'absolute inset-0 h-full w-full object-cover'

  const degrade = document.createElement('div')
  degrade.className = 'absolute inset-0'
  degrade.style.background = voile

  const bloc = document.createElement('div')
  bloc.className =
    'absolute inset-y-0 left-[7vw] flex max-w-[80vw] flex-col items-start justify-center gap-[3vh]'

  const h1 = document.createElement('h1')
  h1.className = 'font-serif text-[clamp(2.5rem,8vw,9rem)] leading-none tracking-[0.12em]'
  h1.textContent = titre

  const p = document.createElement('p')
  p.className = 'max-w-[34ch] text-[clamp(1rem,1.6vw,1.75rem)] leading-relaxed'
  p.textContent = texte

  const b = document.createElement('button')
  b.className =
    'mt-[2vh] cursor-pointer border border-current px-8 py-3 text-[clamp(1rem,1.4vw,1.5rem)] tracking-widest transition-[letter-spacing] duration-500 hover:tracking-[0.25em]'
  b.textContent = bouton
  b.addEventListener('click', action)

  const petit = document.createElement('p')
  petit.className = 'text-sm opacity-70'
  petit.textContent = note

  bloc.append(h1, p, b, petit)
  ecran.append(fond, degrade, bloc)

  cacherScene(() => {
    document.querySelector('#inventory').hidden = true
    jeu.append(ecran)
    jeu.inert = false
    gsap.to(jeu, { opacity: 1, duration: 1.5 })

    // Le titre sort du flou, puis le reste apparaît
    gsap.from(h1, { opacity: 0, filter: 'blur(20px)', duration: 2.5 })
    gsap.from([p, b, petit], { opacity: 0, duration: 1, delay: 1, stagger: 0.3 })
    // Le fond grossit et rétrécit lentement, comme une respiration
    const respiration = gsap.to(fond, {
      scale: 1.05,
      duration: 4,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    })
    nettoyer = () => respiration.kill()
  })
}

// Affiche un écran libre (sans inventaire), après un fondu depuis le noir.
//   preparer : appelée une fois l'écran dans la page ; peut renvoyer une fonction de nettoyage
export function afficherPlein(element, preparer) {
  cacherScene(() => {
    document.querySelector('#inventory').hidden = true
    jeu.append(element)
    nettoyer = preparer?.() ?? null
    jeu.inert = false
    gsap.to(jeu, { opacity: 1, duration: 1.5 })
  })
}

// Affiche les rooms d'un cauchemar, en commençant par la première.
// S'il y en a plusieurs, des flèches à gauche et à droite permettent de passer de l'une à l'autre.
export function afficherRooms(rooms, numero = 0, lieu = '') {
  // Le modulo (%) fait une boucle : après la dernière room, on revient à la première
  const aller = (pas) => afficherRooms(rooms, (numero + pas + rooms.length) % rooms.length)
  // Seul l'appel initial fournit le lieu, les flèches ne le répètent pas.
  afficherRoom(rooms[numero], rooms.length > 1 ? aller : null, lieu)
}

function afficherLieu(lieu) {
  const titre = document.createElement('p')
  titre.className =
    'pointer-events-none fixed top-[calc(4vh+1.75rem)] left-[3vw] z-30 bg-black/65 px-4 py-2 font-serif text-[clamp(1rem,2vw,2rem)] tracking-wider text-white'
  titre.textContent = lieu
  jeu.append(titre)
  gsap.timeline({ onComplete: () => titre.remove() })
    .from(titre, { opacity: 0, y: -6, duration: 0.5 })
    .to(titre, { opacity: 0, duration: 0.7, delay: 2 })
}

// Affiche une room. Les flèches explicites remplacent la navigation en boucle.
//   image    : image de fond, recadrée en 16:9
//   video    : vidéo de fond jouée en boucle et sans son (à la place de l'image)
//   cadrage  : partie de l'image à garder si elle n'est pas en 16:9 ('50% 0%' = le haut)
//   filtre   : filtre CSS appliqué à l'image
//   zones, items : positions en % de la room (x = gauche, y = haut)
//   preparer : fonction appelée quand la room s'affiche, pour y ajouter une mécanique.
//              Elle peut renvoyer une fonction de nettoyage, appelée quand on quitte la room.
async function afficherRoom(
  { nom, image, video, couleur = '#111', cadrage = '50% 50%', filtre = '', zones = [], items = [], preparer, fleches },
  aller,
  lieu,
) {
  jeu.inert = true // pas de clic pendant le chargement de l'image

  // La room garde toujours le format 16:9, donc les zones restent
  // bien placées sur l'image quelle que soit la taille de l'écran
  const room = document.createElement('div')
  room.dataset.room = ''
  room.className = '@container relative aspect-video w-[min(100vw,177.78vh)]'
  room.style.backgroundColor = couleur

  const boutonsZones = zones.map(creerZone)
  // On ne montre pas les items déjà ramassés
  const boutonsItems = items.filter((item) => !possedeItem(item.id)).map(creerItem)

  const fond = document.createElement(video ? 'video' : 'img')
  fond.className = 'absolute inset-0 h-full w-full object-cover'
  if (video) {
    Object.assign(fond, { muted: true, loop: true, autoplay: true, playsInline: true })
  } else {
    fond.alt = ''
  }
  fond.src = video ? url(video) : image
  fond.style.objectPosition = cadrage
  fond.style.filter = filtre

  try {
    // attend que l'image (ou la première image de la vidéo) soit prête
    if (video) await attendreVideo(fond)
    else await fond.decode()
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
    if (lieu) afficherLieu(lieu)
    document.querySelector('#inventory').hidden = false
    nettoyer = preparer?.(room) ?? null
    // Les flèches sont ajoutées en dernier pour rester au-dessus du reste
    const directions = fleches ?? (aller ? { gauche: () => aller(-1), droite: () => aller(1) } : {})
    for (const [cote, action] of Object.entries(directions)) {
      room.append(creerFleche(cote, action))
    }
    jeu.inert = false
    gsap.to(jeu, { opacity: 1, duration: 0.4 })
  })
}

// Promesse résolue quand la vidéo peut s'afficher, rejetée si elle est absente
function attendreVideo(video) {
  return new Promise((resolve, reject) => {
    video.addEventListener('loadeddata', resolve, { once: true })
    video.addEventListener('error', reject, { once: true })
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
  fleche.addEventListener('click', aller)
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

  item.addEventListener('click', () => envoyerDansInventaire(item, id))

  return item
}

// Fait s'envoler un élément de la room jusqu'à l'inventaire, puis y ajoute l'item "id"
export function envoyerDansInventaire(element, id) {
  const partieDuRamassage = partie
  element.disabled = true // un seul clic possible
  element.style.pointerEvents = 'none'
  gsap.killTweensOf(element)

  // Distance entre l'élément et le centre de l'inventaire
  const depart = element.getBoundingClientRect()
  const arrivee = document.querySelector('#inventory').getBoundingClientRect()
  const dx = arrivee.left + arrivee.width / 2 - (depart.left + depart.width / 2)
  const dy = arrivee.top + arrivee.height / 2 - (depart.top + depart.height / 2)

  gsap.to(element, {
    x: `+=${dx}`,
    y: `+=${dy}`,
    rotation: 360,
    duration: 0.7,
    ease: 'power2.in',
    onComplete: () => {
      if (partieDuRamassage !== partie) return
      element.remove()
      ajouterItem(id)
      afficherMessage(`${ITEMS[id].nom} : ajouté à l'inventaire`)
    },
  })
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
