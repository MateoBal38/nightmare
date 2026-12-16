import './style.css'
import { enchainerScenes } from './engine/scenes.js'
import { ajouterMenuDebug } from './engine/debug.js'
import { jouerVideo } from './engine/video.js'
import { ambiance } from './engine/son.js'
import { ajouterHud } from './engine/hud.js'
import { surveillerMobile } from './engine/mobile.js'
import { avertissement } from './scenes/avertissement.js'
import { intro } from './scenes/intro.js'
import { nightmare } from './scenes/nightmare.js'
import { metropolis } from './scenes/metropolis.js'
import { bureau } from './scenes/bureau.js'
import { horloge } from './scenes/horloge.js'
import { pylone } from './scenes/pylone.js'
import { dreamcore } from './scenes/dreamcore.js'
import { fin } from './scenes/fin.js'

// Vidéo jouée juste avant d'arriver dans chaque cauchemar. Elle a ses propres bruitages :
// l'ambiance du cauchemar précédent s'éteint. La vidéo "se termine" à 6 s ; ses dernières
// secondes servent au fondu enchaîné vers le cauchemar suivant.
const transition = (terminer) => {
  ambiance({})
  jouerVideo({ src: 'video/transition.mp4', fondu: 6, texte: 'Transition', couleur: '#000' }, terminer)
}

// Déroulé complet du jeu, dans l'ordre.
// Chaque scène est une fonction qui reçoit "terminer" et l'appelle quand elle est finie.
const scenes = [
  avertissement, // avertissement photosensible + préchargement de tous les fichiers
  intro,
  nightmare,
  transition,
  metropolis,
  transition,
  bureau,
  transition,
  horloge,
  transition,
  pylone,
  transition,
  dreamcore,
  fin,
]
surveillerMobile()
ajouterHud()
enchainerScenes(scenes)

// Menu 🐞 en bas à gauche pour sauter directement à un cauchemar (toujours visible)
ajouterMenuDebug(
  {
    Accueil: intro,
    '1. Metropolis': metropolis,
    '2. Bureau': bureau,
    '3. Horloge': horloge,
    '4. Pylône': pylone,
    '5. Dreamcore': dreamcore,
    Fin: fin,
  },
  scenes,
)
