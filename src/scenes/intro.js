import gsap from 'gsap'
import { afficherPlein, allerALaScene, cacherScene, placer } from '../engine/scenes.js'
import { jouerVideo } from '../engine/video.js'
import { ambiance } from '../engine/son.js'
import { demarrerChrono } from '../engine/chrono.js'
import { effacerSauvegarde, partieSauvegardee } from '../engine/sauvegarde.js'
import { TEXTES } from '../textes.js'

const T = TEXTES.accueil

// Écran d'accueil : l'image interface.webp (le titre NIGHTMARE est dessiné dedans),
// avec le texte et le bouton placés sous le titre. La porte lumineuse à droite
// est cliquable aussi : on entre dans le rêve par elle.
// S'il y a une partie sauvegardée, le bouton principal la reprend là où elle s'était arrêtée.
//
// Positions en % de l'image (3840 × 2160), qui couvre l'écran en gardant le 16:9
const TEXTE = { x: 11.8, y: 40 }
const PORTE = { x: 73, y: 9, largeur: 19.5, hauteur: 72 }

export function intro(terminer) {
  // Ambiance rêveuse et un peu étrange (elle démarre au premier clic du joueur)
  ambiance('accueil')
  let commence = false
  const sauvegarde = partieSauvegardee()

  const ecran = document.createElement('div')
  ecran.className = 'fixed inset-0 overflow-hidden bg-[#021a2b]'

  // Décor en 16:9 qui couvre tout l'écran : textes et porte restent calés sur l'image
  const decor = document.createElement('div')
  decor.className =
    '@container absolute top-1/2 left-1/2 aspect-video w-[max(100vw,177.78dvh)] -translate-x-1/2 -translate-y-1/2'

  const fond = document.createElement('img')
  fond.src = 'img/interface.webp'
  fond.alt = ''
  fond.draggable = false
  fond.className = 'absolute inset-0 h-full w-full select-none'

  // Lueurs chaudes par-dessus la porte : l'une respire en continu, l'autre s'allume au survol
  const autourDeLaPorte = { x: PORTE.x - 6, y: PORTE.y - 6, largeur: PORTE.largeur + 12, hauteur: PORTE.hauteur + 12 }
  const [lueur, lueurSurvol] = [0.15, 0].map((opacite) => {
    const calque = document.createElement('div')
    placer(calque, autourDeLaPorte)
    calque.className = 'pointer-events-none mix-blend-screen'
    calque.style.background = 'radial-gradient(ellipse at 45% 55%, rgb(255 222 170 / 0.55), transparent 62%)'
    calque.style.opacity = String(opacite)
    return calque
  })

  const porte = document.createElement('button')
  porte.className = 'absolute cursor-pointer'
  porte.setAttribute('aria-label', 'Entrer par la porte')
  porte.title = 'Entrer'
  placer(porte, PORTE)

  // Texte, bouton et note sous le titre
  const bloc = document.createElement('div')
  bloc.className = 'absolute flex w-[23cqw] flex-col items-start gap-[2.2cqw]'
  bloc.style.left = `${TEXTE.x}%`
  bloc.style.top = `${TEXTE.y}%`
  bloc.innerHTML = `
    <h1 class="sr-only">Nightmare</h1>
    <p class="texte-nightmare text-[1.35cqw] leading-relaxed">${T.texte}</p>
    <div class="flex flex-col items-start gap-[0.9cqw]">
      <button data-commencer class="bouton-nightmare px-[2.4cqw] py-[0.95cqw] text-[1.05cqw]">
        ${sauvegarde ? T.reprendre : T.commencer}
      </button>
      ${sauvegarde ? `<button data-recommencer class="texte-nightmare cursor-pointer text-[0.85cqw] tracking-wide underline-offset-4 opacity-70 hover:underline hover:opacity-100">${T.recommencer}</button>` : ''}
    </div>
    <p class="texte-nightmare text-[0.8cqw] tracking-wide opacity-60">${T.pleinEcran}</p>`

  decor.append(fond, lueur, lueurSurvol, porte, bloc)
  ecran.append(decor)

  const entrer = sauvegarde ? reprendre : commencer
  bloc.querySelector('[data-commencer]').addEventListener('click', entrer)
  bloc.querySelector('[data-recommencer]')?.addEventListener('click', commencer)
  porte.addEventListener('click', entrer)

  afficherPlein(ecran, () => {
    const animations = [
      // Le décor respire lentement
      gsap.to(fond, { scale: 1.035, duration: 7, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
      // La porte palpite doucement
      gsap.to(lueur, { opacity: 0.32, duration: 3.2, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
      // Le texte apparaît après le décor
      gsap.from([...bloc.children], { opacity: 0, y: 12, duration: 1.1, delay: 0.8, stagger: 0.25, ease: 'power2.out' }),
    ]
    const survol = (actif) => gsap.to(lueurSurvol, { opacity: actif ? 0.6 : 0, duration: 0.6, overwrite: true })
    porte.addEventListener('pointerenter', () => survol(true))
    porte.addEventListener('pointerleave', () => survol(false))
    return () => animations.forEach((animation) => animation.kill())
  })

  // Nouvelle partie : l'ancienne sauvegarde (scène, temps, fragments) est effacée
  function commencer() {
    if (commence) return
    commence = true
    effacerSauvegarde()
    passerEnPleinEcran()
    demarrerChrono()
    ambiance('passage') // la vidéo n'a pas de son : l'ambiance continue, plus bas
    // Vidéo d'introduction, jouée une seule fois au début de la partie
    cacherScene(() =>
      jouerVideo({ src: 'video/intro.mp4', texte: 'Introduction', couleur: '#020617' }, terminer),
    )
  }
}

// Partie sauvegardée : le chrono repart de son temps, et le jeu de la scène où il s'était arrêté
function reprendre() {
  const sauvegarde = partieSauvegardee()
  passerEnPleinEcran()
  demarrerChrono(sauvegarde.temps ?? 0)
  allerALaScene(sauvegarde.scene)
}

// Équivalent de F11. Les navigateurs ne l'autorisent qu'après un clic du joueur.
function passerEnPleinEcran() {
  // ?. et catch : si le navigateur refuse (iPhone par exemple), le jeu continue normalement
  document.documentElement.requestFullscreen?.().catch(() => {})
}
