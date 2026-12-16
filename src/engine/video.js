import gsap from 'gsap'
import { url } from './prechargement.js'
import { TEXTES } from '../textes.js'

// Filtre bleu froid appliqué à la photo du dormeur
export const FILTRE_BLEU = 'grayscale(0.9) sepia(1) hue-rotate(175deg) saturate(2) brightness(0.75)'

// Écran noir plein écran avec un bouton "Passer", commun à toutes les cinématiques
function creerEcran(suite) {
  const ecran = document.createElement('div')
  ecran.className = 'fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black'
  ecran.dataset.cinematique = '' // permet au menu debug de la couper

  const passer = document.createElement('button')
  passer.className =
    'absolute right-6 bottom-6 z-10 cursor-pointer rounded border border-white/60 bg-black/50 px-4 py-2 hover:bg-white/20'
  passer.textContent = TEXTES.cinematique.passer

  let finie = false
  function terminer() {
    if (finie) return // évite d'appeler "suite" deux fois
    finie = true
    gsap.killTweensOf([...ecran.children])
    ecran.querySelector('video')?.pause()
    ecran.remove()
    suite()
  }

  passer.addEventListener('click', terminer)
  ecran.append(passer)
  document.body.append(ecran)
  return { ecran, terminer, passer }
}

// Joue une vidéo plein écran, puis appelle "suite".
//   src    : chemin de la vidéo, par exemple 'video/intro.mp4' (sans / au début)
//   fondu  : seconde à laquelle la scène suivante commence derrière la vidéo, pendant que
//            la vidéo (image et son) s'efface. Sans fondu, la suite arrive à la fin de la vidéo.
//            Si la vidéo est plus courte, le fondu commence juste avant sa fin.
//   texte, couleur : placeholder affiché tant que la vidéo n'existe pas
const DUREE_FONDU = 1.5

export function jouerVideo({ src, fondu = null, texte, couleur }, suite) {
  const { ecran, terminer, passer } = creerEcran(suite)

  const video = document.createElement('video')
  video.className = 'h-full w-full object-contain'
  video.src = url(src) // copie en mémoire si la vidéo a été préchargée
  video.autoplay = true
  video.playsInline = true

  let enFondu = false
  function fondreVersLaSuite() {
    if (enFondu || !ecran.isConnected) return
    enFondu = true
    passer.remove()
    ecran.inert = true // les clics passent déjà à la scène suivante
    ecran.style.pointerEvents = 'none'
    suite() // la scène suivante s'installe derrière la vidéo
    gsap.to(ecran, { opacity: 0, duration: DUREE_FONDU, ease: 'power1.inOut', onComplete: () => ecran.remove() })
    gsap.to(video, { volume: 0, duration: DUREE_FONDU })
  }

  video.addEventListener('timeupdate', () => {
    if (fondu === null || !video.duration) return
    const depart = Math.min(fondu, video.duration - DUREE_FONDU / 2)
    if (video.currentTime >= depart) fondreVersLaSuite()
  })
  video.addEventListener('ended', () => (enFondu ? ecran.remove() : terminer()))

  // Vidéo absente ou illisible : on affiche un texte animé à la place
  video.addEventListener('error', () => {
    if (!ecran.isConnected) return // cinématique déjà passée
    const titre = document.createElement('p')
    titre.className = 'px-8 text-center text-3xl'
    titre.textContent = `🎬 ${texte}`
    video.replaceWith(titre)
    ecran.style.backgroundColor = couleur
    gsap.fromTo(titre, { scale: 1 }, { scale: 1.3, duration: 3, onComplete: terminer })
  })

  ecran.prepend(video)
}
