import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { afficherPlein } from '../engine/scenes.js'
import { AMBIANCES, ambiance, volumeAmbiance } from '../engine/son.js'
import { arreterChrono, formaterTempsLong } from '../engine/chrono.js'
import { TEXTES } from '../textes.js'
import { CAUCHEMARS, creerLueur, creerNomFragment } from '../engine/lueurs.js'

const T = TEXTES.fin

gsap.registerPlugin(ScrollTrigger)

// Fin du jeu : le joueur fait défiler la page pour se réveiller.
//   1. Cauchemar : l'Ombre se tient derrière le volet. Les cinq fragments reviennent des bords
//      de l'écran (là où le prologue les avait envoyés) et la frappent un à un : elle se dissout
//   2. Le volet se lève sur un ciel de rêve
//   3. Rêve : on s'approche de la fenêtre, les méduses passent, les nuages s'écartent
//   4. Réalité : la chambre et la vue redeviennent normales, on recule
//   5. Écran de fin
// Les images sont dans public/img/dream (les originaux en PNG sont dans sources/dream).

// Hauteur de la page à faire défiler, en écrans : plus grand = animation plus lente
const LONGUEUR = 11

// Temps ajouté au début de la timeline pour l'affrontement : tout ce qui suit est décalé d'autant
const AFFRONTEMENT = 3.3

// Les images de la chambre font 3840 × 2160 : toutes les positions sont en pixels de cette image
const L = 3840
const H = 2160
// Centre de la fenêtre (le trou transparent) dans chambre-reve et chambre-normale
const FENETRE_REVE = { x: 1947, y: 860 }
const FENETRE_NORMALE = { x: 1955, y: 855 }

