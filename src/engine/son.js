// Sons du jeu : ambiances en boucle (une ou plusieurs à la fois) et bruitages ponctuels.
// Les fichiers sont dans public/son (les originaux sont dans sources/son).
//
//   ambiance('bureau')            joue l'ambiance "bureau" de la table AMBIANCES,
//                                 et coupe en fondu toutes les boucles qui n'en font pas partie
//   ambiance({ vent: 0.5 })       même chose avec des volumes donnés directement
//   ambiance({})                  coupe toutes les ambiances en fondu
//   bruitage('erreur')            joue le bruitage "erreur" de la table BRUITAGES
//   volumeAmbiance('neige', 0.4)  change le volume d'une boucle déjà lancée
//   basculerSon()                 coupe ou remet le son (bouton 🔊), mémorisé entre deux parties

import { donneesSon, url } from './prechargement.js'

// ---------------------------------------------------------------------------
// Réglages : quel son pour quel moment. Pour rééquilibrer, il suffit de modifier ces tables.
// Volumes de 0 à 1. Les fichiers ont tous été mis au même niveau sonore à la conversion.
// ---------------------------------------------------------------------------

export const AMBIANCES = {
  // Écran titre, puis pendant la vidéo d'intro (qui n'a pas de son).
  // Les vidéos de transition ont leurs propres bruitages : aucune ambiance par-dessus.
  accueil: { generale: 0.45 },
  passage: { generale: 0.3 },
  nightmare: { monster_growl: 0.5 },

  metropolis: { vent: 0.45, murmures: 0.3 },
  'metropolis-libre': { vent: 0.45 }, // la créature s'est évaporée, les murmures avec elle
  bureau: { bourdonnement: 0.3, nuit: 0.12 },
  horloge: { tictac: 0.55 },
  pylone: { foret: 0.45, bourdonnement: 0.12, neon: 0.2 },
  dreamcore: { neige: 0.4 },

  // Fin au scroll : la nuit, puis l'ambiance rêveuse monte avec le défilement (voir fin.js)
  fin: { nuit: 0.5, generale: 0 },
}

// duree  : coupe le son (en fondu) après ce nombre de secondes
// unique : une nouvelle lecture coupe la précédente au lieu de s'y superposer
export const BRUITAGES = {
  grognement: { son: 'monster_growl', volume: 0.5 },
  clic: { son: 'bouton-court', volume: 0.6 },
  'clic-long': { son: 'bouton-long', volume: 0.6 },
  'ecran-allume': { son: 'bouton-court', volume: 0.35 },
  erreur: { son: 'gresillement', volume: 0.35, duree: 0.8, unique: true },
  // Le grésillement dure 8 s : on ne garde que le temps du visage à l'écran
  jumpscare: { son: 'gresillement', volume: 0.5, duree: 1.2, unique: true },
  victoire: { son: 'yay', volume: 0.7, unique: true },
  ballon: { son: 'balloon_pop', volume: 0.6 },
  // Dreamcore : couper la corde du mannequin, puis l'ouvrir
  corde: { son: 'couteau', volume: 0.8 },
  decoupe: { son: 'tranche', volume: 0.8 },
}

// Fichiers longs : lus en continu (streaming) au lieu d'être décodés d'un coup en mémoire
const LONGS = ['generale', 'foret']

// Durée des fondus, en secondes
const FONDU = 1.5

// ---------------------------------------------------------------------------

const contexte = new AudioContext()
const general = contexte.createGain()
general.connect(contexte.destination)

// Les navigateurs bloquent le son tant que le joueur n'a pas cliqué ou tapé une touche
for (const evenement of ['pointerdown', 'keydown']) {
  document.addEventListener(evenement, () => contexte.resume(), { capture: true })
}

// --- Couper / remettre le son -------------------------------------------------

const CLE_MUET = 'nightmare-son-coupe'
let muet = localStorage.getItem(CLE_MUET) === '1'
general.gain.value = muet ? 0 : 1

export function sonCoupe() {
  return muet
}

export function basculerSon() {
  muet = !muet
  localStorage.setItem(CLE_MUET, muet ? '1' : '0')
  const maintenant = contexte.currentTime
  general.gain.cancelScheduledValues(maintenant)
  general.gain.setValueAtTime(general.gain.value, maintenant)
  general.gain.linearRampToValueAtTime(muet ? 0 : 1, maintenant + 0.3)
  return muet
}

// --- Chargement ---------------------------------------------------------------

// Fichiers déjà décodés, pour ne les charger qu'une fois.
// S'ils ont été préchargés (écran d'avertissement), on reprend leur contenu sans rien retélécharger.
const tampons = {}
function charger(nom) {
  const chemin = `son/${nom}.mp3`
  const precharge = donneesSon(chemin)
  tampons[nom] ??= (precharge ? Promise.resolve(precharge) : fetch(chemin).then((reponse) => reponse.arrayBuffer()))
    .then((donnees) => contexte.decodeAudioData(donnees))
  return tampons[nom]
}

