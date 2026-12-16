import gsap from 'gsap'
import { lecteurVideo } from './prechargement.js'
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

  // Lecteur préparé pendant le chargement : la vidéo est déjà en mémoire et sa première
  // image décodée, elle démarre sans temps mort. On le remet à zéro (il a pu déjà servir).
  const video = lecteurVideo(src)
  gsap.killTweensOf(video)
  video.className = 'h-full w-full object-contain opacity-0'
  Object.assign(video, { playsInline: true, loop: false, muted: false, volume: 1 })
  video.currentTime = 0

  // Les écouteurs de cette lecture : tous retirés d'un coup quand l'écran disparaît
  const lecture = new AbortController()
  const ecouter = (evenement, action) => video.addEventListener(evenement, action, { signal: lecture.signal })
  new MutationObserver((_, observateur) => {
    if (ecran.isConnected) return
    observateur.disconnect()
    lecture.abort()
    video.pause()
  }).observe(document.body, { childList: true })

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

  ecouter('timeupdate', () => {
    if (fondu === null || !video.duration) return
    const depart = Math.min(fondu, video.duration - DUREE_FONDU / 2)
    if (video.currentTime >= depart) fondreVersLaSuite()
  })
  ecouter('ended', () => (enFondu ? ecran.remove() : terminer()))

  // Vidéo absente ou illisible : on affiche un texte animé à la place
  function remplacerParTexte() {
    if (!ecran.isConnected) return // cinématique déjà passée
    const titre = document.createElement('p')
    titre.className = 'px-8 text-center text-3xl'
    titre.textContent = `🎬 ${texte}`
    video.replaceWith(titre)
    ecran.style.backgroundColor = couleur
    gsap.fromTo(titre, { scale: 1 }, { scale: 1.3, duration: 3, onComplete: terminer })
  }
  ecouter('error', remplacerParTexte)

  ecran.prepend(video)
  if (video.error) return remplacerParTexte() // déjà en erreur pendant le préchargement

  // La vidéo n'apparaît qu'à sa première image réellement jouée : jamais d'image figée
  // (lecture lancée, puis première image affichée après ce lancement)
  const montrer = () => gsap.to(video, { opacity: 1, duration: 0.15, overwrite: true })
  ecouter('playing', () => {
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(montrer)
    else montrer()
  })

  video.play().catch((erreur) => {
    if (erreur.name !== 'NotAllowedError') return
    // Son refusé par le navigateur (pas encore de clic) : on joue quand même, sans le son
    video.muted = true
    video.play().catch(() => {})
  })
}
