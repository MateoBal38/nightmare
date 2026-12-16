import gsap from 'gsap'
import { afficherMessage, afficherPlein, fermerMessage } from '../engine/scenes.js'
import { ambiance } from '../engine/son.js'
import { TEXTES } from '../textes.js'

export function nightmare(terminer) {
  const porte = document.createElement('img')
  porte.src = 'img/nightmare.png'
  porte.alt = 'Une main rouge agrippe une porte entrouverte dans le noir.'
  porte.className = 'absolute inset-0 size-full object-contain'

  afficherPlein(porte, () => {
    ambiance('nightmare')
    const message = gsap.delayedCall(1, () => afficherMessage(TEXTES.nightmare))
    // Le grognement s'éteint en 1,5 s, puis la porte reste silencieuse 1 s.
    const silence = gsap.delayedCall(8, () => ambiance({}))
    const suite = gsap.delayedCall(10.5, terminer)
    return () => {
      message.kill()
      silence.kill()
      suite.kill()
      fermerMessage()
      ambiance({})
    }
  })
}
