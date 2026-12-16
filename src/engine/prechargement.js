import fichiers from 'virtual:assets'

// Précharge toutes les images, tous les sons et toutes les vidéos au lancement du jeu,
// pendant l'écran d'avertissement, pour éviter les écrans noirs, les décors qui apparaissent
// en retard et les vidéos qui restent figées avant de démarrer.
//   precharger(progres)       progres(0 à 1) est appelée à chaque fichier chargé
//   url('son/foret.mp3')      adresse à utiliser (copie en mémoire si le fichier a été préchargé)
//   lecteurVideo('video/x')   élément <video> déjà prêt à jouer (décodeur chauffé)
//   donneesSon('son/x.mp3')   contenu du fichier son, à décoder une seule fois

// Les images décodées restent en mémoire : le navigateur les réaffiche sans délai
const images = []
// Fichiers chargés entièrement en mémoire (vidéos, sons longs) : chemin -> adresse blob:
const blobs = {}
// Un lecteur <video> par vidéo, chargé jusqu'à pouvoir jouer sans attendre
const lecteurs = {}
// Sons courts : chemin -> ArrayBuffer (son.js les décode, une fois chacun)
const sons = {}

// Sons lus en streaming par son.js (trop longs pour être décodés en entier)
const SONS_LONGS = /\/(generale|foret)\.mp3$/

let enCours = null

export function precharger(progres = () => {}) {
  enCours ??= (async () => {
    let finis = 0
    const total = fichiers.length
    progres(0)
    await Promise.all(
      fichiers.map(async (chemin) => {
        try {
          if (/\.(webp|png|jpe?g|gif|svg)$/i.test(chemin)) {
            const image = new Image()
            image.src = chemin
            await image.decode()
            images.push(image)
          } else if (/\.mp4$/i.test(chemin)) {
            blobs[chemin] = await enBlob(chemin)
            lecteurs[chemin] = await prepererLecteur(blobs[chemin])
          } else if (SONS_LONGS.test(chemin)) {
            blobs[chemin] = await enBlob(chemin)
          } else {
            sons[chemin] = await fetch(chemin).then((reponse) => reponse.arrayBuffer())
          }
        } catch {
          // Un fichier manquant ne bloque pas le jeu : il se chargera (ou non) plus tard
        }
        finis++
        progres(finis / total)
      }),
    )
  })()
  return enCours
}

async function enBlob(chemin) {
  const reponse = await fetch(chemin)
  if (!reponse.ok) throw new Error(chemin)
  return URL.createObjectURL(await reponse.blob())
}

// Crée un lecteur vidéo et attend qu'il puisse jouer d'une traite : la première image
// est décodée, le démarrage sera immédiat. (Muet pendant la préparation : les
// navigateurs n'autorisent pas autrement le chargement sans clic.)
function prepererLecteur(src) {
  const video = document.createElement('video')
  Object.assign(video, { preload: 'auto', muted: true, playsInline: true, src })
  return new Promise((resolve) => {
    const pret = () => resolve(video)
    video.addEventListener('canplaythrough', pret, { once: true })
    video.addEventListener('error', pret, { once: true })
    setTimeout(pret, 8000) // au pire, on n'attend pas indéfiniment
    video.load()
  })
}

export function url(chemin) {
  return blobs[chemin] ?? chemin
}

// Lecteur préparé pour cette vidéo, ou un nouveau si elle n'a pas été préchargée
export function lecteurVideo(chemin) {
  if (lecteurs[chemin]) return lecteurs[chemin]
  const video = document.createElement('video')
  video.src = url(chemin)
  return video
}

// Contenu d'un son préchargé (rendu une seule fois : le décodage le consomme)
export function donneesSon(chemin) {
  const donnees = sons[chemin]
  delete sons[chemin]
  return donnees
}
