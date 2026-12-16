import gsap from 'gsap'
import { afficherRooms, reussir } from '../engine/scenes.js'
import { FILTRE_BLEU } from '../engine/video.js'
import { ambiance } from '../engine/son.js'

// Mécanique : paralysie du sommeil. Chaque mouvement de souris, clic ou touche remet à zéro.
// Solution : ne plus bouger du tout pendant DUREE secondes, sans céder au faux bouton.
const DUREE = 10

export function chambre(terminer) {
  ambiance({ nuit: 0.6 })
  const lit = {
    nom: 'Chambre - Paralysie',
    image: 'img/chambre.jpg',
    filtre: FILTRE_BLEU,
    preparer(room) {
      const ombre = document.createElement('div')
      ombre.className = 'absolute inset-0 bg-[radial-gradient(circle,rgb(0_0_0/0.5),black_60%)]'

      const texte = document.createElement('p')
      texte.className = 'absolute inset-x-0 top-[18%] px-8 text-center text-[2cqw]'
      texte.textContent = 'Tu es réveillé, mais ton corps dort.'

      // Le piège : un bouton qui donne envie de cliquer
      const piege = document.createElement('button')
      piege.className =
        'absolute inset-x-0 bottom-[15%] mx-auto w-fit cursor-pointer rounded bg-white px-8 py-4 text-xl font-bold text-black'
      piege.textContent = 'SE RÉVEILLER'

      room.append(ombre, texte, piege)

      // L'ombre se retire petit à petit tant que le joueur reste immobile
      const calme = gsap.timeline({
        onComplete: () => reussir('Tu as lâché prise. Ton corps aussi.', terminer),
      })
      calme
        .fromTo(ombre, { opacity: 1 }, { opacity: 0, duration: DUREE, ease: 'none' }, 0)
        .fromTo(piege, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, DUREE * 0.4)

      function recommencer() {
        if (calme.progress() < 1) calme.restart()
      }
      function surMouvement(e) {
        // On tolère les tout petits tremblements de la souris
        if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) recommencer()
      }

      window.addEventListener('pointermove', surMouvement)
      window.addEventListener('pointerdown', recommencer)
      window.addEventListener('keydown', recommencer)

      return () => {
        calme.kill()
        window.removeEventListener('pointermove', surMouvement)
        window.removeEventListener('pointerdown', recommencer)
        window.removeEventListener('keydown', recommencer)
      }
    },
  }

  afficherRooms([lit], 0, 'La chambre')
}