// Décode à l'avance des sons courts, pour qu'ils partent sans délai
export function prechargerSons(...noms) {
  noms.forEach(charger)
}

// Décode à l'avance tous les bruitages et toutes les boucles d'ambiance, une fois le
// préchargement fini : à l'arrivée dans un cauchemar, son ambiance démarre aussitôt,
// sans décodage au milieu de la transition
export function decoderSons() {
  const ambiances = Object.values(AMBIANCES).flatMap(Object.keys)
  const bruitages = Object.values(BRUITAGES).map(({ son }) => son)
  prechargerSons(...new Set([...ambiances, ...bruitages].filter((nom) => !LONGS.includes(nom))))
}

// --- Ambiances ----------------------------------------------------------------

// Boucles en cours : nom -> { volume (GainNode), arreter() }
const boucles = new Map()

function fondu(gain, cible, duree = FONDU) {
  const maintenant = contexte.currentTime
  gain.gain.cancelScheduledValues(maintenant)
  gain.gain.setValueAtTime(gain.gain.value, maintenant)
  gain.gain.linearRampToValueAtTime(cible, maintenant + duree)
}

function lancerBoucle(nom) {
  const volume = contexte.createGain()
  volume.gain.value = 0
  volume.connect(general)
  const boucle = { volume, arreter: () => {} }

  if (LONGS.includes(nom)) {
    const lecteur = new Audio(url(`son/${nom}.mp3`))
    lecteur.loop = true
    contexte.createMediaElementSource(lecteur).connect(volume)
    lecteur.play().catch(() => {
      // Lecture refusée (pas encore de clic) : on réessaie au premier clic
      document.addEventListener('pointerdown', () => boucles.get(nom) === boucle && lecteur.play(), { once: true })
    })
    boucle.arreter = () => lecteur.pause()
  } else {
    let source = null
    let arrete = false
    charger(nom).then((tampon) => {
      if (arrete) return
      source = contexte.createBufferSource()
      source.buffer = tampon
      source.loop = true // boucle sans coupure, contrairement à <audio loop>
      source.connect(volume)
      // Chaque boucle démarre à un endroit au hasard, pour ne pas toujours entendre le même début
      source.start(0, Math.random() * tampon.duration)
    })
    boucle.arreter = () => {
      arrete = true
      source?.stop()
    }
  }

  boucles.set(nom, boucle)
  return boucle
}

export function ambiance(nomOuVolumes) {
  const volumes = typeof nomOuVolumes === 'string' ? AMBIANCES[nomOuVolumes] : nomOuVolumes

  // Coupe en fondu les boucles qui ne sont plus demandées
  for (const [nom, boucle] of boucles) {
    if (nom in volumes) continue
    boucles.delete(nom)
    fondu(boucle.volume, 0)
    setTimeout(() => boucle.arreter(), FONDU * 1000 + 100)
  }
  // Lance les nouvelles ; celles déjà en cours continuent sans coupure, à leur nouveau volume
  for (const [nom, cible] of Object.entries(volumes)) {
    const boucle = boucles.get(nom) ?? lancerBoucle(nom)
    fondu(boucle.volume, cible)
  }
}

export function volumeAmbiance(nom, cible, duree = 0.3) {
  const boucle = boucles.get(nom)
  if (boucle) fondu(boucle.volume, cible, duree)
}

// --- Bruitages ----------------------------------------------------------------

// Joue un son une fois. Renvoie une fonction qui l'arrête en fondu.
export async function jouerSon(nom, volume = 1, duree = null) {
  const tampon = await charger(nom)
  const gain = contexte.createGain()
  gain.gain.value = volume
  gain.connect(general)
  const source = contexte.createBufferSource()
  source.buffer = tampon
  source.connect(gain)
  source.start()

  function arreter(fondu = 0.15) {
    const maintenant = contexte.currentTime
    gain.gain.cancelScheduledValues(maintenant)
    gain.gain.setValueAtTime(gain.gain.value, maintenant)
    gain.gain.linearRampToValueAtTime(0, maintenant + fondu)
    try {
      source.stop(maintenant + fondu)
    } catch {
      // déjà arrêté
    }
  }
  if (duree) {
    // Fondu de sortie sur les 0,25 dernières secondes
    gain.gain.setValueAtTime(volume, contexte.currentTime + Math.max(0, duree - 0.25))
    gain.gain.linearRampToValueAtTime(0, contexte.currentTime + duree)
    source.stop(contexte.currentTime + duree + 0.05)
  }
  return arreter
}

// Bruitages "unique" en cours : événement -> fonction pour l'arrêter
const enCours = {}

export async function bruitage(evenement) {
  const { son, volume, duree, unique } = BRUITAGES[evenement]
  if (unique) enCours[evenement]?.()
  const arreter = await jouerSon(son, volume, duree)
  if (unique) enCours[evenement] = arreter
}

