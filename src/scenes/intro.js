import { afficherEcran, cacherScene } from '../engine/scenes.js'
import { jouerZoomCrane } from '../engine/video.js'

export function intro(terminer) {
  afficherEcran({
    titre: 'Escape game',
    texte: 'Six cauchemars te séparent du réveil.',
    bouton: "S'endormir",
    action: () => cacherScene(() => jouerZoomCrane({}, terminer)),
  })
}
