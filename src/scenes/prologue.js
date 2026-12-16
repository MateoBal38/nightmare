import gsap from 'gsap'
import { afficherPlein } from '../engine/scenes.js'
import { ambiance } from '../engine/son.js'
import { FILTRE_BLEU } from '../engine/video.js'
import { CAUCHEMARS, creerLueur, creerNomFragment, enX, enY } from '../engine/lueurs.js'
import { TEXTES } from '../textes.js'

// Prologue, juste après la vidéo d'introduction. Mis en scène dans la chambre de la fin
// (mêmes images que fin.js), de nuit :
//   1. On s'approche lentement de la fenêtre : l'Ombre respire derrière le volet.
//   2. Cinq lueurs quittent le lit, une par fragment, et l'Ombre les avale ; leur nom s'éteint.
//   3. Elle les recrache au loin, dans cinq directions : les cinq cauchemars.
//   4. L'appel à les reprendre, puis le noir.
// Un clic passe à l'étape suivante, "Passer" saute tout.

const T = TEXTES.prologue

// Positions en pixels des images de la chambre (3840 × 2160), comme dans fin.js
const FENETRE = { x: 1947, y: 860 }
// D'où partent les lueurs : le lit, en bas à gauche
const LIT = { x: 260, y: 1650 }

// Secondes de lecture d'une phrase
const lecture = (texte) => Math.max(2.5, texte.length * 0.065)