export function fin() {
  // Les énigmes sont finies : on arrête le chrono (0 si on arrive ici par le menu 🐞)
  const duree = arreterChrono()
  // Page qui défile, et dedans une scène collée en haut de l'écran pendant le défilement
  const page = document.createElement('div')
  page.className = 'fixed inset-0 overflow-y-auto overflow-x-hidden outline-none [scrollbar-width:none]'
  page.tabIndex = -1 // pour pouvoir recevoir le focus clavier

  const piste = document.createElement('div')
  piste.className = 'relative'
  piste.style.height = `${LONGUEUR * 100}vh`

  const scene = document.createElement('div')
  scene.className = 'sticky top-0 h-dvh w-full overflow-hidden bg-black'

  // Décor en 16:9 qui couvre tout l'écran, quel que soit son format
  const decor = document.createElement('div')
  decor.className =
    'absolute top-1/2 left-1/2 aspect-video w-[max(100vw,177.78dvh)] -translate-x-1/2 -translate-y-1/2'

  // Couche qu'on agrandit pour "entrer" dans la fenêtre
  const zoom = document.createElement('div')
  zoom.className = 'absolute inset-0'
  zoom.style.transformOrigin = `${(FENETRE_REVE.x / L) * 100}% ${(FENETRE_REVE.y / H) * 100}%`
  // Couche à part pour la carte graphique : le zoom ne redessine pas toute la chambre à chaque image
  zoom.style.willChange = 'transform'

  // Calques, du plus loin au plus proche. Ce qui dépasse de la fenêtre est caché par la chambre.
  const vueReve = image('vue-reve', FENETRE_REVE, 1785, 1077)
  const nuageGauche = image('nuage-gauche', { x: 1450, y: 1180 }, 1693, 515)
  const nuageDroite = image('nuage-droite', { x: 2450, y: 1180 }, 1693, 515)
  const meduseGauche = image('meduse-gauche', { x: 2600, y: 700 }, 1115, 853)
  const meduseDroite = image('meduse-droite', { x: 1250, y: 1020 }, 857, 669)
  const vueNormale = image('vue-normale', FENETRE_NORMALE, 1809, 1206)
  const volet = image('volet', FENETRE_REVE, 1754, 1047)
  const silhouette = image('silhouette', FENETRE_REVE, 1935, 1102)
  // Enveloppe : la silhouette "respire" en boucle, l'enveloppe la fait disparaître au défilement
  const fantome = document.createElement('div')
  fantome.className = 'pointer-events-none absolute inset-0'
  fantome.append(silhouette)
  const chambreReve = image('chambre-reve', { x: L / 2, y: H / 2 }, L, H)
  const chambreNormale = image('chambre-normale', { x: L / 2, y: H / 2 }, L, H)
  zoom.append(
    vueReve, nuageGauche, nuageDroite, meduseGauche, meduseDroite, vueNormale,
    volet, fantome, chambreReve, chambreNormale,
  )
  // Les lueurs des fragments, par-dessus la chambre (elles partent hors du cadre)
  const lueurs = CAUCHEMARS.map(creerLueur)
  zoom.append(...lueurs)
  zoom.classList.add('@container')
  decor.append(zoom)

  // Ombres en haut et en bas de l'écran, comme au cinéma : le texte reste lisible
  // sur le ciel clair comme sur la chambre au matin, sans cadre autour
  const ombreHaut = document.createElement('div')
  ombreHaut.className =
    'pointer-events-none absolute inset-x-0 top-0 h-[32vh] bg-linear-to-b from-black/80 via-black/40 to-transparent'
  const ombreBas = document.createElement('div')
  ombreBas.className =
    'pointer-events-none absolute inset-x-0 bottom-0 h-[26vh] bg-linear-to-t from-black/75 via-black/30 to-transparent'

  // Phrases qui apparaissent en fondu au fil du défilement, en haut de l'écran
  const phrases = T.phrases.map((texte) => {
    const p = document.createElement('p')
    p.className =
      'pointer-events-none absolute inset-x-0 top-[7vh] mx-auto flex max-w-[80vw] flex-col items-center gap-[0.7em] text-center font-serif text-[clamp(1.2rem,2.3vw,2.6rem)] tracking-[0.04em] text-[#f4ead9] opacity-0 [text-shadow:0_1px_12px_rgb(0_0_0/0.6)]'
    // Un trait fin au-dessus de la phrase
    const trait = document.createElement('span')
    trait.className = 'h-px w-[3em] bg-[#f4ead9]/60'
    const ligne = document.createElement('span')
    ligne.textContent = texte
    p.append(trait, ligne)
    return p
  })

  // Indicateur en bas de l'écran : une souris qui fait défiler, et la prochaine action
  const indice = document.createElement('div')
  indice.className =
    'pointer-events-none absolute inset-x-0 bottom-[4vh] mx-auto flex w-fit flex-col items-center gap-[1.2em] text-[clamp(0.7rem,0.95vw,0.95rem)] tracking-[0.35em] text-[#f4ead9]/85 uppercase'
  // Le texte, puis un fil vertical sur lequel un point descend
  indice.innerHTML = `
    <span data-action></span>
    <span class="relative h-[5vh] w-px overflow-hidden bg-[#f4ead9]/25">
      <span data-molette class="absolute top-0 left-0 h-[35%] w-full bg-[#f4ead9]"></span>
    </span>`
  const action = indice.querySelector('[data-action]')

  // Action proposée selon l'avancement de la timeline (de 0 à 10)
  const D = AFFRONTEMENT
  const ACTIONS = [4.9, 4 + D, 7 + D, 9 + D].map((jusqua, i) => ({ jusqua, texte: T.actions[i] }))
  function majIndice(temps) {
    const texte = ACTIONS.find((etape) => temps < etape.jusqua)?.texte ?? ''
    if (action.textContent === texte) return
    // Le nouveau texte remplace l'ancien en fondu ; tout l'indicateur disparaît à la fin
    gsap.to(indice, { autoAlpha: texte ? 1 : 0, duration: 0.4 })
    if (!texte) return
    gsap.timeline()
      .to(action, { opacity: 0, duration: 0.2, onComplete: () => (action.textContent = texte) })
      .to(action, { opacity: 1, duration: 0.3 })
  }
  action.textContent = ACTIONS[0].texte

  // Écran de fin, par-dessus la chambre au matin
  const ecranFin = document.createElement('div')
  ecranFin.className =
    'pointer-events-none absolute inset-0 flex flex-col items-start justify-center gap-[3vh] pl-[11vw] opacity-0'
  // Même DA que l'écran d'accueil : nuit bleue à gauche, titre cyan, bouton à filet
  ecranFin.style.background =
    'linear-gradient(to right, rgb(2 26 43 / 0.92), rgb(4 44 69 / 0.6) 38%, transparent 68%)'
  ecranFin.innerHTML = `
    <h1 data-titre class="titre-nightmare text-[clamp(2.5rem,7.5vw,8.5rem)] leading-none uppercase">${T.titre}</h1>
    <p class="texte-nightmare max-w-[30ch] text-[clamp(1rem,1.5vw,1.6rem)] leading-relaxed">${T.texte}</p>
    <button data-rejouer class="bouton-nightmare mt-[1vh] px-[2.4vw] py-[0.95vw] text-[clamp(0.85rem,1.05vw,1.2rem)]">
      ${T.rejouer}
    </button>
    <p data-duree class="texte-nightmare font-mono text-sm tracking-[0.2em] opacity-80"></p>
    <p class="texte-nightmare text-sm tracking-wide opacity-60">${T.merci}</p>`
  const temps = ecranFin.querySelector('[data-duree]')
  if (duree > 0) temps.textContent = T.duree(formaterTempsLong(duree))
  else temps.remove()
  ecranFin.querySelector('[data-rejouer]').addEventListener('click', () => location.reload())

  // Voile noir pour les fondus d'entrée
  const noir = document.createElement('div')
  noir.className = 'pointer-events-none absolute inset-0 bg-black'

  // Noms des fragments, sous la phrase du haut : ils s'allument quand leur lueur revient
  const noms = document.createElement('div')
  noms.className =
    'pointer-events-none absolute inset-x-0 top-[calc(7vh+clamp(3.5rem,6vw,6.5rem))] mx-auto flex max-w-[90vw] flex-wrap justify-center gap-x-[2.5vw] gap-y-2 font-serif text-[clamp(0.85rem,1.35vw,1.5rem)] tracking-[0.25em] uppercase'
  const motsFragments = TEXTES.prologue.fragments.map(creerNomFragment)
  noms.append(...motsFragments)

  scene.append(decor, ombreHaut, ombreBas, ...phrases, noms, indice, ecranFin, noir)
  piste.append(scene)
  page.append(piste)

  // Son : la nuit pendant le cauchemar, l'ambiance rêveuse monte avec le volet
  // et redescend doucement au réveil
  ambiance('fin')
  const NUIT = AMBIANCES.fin.nuit
  function majSon(temps) {
    const entre = (a, b) => Math.min(1, Math.max(0, (temps - a) / (b - a)))
    volumeAmbiance('nuit', NUIT * (1 - entre(2.5 + D, 4.5 + D)))
    volumeAmbiance('generale', 0.6 * entre(2.8 + D, 4.5 + D) * (1 - 0.5 * entre(7 + D, 9 + D)))
  }

  afficherPlein(page, () => {
    page.focus() // les flèches et la barre espace font aussi défiler

    // Animations qui tournent toutes seules, indépendamment du défilement
    const enBoucle = [
      // La silhouette respire et vacille
      gsap.to(silhouette, { opacity: 0.75, scale: 1.02, duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
      // La molette de la souris de l'indicateur descend en boucle
      gsap.fromTo(
        indice.querySelector('[data-molette]'),
        { yPercent: -100 },
        { yPercent: 300, duration: 1.6, repeat: -1, ease: 'power2.inOut' },
      ),
      // Les nuages et la vue flottent un peu
      gsap.to([nuageGauche, nuageDroite], { yPercent: -4, duration: 4, repeat: -1, yoyo: true, ease: 'sine.inOut' }),
    ]
    gsap.to(noir, { opacity: 0, duration: 2.5, ease: 'power1.inOut' })

    const tl = construireTimeline()

    const defilement = ScrollTrigger.create({
      trigger: piste,
      scroller: page,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.2, // l'animation suit le défilement avec un petit retard, plus doux
      animation: tl,
      onUpdate(self) {
        // Le bouton n'est cliquable qu'une fois l'écran de fin affiché
        ecranFin.style.pointerEvents = self.progress > 0.97 ? 'auto' : 'none'
        majIndice(self.progress * tl.duration())
        majSon(self.progress * tl.duration())
      },
    })

    return () => {
      defilement.kill()
      tl.kill()
      enBoucle.forEach((animation) => animation.kill())
    }
  })

  // Timeline complète, de 0 à 10 + AFFRONTEMENT : le défilement la fait avancer ou reculer
  function construireTimeline() {
    const tl = gsap.timeline({ defaults: { ease: 'none' } })
    // État de départ
    gsap.set([vueNormale, chambreNormale], { opacity: 0 })

    // Phrase "texte" visible de "debut" à "fin", avec fondu d'entrée et de sortie
    const phrase = (numero, debut, fin) => {
      tl.fromTo(phrases[numero], { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, debut)
      tl.to(phrases[numero], { opacity: 0, y: -20, duration: 0.4 }, fin - 0.4)
    }

    // 1. Cauchemar et affrontement (0 → 4.9) : l'Ombre apparaît au premier défilement.
    // Les fragments reviennent des bords de l'écran (l'envers du prologue), leur nom
    // s'allume et reste allumé ; à chaque impact l'Ombre faiblit, au cinquième elle se dissout.
    tl.fromTo(fantome, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'power1.in' }, 0.05)
    phrase(0, 0.5, 1.6)

    const ARRIVEE = { x: FENETRE_REVE.x, y: FENETRE_REVE.y }
    let impact = 0
    lueurs.forEach((lueur, i) => {
      const depart = 1.4 + i * 0.45
      impact = depart + 0.9
      tl.fromTo(motsFragments[i], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3 }, depart)
      tl.fromTo(lueur, { opacity: 0, scale: 1.6 }, { opacity: 1, scale: 1, duration: 0.25 }, depart)
      // Trajet en courbe, du bord de l'écran jusqu'à l'Ombre
      tl.fromTo(lueur, { left: `${(CAUCHEMARS[i].x / L) * 100}%` }, { left: `${(ARRIVEE.x / L) * 100}%`, duration: 0.9, ease: 'power2.in' }, depart)
      tl.fromTo(lueur, { top: `${(CAUCHEMARS[i].y / H) * 100}%` }, { top: `${(ARRIVEE.y / H) * 100}%`, duration: 0.9, ease: 'power1.out' }, depart)
      // Impact : la lueur éclate en lumière, l'Ombre est éblouie puis faiblit
      tl.to(lueur, { scale: 4, opacity: 0, duration: 0.35, ease: 'power2.out' }, impact)
      tl.fromTo(silhouette, { filter: 'brightness(1)' }, { filter: 'brightness(4)', duration: 0.1, yoyo: true, repeat: 1 }, impact)
      tl.to(fantome, { opacity: 1 - (i + 1) * 0.12, duration: 0.25 }, impact + 0.1)
    })
    // Le cinquième fragment l'achève
    tl.to(fantome, { autoAlpha: 0, filter: 'blur(30px)', duration: 0.8 }, impact + 0.15)
    phrase(1, impact + 0.2, impact + 1.4)
    tl.to(motsFragments, { opacity: 0, y: -10, duration: 0.4 }, impact + 1)

    // 2. Le volet se lève (D → 4 + D)
    phrase(2, 3 + D, 4.2 + D)
    tl.to(volet, { yPercent: -100, duration: 1.4, ease: 'power1.inOut' }, 2.9 + D)

    // 3. Rêve : on s'approche de la fenêtre, les méduses traversent, les nuages s'écartent
    phrase(3, 4.4 + D, 6.8 + D)
    tl.to(zoom, { scale: 2, duration: 2.4, ease: 'power1.inOut' }, 4 + D)
    tl.fromTo(meduseGauche, { xPercent: 30 }, { xPercent: -120, duration: 3 }, 4 + D)
    tl.fromTo(meduseDroite, { xPercent: -30, yPercent: 10 }, { xPercent: 150, yPercent: -30, duration: 3 }, 4.2 + D)
    tl.to(nuageGauche, { xPercent: -45, opacity: 0.6, duration: 2.6 }, 4.4 + D)
    tl.to(nuageDroite, { xPercent: 45, opacity: 0.6, duration: 2.6 }, 4.4 + D)
    tl.to(vueReve, { scale: 1.08, duration: 3 }, 4 + D)

    // 4. Réalité : tout redevient normal, on recule
    phrase(4, 7 + D, 8.8 + D)
    tl.to(zoom, { scale: 1, duration: 2, ease: 'power1.inOut' }, 7 + D)
    tl.to([vueNormale, chambreNormale], { opacity: 1, duration: 1.4, ease: 'power1.inOut' }, 7.2 + D)
    tl.to([meduseGauche, meduseDroite, nuageGauche, nuageDroite], { opacity: 0, duration: 0.8 }, 7.2 + D)

    // 5. Écran de fin
    tl.to([ombreHaut, ombreBas], { opacity: 0, duration: 0.6 }, 8.8 + D)
    tl.fromTo(ecranFin, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 9 + D)
    tl.fromTo(
      ecranFin.querySelector('[data-titre]'),
      // Le halo cyan de .titre-nightmare est gardé pendant que le flou disparaît
      { filter: 'blur(20px) drop-shadow(0 0 0.3em rgb(117 232 242 / 0.45))', letterSpacing: '0.4em' },
      { filter: 'blur(0px) drop-shadow(0 0 0.3em rgb(117 232 242 / 0.45))', letterSpacing: '0.14em', duration: 0.9 },
      9 + D,
    )
    tl.set({}, {}, 10 + D) // garde un petit temps d'arrêt sur l'écran de fin
    return tl
  }
}

// Image d'un calque, centrée sur "centre" et de taille largeur × hauteur (en pixels de la chambre)
function image(nom, centre, largeur, hauteur) {
  const img = document.createElement('img')
  img.src = `img/dream/${nom}.webp`
  img.alt = ''
  img.draggable = false
  img.className = 'pointer-events-none absolute max-w-none select-none'
  img.style.left = `${((centre.x - largeur / 2) / L) * 100}%`
  img.style.top = `${((centre.y - hauteur / 2) / H) * 100}%`
  img.style.width = `${(largeur / L) * 100}%`
  img.style.height = `${(hauteur / H) * 100}%`
  return img
}
