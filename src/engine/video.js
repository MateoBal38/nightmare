import gsap from 'gsap'

// Filtre bleu froid appliqué à la photo du dormeur
export const FILTRE_BLEU = 'grayscale(0.9) sepia(1) hue-rotate(175deg) saturate(2) brightness(0.75)'
// Filtre jaune chaud, pour le réveil
export const FILTRE_JAUNE = 'grayscale(0.6) sepia(1) hue-rotate(-8deg) saturate(2.2) brightness(1.5)'

// Écran noir plein écran avec un bouton "Passer", commun à toutes les cinématiques
function creerEcran(suite) {
  const ecran = document.createElement('div')
  ecran.className = 'fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black'
  ecran.dataset.cinematique = '' // permet au menu debug de la couper

  const passer = document.createElement('button')
  passer.className =
    'absolute right-6 bottom-6 z-10 cursor-pointer rounded border border-white/60 bg-black/50 px-4 py-2 hover:bg-white/20'
  passer.textContent = 'Passer ▸'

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
  return { ecran, terminer }
}

// Joue une vidéo plein écran, puis appelle "suite".
//   src     : chemin de la vidéo, par exemple 'video/dream.mp4' (sans / au début)
//   debut, fin : partie à jouer, de 0 à 1 (debut: 0.5 = commence à la moitié)
//   texte, couleur : placeholder affiché tant que la vidéo n'existe pas
export function jouerVideo({ src, debut = 0, fin = 1, texte, couleur }, suite) {
  const { ecran, terminer } = creerEcran(suite)

  const video = document.createElement('video')
  video.className = 'h-full w-full object-contain'
  video.src = src
  video.autoplay = true
  video.playsInline = true

  video.addEventListener('loadedmetadata', () => {
    if (debut > 0) video.currentTime = debut * video.duration
  })
  video.addEventListener('timeupdate', () => {
    if (fin < 1 && video.currentTime >= fin * video.duration) terminer()
  })
  video.addEventListener('ended', terminer)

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

// Zoom sur le crâne du dormeur (ou dézoom), au centre de la photo, puis appelle "suite"
export async function jouerZoomCrane({ dezoom = false, filtre = FILTRE_BLEU }, suite) {
  const { ecran, terminer } = creerEcran(suite)

  const photo = document.createElement('img')
  photo.className = 'h-full w-full object-cover opacity-0'
  photo.alt = ''
  photo.src = 'img/chambre.jpg'
  photo.style.filter = filtre
  ecran.prepend(photo)

  // On attend que la photo soit chargée avant de lancer l'animation
  await photo.decode().catch(() => {})
  if (!ecran.isConnected) return // cinématique déjà passée

  gsap.fromTo(
    photo,
    { scale: dezoom ? 8 : 1 },
    { scale: dezoom ? 1 : 8, duration: 4, ease: dezoom ? 'power2.out' : 'power2.in' },
  )
  gsap.to(photo, { opacity: 1, duration: 0.6 })
  gsap.to(photo, { opacity: 0, duration: 0.6, delay: 3.6, onComplete: terminer })
}
