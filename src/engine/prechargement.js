import fichiers from 'virtual:assets'

// Précharge toutes les images, tous les sons et toutes les vidéos au lancement du jeu,
// pour éviter les écrans noirs et les décors qui apparaissent en retard.
//   precharger(progres)  progres(0 à 1) est appelée à chaque fichier chargé
//   url('video/intro.mp4')  adresse à utiliser pour une vidéo (copie en mémoire si préchargée)

// Les images décodées restent en mémoire : le navigateur les réaffiche sans délai
const images = []
// Vidéos chargées entièrement en mémoire : chemin -> adresse blob:
const videos = {}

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
            const reponse = await fetch(chemin)
            videos[chemin] = URL.createObjectURL(await reponse.blob())
          } else {
            // Sons : on les met dans le cache du navigateur, ils seront décodés à la demande
            await fetch(chemin).then((reponse) => reponse.arrayBuffer())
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

export function url(chemin) {
  return videos[chemin] ?? chemin
}
