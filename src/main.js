import './style.css'
import { enchainerScenes } from './engine/scenes.js'
import { ajouterMenuDebug } from './engine/debug.js'
import { jouerZoomCrane } from './engine/video.js'
import { intro } from './scenes/intro.js'
import { metropolis } from './scenes/metropolis.js'
import { bureau } from './scenes/bureau.js'
import { chambre } from './scenes/chambre.js'
import { horloge } from './scenes/horloge.js'
import { pylone } from './scenes/pylone.js'
import { dreamcore } from './scenes/dreamcore.js'
import { fin } from './scenes/fin.js'

// Cinématique jouée entre deux cauchemars
const dezoom = (terminer) => jouerZoomCrane({ dezoom: true }, terminer)

// Déroulé complet du jeu, dans l'ordre.
// Chaque scène est une fonction qui reçoit "terminer" et l'appelle quand elle est finie.
const scenes = [
  intro,
  metropolis,
  dezoom,
  bureau,
  dezoom,
  chambre,
  dezoom,
  horloge,
  dezoom,
  pylone,
  dezoom,
  dreamcore,
  fin,
]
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
