import gsap from 'gsap'
import { lecteurVideo } from './prechargement.js'
import { ajouterItem, dessinerItem, possedeItem, viderInventaire, ITEMS } from './inventory.js'
import { retrouverFragment } from './sauvegarde.js'
import { TEXTES } from '../textes.js'

// Mettre à true pour voir le contour des zones cliquables par-dessus les vraies images
const VOIR_ZONES = false

const jeu = document.querySelector('#game')

// Fonction de nettoyage de la room affichée (arrête ses minuteurs, ses écouteurs...)
let nettoyer = null

// Liste des scènes du jeu, et numéro de la prochaine à jouer
let scenesDuJeu = []
let numero = 0
// Première scène qui compte dans la barre de progression, et fonction appelée à chaque scène
let debutPartie = 0
let surScene = null
// Change à chaque reprise de partie : les anciennes scènes encore en cours
// (cinématique, minuteur de reussir...) ne peuvent alors plus lancer la suite
let partie = 0

// Joue les scènes l'une après l'autre.
// Chaque scène reçoit une fonction à appeler quand elle est terminée.
//   debut    : numéro de la première scène de la partie (la barre de progression part de là)
//   surScene : appelée avec le numéro de chaque scène qui commence (pour la sauvegarde)
export function enchainerScenes(scenes, options = {}) {
  scenesDuJeu = scenes
  debutPartie = options.debut ?? 0
  surScene = options.surScene ?? null
  allerALaScene(0)
}

// Avancement de la partie, de 0 (première scène de la partie) à 1 (dernière scène)
export function progression() {
  const actuelle = numero - 1
  const derniere = scenesDuJeu.length - 1
  if (derniere <= debutPartie) return 0
  return Math.min(1, Math.max(0, (actuelle - debutPartie) / (derniere - debutPartie)))
}

// Démarre ou reprend le jeu à partir de la scène numéro "depart".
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
      surScene?.(numero - 1)
      // Les changements de vue dans un même cauchemar passent par afficherRooms.
      viderInventaire()
      scene(() => suivante())
    }, room)
  }

  suivante(false)
}

// Une seule texture réutilisée à toutes les sorties. Le navigateur agrandit
// la brume basse résolution sans appliquer de filtre au décor.
function creerBrume() {
  const voile = document.createElement('canvas')
  voile.width = 384
  voile.height = 216
  voile.className = 'pointer-events-none absolute inset-0 z-50 h-full w-full'
  const contexte = voile.getContext('2d')
  if (!contexte) return voile

  // Bord irrégulier, avec un léger reflet bleuté avant le noir opaque.
  for (let x = 0; x < voile.width; x++) {
    const vague = 16 * Math.sin(x / 39) + 10 * Math.sin(x / 16) + 4 * Math.sin(x / 5)
    const haut = 34 + vague
    const degrade = contexte.createLinearGradient(0, haut, 0, haut + 106)
    degrade.addColorStop(0, 'transparent')
    degrade.addColorStop(0.25, 'rgba(144, 164, 182, 0.13)')
    degrade.addColorStop(0.56, 'rgba(22, 30, 42, 0.65)')
    degrade.addColorStop(1, 'black')
    contexte.fillStyle = degrade
    contexte.fillRect(x, 0, 1, voile.height)
  }
  return voile
}

let brume
function evaporer(room, suite) {
  document.querySelector('#inventory').hidden = true
  room.querySelectorAll('video').forEach(video => video.pause())
  brume ??= creerBrume()
  jeu.append(brume)

  // Seules la transformation et l'opacité changent pendant l'animation.
  const duree = 1650
  const sortie = room.animate([
    { transform: 'none', opacity: 1 },
    { transform: 'translateY(-2%) scale(1.03)', opacity: 0.9, offset: 0.42 },
    { transform: 'translateY(-6%) scale(1.07)', opacity: 0 },
  ], { duration: duree, easing: 'ease-in-out', fill: 'forwards' })
  const montee = brume.animate([
    { transform: 'translateY(100%)' },
    { transform: 'translateY(-30%)' },
  ], { duration: duree, easing: 'ease-in-out', fill: 'forwards' })

  function arreter() {
    sortie.onfinish = null
    sortie.cancel()
    montee.cancel()
    brume.remove()
  }
  sortie.onfinish = () => {
    arreter()
    suite()
  }
  nettoyer = arreter
}

