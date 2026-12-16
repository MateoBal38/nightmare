import './style.css'
import { enchainerScenes } from './engine/scenes.js'
import { ajouterMenuDebug } from './engine/debug.js'
import { jouerVideo } from './engine/video.js'
import { ambiance } from './engine/son.js'
import { ajouterHud } from './engine/hud.js'
import { surveillerMobile } from './engine/mobile.js'
import { avertissement } from './scenes/avertissement.js'
import { intro } from './scenes/intro.js'
import { metropolis } from './scenes/metropolis.js'
import { bureau } from './scenes/bureau.js'
import { chambre } from './scenes/chambre.js'
import { horloge } from './scenes/horloge.js'
import { pylone } from './scenes/pylone.js'
import { dreamcore } from './scenes/dreamcore.js'
import { fin } from './scenes/fin.js'

// Vidéo jouée juste avant d'arriver dans chaque cauchemar
// (la vidéo n'a pas de son : l'ambiance "passage" prend le relais)
const transition = (terminer) => {
  ambiance('passage')
  jouerVideo({ src: 'video/transition.mp4', texte: 'Transition', couleur: '#000' }, terminer)
}

// Déroulé complet du jeu, dans l'ordre.
// Chaque scène est une fonction qui reçoit "terminer" et l'appelle quand elle est finie.
const scenes = [
  avertissement, // avertissement photosensible + préchargement de tous les fichiers
  intro,
  transition,
  metropolis,
  transition,
  bureau,
  transition,
  chambre,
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
    '3. Chambre': chambre,
    '4. Horloge': horloge,
    '5. Pylône': pylone,
    '6. Dreamcore': dreamcore,
    Fin: fin,
  },
  scenes,
)
