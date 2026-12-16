import gsap from 'gsap'
import { afficherPlein } from '../engine/scenes.js'
import { precharger } from '../engine/prechargement.js'

// Tout premier écran : avertissement photosensible / public averti, pendant que
// toutes les images, tous les sons et toutes les vidéos se préchargent.
// Le bouton n'apparaît qu'une fois le chargement terminé. Ce clic permet aussi
// au navigateur de lancer le son de l'écran titre.
export function avertissement(terminer) {
  const ecran = document.createElement('div')
  ecran.className = 'fixed inset-0 grid place-items-center bg-black px-[8vw] text-[#e9e4dc]'

  ecran.innerHTML = `
    <div class="flex max-w-[62ch] flex-col gap-[3.2vh]">
      <p class="text-xs tracking-[0.45em] text-[#e9e4dc]/50 uppercase">Avant de dormir</p>
      <h1 class="font-serif text-[clamp(1.8rem,3.6vw,3.4rem)] leading-tight">Avertissement</h1>
      <div class="h-px w-16 bg-[#e9e4dc]/40"></div>
      <p class="text-[clamp(0.95rem,1.15vw,1.15rem)] leading-relaxed text-[#e9e4dc]/85">
        <strong class="font-semibold text-[#e9e4dc]">Photosensibilité.</strong>
        Ce jeu contient des lumières clignotantes, des flashs et des images soudaines
        qui peuvent provoquer des crises chez les personnes épileptiques ou photosensibles.
      </p>
      <p class="text-[clamp(0.95rem,1.15vw,1.15rem)] leading-relaxed text-[#e9e4dc]/85">
        <strong class="font-semibold text-[#e9e4dc]">Public averti.</strong>
        Cauchemars, paralysie du sommeil, créatures, apparitions brusques :
        l'expérience est pensée pour mettre mal à l'aise. Elle est déconseillée aux plus jeunes.
      </p>
      <p class="text-[clamp(0.85rem,1vw,1rem)] leading-relaxed text-[#e9e4dc]/55">
        Le son fait partie de l'expérience : un casque est conseillé.
        Il se coupe à tout moment avec l'icône en haut à gauche, ou la touche M.
      </p>

      <div class="mt-[2vh] flex min-h-[3.2rem] items-center gap-6">
        <div data-chargement class="flex flex-1 items-center gap-4 text-xs tracking-[0.3em] text-[#e9e4dc]/50 uppercase">
          <span class="relative h-px flex-1 bg-[#e9e4dc]/15">
            <span data-barre class="absolute inset-y-0 left-0 w-0 bg-[#e9e4dc]/80"></span>
          </span>
          <span data-pourcent class="w-[4ch] text-right tabular-nums">0 %</span>
        </div>
        <button data-entrer hidden
          class="cursor-pointer border border-current px-8 py-3 tracking-widest transition-[letter-spacing] duration-500 hover:tracking-[0.25em]">
          J'ai compris, entrer
        </button>
      </div>
    </div>`

  const barre = ecran.querySelector('[data-barre]')
  const pourcent = ecran.querySelector('[data-pourcent]')
  const chargement = ecran.querySelector('[data-chargement]')
  const entrer = ecran.querySelector('[data-entrer]')
  entrer.addEventListener('click', terminer, { once: true })

  afficherPlein(ecran, () => {
    precharger((progres) => {
      barre.style.width = `${progres * 100}%`
      pourcent.textContent = `${Math.round(progres * 100)} %`
    }).then(() => {
      // Chargement fini : la barre laisse sa place au bouton
      gsap.to(chargement, {
        opacity: 0,
        duration: 0.4,
        onComplete() {
          chargement.remove()
          entrer.hidden = false
          gsap.from(entrer, { opacity: 0, duration: 0.6 })
        },
      })
    })
  })
}
