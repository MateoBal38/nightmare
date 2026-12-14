import './style.css'
import { enchainerScenes } from './engine/scenes.js'
import { afficherInventaire } from './engine/inventory.js'
import { jouerZoomCrane } from './engine/video.js'
import { intro } from './scenes/intro.js'
import { black } from './scenes/black.js'
import { bureau } from './scenes/bureau.js'
import { chambre } from './scenes/chambre.js'
import { horloge } from './scenes/horloge.js'
import { pylone } from './scenes/pylone.js'
import { house } from './scenes/house.js'
import { fin } from './scenes/fin.js'

// Cinématique jouée entre deux cauchemars
const dezoom = (terminer) => jouerZoomCrane({ dezoom: true }, terminer)

// Affiche les items déjà sauvegardés
afficherInventaire()

// Déroulé complet du jeu, dans l'ordre.
// Chaque scène est une fonction qui reçoit "terminer" et l'appelle quand elle est finie.
// Astuce : pour tester un cauchemar directement, mettre les scènes d'avant en commentaire.
enchainerScenes([
  intro,
  black,
  dezoom,
  bureau,
  dezoom,
  chambre,
  dezoom,
  horloge,
  dezoom,
  pylone,
  dezoom,
  house,
  fin,
])
