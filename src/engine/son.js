// Sons du jeu : ambiances en boucle (une ou plusieurs à la fois) et bruitages ponctuels.
// Les fichiers sont dans public/son (les originaux sont dans sources/son).
//
//   ambiance({ vent: 0.5, murmures: 0.25 })  joue ces boucles à ces volumes (de 0 à 1),
//                                            et coupe en fondu toutes les autres
//   ambiance({})                             coupe toutes les ambiances en fondu
//   jouerSon('bouton-court')                 joue un bruitage une fois
//   volumeAmbiance('neige', 0.4)             change le volume d'une boucle déjà lancée

// long : fichier lu en continu (streaming) au lieu d'être chargé d'un coup en mémoire
const SONS = {
  generale: { long: true },
  foret: { long: true },
  vent: {},
  murmures: {},
  bourdonnement: {},
  nuit: {},
  neon: {},
  tictac: {},
  neige: {},
  'bouton-court': {},
  'bouton-long': {},
  gresillement: {},
  yay: {},
}

// Durée des fondus, en secondes
const FONDU = 1.5

const contexte = new AudioContext()
const general = contexte.createGain()
general.connect(contexte.destination)

// Les navigateurs bloquent le son tant que le joueur n'a pas cliqué ou tapé une touche
for (const evenement of ['pointerdown', 'keydown']) {
  document.addEventListener(evenement, () => contexte.resume(), { capture: true })
}

// Fichiers déjà décodés, pour ne les charger qu'une fois
const tampons = {}
function charger(nom) {
  tampons[nom] ??= fetch(`son/${nom}.mp3`)
    .then((reponse) => reponse.arrayBuffer())
    .then((donnees) => contexte.decodeAudioData(donnees))
  return tampons[nom]
}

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

  if (SONS[nom].long) {
    const lecteur = new Audio(`son/${nom}.mp3`)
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

export function ambiance(volumes) {
  // Coupe en fondu les boucles qui ne sont plus demandées
  for (const [nom, boucle] of boucles) {
    if (nom in volumes) continue
    boucles.delete(nom)
    fondu(boucle.volume, 0)
    setTimeout(() => boucle.arreter(), FONDU * 1000 + 100)
  }
  // Lance les nouvelles, ajuste le volume des autres
  for (const [nom, cible] of Object.entries(volumes)) {
    const boucle = boucles.get(nom) ?? lancerBoucle(nom)
    fondu(boucle.volume, cible)
  }
}

export function volumeAmbiance(nom, cible, duree = 0.3) {
  const boucle = boucles.get(nom)
  if (boucle) fondu(boucle.volume, cible, duree)
}

export async function jouerSon(nom, volume = 1) {
  const tampon = await charger(nom)
  const gain = contexte.createGain()
  gain.gain.value = volume
  gain.connect(general)
  const source = contexte.createBufferSource()
  source.buffer = tampon
  source.connect(gain)
  source.start()
}

// Précharge les bruitages courts pour qu'ils partent sans délai au premier clic
export function prechargerSons(...noms) {
  noms.forEach(charger)
}