export function cacherScene(suite, room = null) {
  jeu.inert = true // bloque les clics pendant la transition
  nettoyer?.()
  nettoyer = null
  function finir() {
    nettoyer = null
    // Les lecteurs vidéo préparés sont réutilisés : on les arrête avant de les retirer
    jeu.querySelectorAll('video').forEach((video) => video.pause())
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

// Titre du lieu en haut à gauche, à l'arrivée dans un cauchemar.
//   lieu : un texte, ou { titre, perte } : "perte" dit en dessous ce que ce cauchemar t'a pris
function afficherLieu(lieu) {
  const { titre: nom, perte } = typeof lieu === 'string' ? { titre: lieu } : lieu
  const titre = document.createElement('div')
  titre.className =
    'pointer-events-none fixed top-[calc(4vh+1.75rem)] left-[3vw] z-30 flex flex-col gap-1 bg-black/65 px-4 py-2 font-serif text-white'
  const ligneNom = document.createElement('p')
  ligneNom.className = 'text-[clamp(1rem,2vw,2rem)] tracking-wider'
  ligneNom.textContent = nom
  titre.append(ligneNom)
  if (perte) {
    const lignePerte = document.createElement('p')
    lignePerte.className = 'text-[clamp(0.8rem,1.1vw,1.15rem)] italic text-white/75'
    lignePerte.textContent = perte
    titre.append(lignePerte)
  }
  jeu.append(titre)
  gsap.timeline({ onComplete: () => titre.remove() })
    .from(titre, { opacity: 0, y: -6, duration: 0.5 })
    .to(titre, { opacity: 0, duration: 0.7, delay: perte ? 4 : 2 })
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

  // Vidéo de fond : le lecteur préparé pendant le chargement (déjà décodé, démarre aussitôt)
  const fond = video ? lecteurVideo(video) : document.createElement('img')
  fond.className = 'absolute inset-0 h-full w-full object-cover'
  if (video) {
    Object.assign(fond, { muted: true, loop: true, preload: 'auto', playsInline: true })
  } else {
    fond.alt = ''
    fond.src = image
  }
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
    if (video && fond.isConnected) {
      // Le lecteur préchargé a pu être mis en pause en quittant la vue.
      // Le relancer une fois remonté pour revoir le signal depuis le début.
      fond.currentTime = 0
      fond.play().catch(() => {
        if (!room.isConnected) return
        const reprendre = document.createElement('button')
        reprendre.className = 'absolute bottom-[18%] left-1/2 -translate-x-1/2 cursor-pointer rounded bg-black/80 px-4 py-2'
        reprendre.textContent = '▶ Relancer le signal'
        reprendre.addEventListener('click', () => fond.play().then(() => reprendre.remove()).catch(() => {}))
        room.append(reprendre)
      })
    }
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
    if (video.error) return reject(video.error)
    if (video.readyState >= 2) return resolve() // déjà prête (préchargée)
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

// Énigme résolue : bloque les clics, affiche le message de sortie, puis termine le cauchemar
// quand le message disparaît (ou dès que le joueur clique dessus).
//   fragment : nom du cauchemar ('metropolis'...) : son fragment est retrouvé et annoncé
export function reussir(texte, terminer, fragment) {
  jeu.inert = true
  const partieDeLaReussite = partie
  if (fragment) retrouverFragment(fragment)
  afficherMessage(texte, {
    fragment: fragment && TEXTES.fragmentRetrouve(TEXTES.fragments[fragment]),
    ensuite: () => {
      if (partieDeLaReussite === partie) terminer()
    },
  })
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
      afficherMessage(TEXTES.inventaire.ajout(ITEMS[id].nom))
    },
  })
}

// Secondes d'affichage par caractère : plus le texte est long, plus il reste
const SECONDES_PAR_CARACTERE = 0.1

// Message affiché en ce moment : { element, animation, ensuite }
let messageEnCours = null

// Petit message en bas de l'écran, qui disparaît tout seul. Un clic dessus le ferme.
//   fragment : ligne ajoutée en dessous, pour annoncer un fragment retrouvé
//   ensuite  : appelée quand le message disparaît (tout seul, au clic ou remplacé par un autre)
export function afficherMessage(texte, { fragment, ensuite } = {}) {
  fermerMessage(false) // un seul message à la fois

  const message = document.createElement('p')
  message.id = 'message'
  message.className =
    'fixed inset-x-0 bottom-8 z-30 mx-auto flex w-fit max-w-[90vw] cursor-pointer flex-col items-center gap-1 rounded bg-black/80 px-6 py-3 text-center text-lg'
  message.title = 'Cliquer pour fermer'
  message.textContent = texte
  if (fragment) {
    const ligne = document.createElement('span')
    ligne.className = 'text-sm tracking-[0.25em] text-cyan-200/80 uppercase'
    ligne.textContent = `✦ ${fragment} ✦`
    message.append(ligne)
  }
  message.addEventListener('click', () => fermerMessage(true))
  document.body.append(message)

  const longueur = texte.length + (fragment?.length ?? 0)
  const animation = gsap
    .timeline({ onComplete: () => fermerMessage(false) })
    .from(message, { opacity: 0, y: 20, duration: 0.3 })
    .to(message, { opacity: 0, duration: 0.3, delay: Math.max(2.5, longueur * SECONDES_PAR_CARACTERE) })
  messageEnCours = { element: message, animation, ensuite }
}

// Retire le message affiché (en fondu si "enFondu"), puis appelle sa fonction "ensuite"
export function fermerMessage(enFondu = false) {
  if (!messageEnCours) {
    document.querySelector('#message')?.remove()
    return
  }
  const { element, animation, ensuite } = messageEnCours
  messageEnCours = null
  animation.kill()
  if (enFondu) gsap.to(element, { opacity: 0, duration: 0.2, onComplete: () => element.remove() })
  else element.remove()
  ensuite?.()
}
