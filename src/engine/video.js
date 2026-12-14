import gsap from 'gsap'

// Joue une cinématique plein écran, puis appelle "suite".
//   src     : chemin de la vidéo, par exemple 'video/intro.mp4' (sans / au début)
//   texte, couleur, zoom : placeholder affiché tant que la vidéo n'existe pas
//                          (zoom > 1 : on zoome, zoom < 1 : on dézoome)
export function jouerVideo({ src, texte, couleur, zoom = 1 }, suite) {
  const ecran = document.createElement('div')
  ecran.className = 'fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black'

  const video = document.createElement('video')
  video.className = 'h-full w-full object-contain'
  video.src = src
  video.autoplay = true
  video.playsInline = true

  const passer = document.createElement('button')
  passer.className =
    'absolute right-6 bottom-6 cursor-pointer rounded border border-white/60 bg-black/50 px-4 py-2 hover:bg-white/20'
  passer.textContent = 'Passer ▸'

  let animation = null
  let finie = false

  function terminer() {
    if (finie) return // évite d'appeler "suite" deux fois
    finie = true
    animation?.kill()
    video.pause()
    ecran.remove()
    suite()
  }

  // Vidéo absente ou illisible : on affiche un texte animé à la place
  function afficherPlaceholder() {
    if (finie) return
    const titre = document.createElement('p')
    titre.className = 'px-8 text-center text-3xl'
    titre.textContent = `🎬 ${texte}`
    video.replaceWith(titre)
    ecran.style.backgroundColor = couleur
    animation = gsap.fromTo(
      titre,
      { scale: 1 },
      { scale: zoom, duration: 3, ease: 'power1.in', onComplete: terminer },
    )
  }

  video.addEventListener('ended', terminer)
  video.addEventListener('error', afficherPlaceholder)
  passer.addEventListener('click', terminer)

  ecran.append(video, passer)
  document.body.append(ecran)
}