export function prologue(terminer) {
  // La nuit, et l'Ombre qui murmure
  ambiance({ nuit: 0.45, murmures: 0.12 })

  const ecran = document.createElement('div')
  ecran.className = 'fixed inset-0 cursor-pointer overflow-hidden bg-black select-none'

  // Décor en 16:9 qui couvre tout l'écran ; c'est lui qui zoome lentement vers la fenêtre
  const decor = document.createElement('div')
  decor.className =
    '@container absolute top-1/2 left-1/2 aspect-video w-[max(100vw,177.78dvh)] -translate-x-1/2 -translate-y-1/2'
  decor.style.transformOrigin = `${enX(FENETRE.x)} ${enY(FENETRE.y)}`
  // Couche à part pour la carte graphique : le zoom lent ne recalcule pas les filtres à chaque image
  decor.style.willChange = 'transform'

  const volet = calque('volet', FENETRE, 1754, 1047)
  const silhouette = calque('silhouette', FENETRE, 1935, 1102)
  const chambre = calque('chambre-reve', { x: 1920, y: 1080 }, 3840, 2160)
  // Plus sombre et plus froid qu'à la fin
  chambre.style.filter = `${FILTRE_BLEU} brightness(0.8)`
  volet.style.filter = 'brightness(0.5)'

  // Lueurs des fragments, par-dessus la chambre
  const lueurs = T.fragments.map(() => creerLueur(LIT))

  decor.append(volet, silhouette, chambre, ...lueurs)

  // Vignette, et ombre en bas pour que le texte reste lisible
  const vignette = document.createElement('div')
  vignette.className = 'pointer-events-none absolute inset-0'
  vignette.style.background =
    'radial-gradient(ellipse at 50% 42%, transparent 35%, rgb(0 0 0 / 0.75) 100%), linear-gradient(to top, rgb(0 0 0 / 0.85), transparent 40%)'

  // Texte en bas, comme des sous-titres de film
  const bas = document.createElement('div')
  bas.className =
    'pointer-events-none absolute inset-x-0 bottom-[9vh] grid place-items-center px-[8vw] text-center font-serif text-[#f4ead9] [text-shadow:0_1px_12px_rgb(0_0_0/0.8)]'
  const phrase = (texte) => {
    const p = document.createElement('p')
    p.className = 'col-start-1 row-start-1 max-w-[46ch] text-[clamp(1.15rem,2.1vw,2.3rem)] leading-snug opacity-0'
    p.textContent = texte
    return p
  }
  const [ouverture, vol, cachette, appel] = [T.ouverture, T.vol, T.cachette, T.appel].map(phrase)

  // Noms des fragments, sous la phrase "vol" : ils s'allument, puis l'Ombre les éteint
  const noms = document.createElement('div')
  noms.className =
    'col-start-1 row-start-1 mt-[clamp(4.5rem,8vw,8rem)] flex flex-wrap justify-center gap-x-[2.5vw] gap-y-2 text-[clamp(0.85rem,1.35vw,1.5rem)] tracking-[0.25em] uppercase'
  const motsFragments = T.fragments.map(creerNomFragment)
  noms.append(...motsFragments)
  bas.append(ouverture, vol, noms, cachette, appel)

  const noir = document.createElement('div')
  noir.className = 'pointer-events-none absolute inset-0 bg-black'

  const passer = document.createElement('button')
  passer.className =
    'absolute right-6 bottom-6 z-10 cursor-pointer rounded border border-white/60 bg-black/50 px-4 py-2 text-white hover:bg-white/20'
  passer.textContent = TEXTES.cinematique.passer

  ecran.append(decor, vignette, bas, noir, passer)

  let fini = false
  function finir() {
    if (fini) return
    fini = true
    terminer()
  }

  afficherPlein(ecran, () => {
    // En boucle, hors timeline : l'Ombre respire, la caméra avance doucement
    const enBoucle = [
      gsap.fromTo(silhouette, { opacity: 0.55 }, { opacity: 0.9, scale: 1.02, duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
      gsap.fromTo(decor, { scale: 1 }, { scale: 1.18, duration: 60, ease: 'none' }),
    ]

    const tl = gsap.timeline({ onComplete: finir })
    const entrer = (el, position) => tl.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out' }, position)
    const sortir = (els, position) => tl.to(els, { opacity: 0, y: -10, duration: 0.8, ease: 'power2.in' }, position)

    // 1. Ouverture
    tl.to(noir, { opacity: 0, duration: 2.5, ease: 'power1.inOut' })
    tl.addLabel('ouverture', 0.8)
    entrer(ouverture, 'ouverture')
    sortir(ouverture, `ouverture+=${1.1 + lecture(T.ouverture)}`)

    // 2. Le vol : chaque lueur quitte le lit, monte vers la fenêtre et disparaît dans l'Ombre
    tl.addLabel('vol')
    entrer(vol, 'vol')
    lueurs.forEach((lueur, i) => {
      const depart = `vol+=${1.6 + i * 1.5}`
      const arrivee = `vol+=${1.6 + i * 1.5 + 1.8}`
      tl.fromTo(motsFragments[i], { opacity: 0 }, { opacity: 1, duration: 0.5 }, depart)
      tl.fromTo(lueur, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.5 }, depart)
      // Trajet en courbe : l'horizontale et la verticale n'ont pas le même rythme
      tl.fromTo(lueur, { left: enX(LIT.x + i * 60) }, { left: enX(FENETRE.x), duration: 1.8, ease: 'power1.in' }, depart)
      tl.fromTo(lueur, { top: enY(LIT.y - i * 40) }, { top: enY(FENETRE.y), duration: 1.8, ease: 'power2.out' }, depart)
      // Avalée : la lueur s'éteint, l'Ombre grossit un instant, le nom pâlit
      tl.to(lueur, { scale: 0, opacity: 0, duration: 0.3 }, arrivee)
      tl.fromTo(silhouette, { filter: 'brightness(1)' }, { filter: 'brightness(0.4)', duration: 0.15, yoyo: true, repeat: 1 }, arrivee)
      tl.to(motsFragments[i], { opacity: 0.25, filter: 'blur(1.5px)', duration: 0.6 }, arrivee)
    })
    const finVol = `vol+=${1.6 + lueurs.length * 1.5 + 2.4}`
    sortir([vol, ...motsFragments], finVol)

    // 3. La cachette : l'Ombre recrache les cinq lueurs au loin, chacune vers un cauchemar
    tl.addLabel('cachette', `${finVol}+=0.9`)
    entrer(cachette, 'cachette')
    lueurs.forEach((lueur, i) => {
      tl.fromTo(
        lueur,
        { left: enX(FENETRE.x), top: enY(FENETRE.y), opacity: 1, scale: 0.6 },
        {
          left: enX(CAUCHEMARS[i].x),
          top: enY(CAUCHEMARS[i].y),
          scale: 1.4,
          duration: 2.2,
          ease: 'power2.out',
          immediateRender: false,
        },
        `cachette+=${0.6 + i * 0.15}`,
      )
    })
    sortir(cachette, `cachette+=${1.1 + lecture(T.cachette)}`)

    // 4. L'appel, puis le noir
    tl.addLabel('appel', `cachette+=${2 + lecture(T.cachette)}`)
    entrer(appel, 'appel')
    tl.to(noir, { opacity: 1, duration: 1.8, ease: 'power1.in' }, `appel+=${1.1 + lecture(T.appel)}`)

    // Clic : étape suivante (ou fin après la dernière)
    const etapes = ['ouverture', 'vol', 'cachette', 'appel']
    ecran.addEventListener('click', (e) => {
      if (e.target === passer) return
      const suivante = etapes.find((etape) => tl.labels[etape] > tl.time() + 0.05)
      if (suivante) tl.seek(suivante)
      else finir()
    })
    passer.addEventListener('click', finir)

    return () => {
      tl.kill()
      enBoucle.forEach((animation) => animation.kill())
    }
  })
}

// Calque de la chambre, centré sur "centre" et de taille largeur × hauteur (pixels de l'image)
function calque(nom, centre, largeur, hauteur) {
  const img = document.createElement('img')
  img.src = `img/dream/${nom}.webp`
  img.alt = ''
  img.draggable = false
  img.className = 'pointer-events-none absolute max-w-none'
  img.style.left = enX(centre.x - largeur / 2)
  img.style.top = enY(centre.y - hauteur / 2)
  img.style.width = enX(largeur)
  img.style.height = enY(hauteur)
  return img
}
