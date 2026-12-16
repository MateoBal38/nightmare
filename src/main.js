import './style.css'
import { enchainerScenes } from './engine/scenes.js'
import { ajouterMenuDebug } from './engine/debug.js'
import { jouerVideo } from './engine/video.js'
import { ambiance } from './engine/son.js'
import { ajouterHud } from './engine/hud.js'
import { surveillerMobile } from './engine/mobile.js'
import { effacerSauvegarde, sauvegarder } from './engine/sauvegarde.js'
import { chronoEnMarche, tempsEcoule } from './engine/chrono.js'
import { avertissement } from './scenes/avertissement.js'
import { intro } from './scenes/intro.js'
import { nightmare } from './scenes/nightmare.js'
import { prologue } from './scenes/prologue.js'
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
  nightmare, // la porte et la main rouge : « Tu cauchemardes. »
  prologue, // l'Ombre et les cinq fragments qu'elle t'a pris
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
// Première scène de la partie elle-même (après l'avertissement et l'accueil) :
// la barre de progression part d'ici, et la sauvegarde commence ici.
const DEBUT_PARTIE = scenes.indexOf(intro) + 1

// Sauvegarde : chaque scène de la partie est notée au moment où elle commence.
// Recharger la page propose ensuite de la reprendre depuis l'accueil.
function noterScene(numero) {
  if (scenes[numero] === fin) effacerSauvegarde() // partie finie
  else if (numero >= DEBUT_PARTIE) sauvegarder({ scene: numero, temps: tempsEcoule() })
}
// Le temps du chrono est aussi noté régulièrement, et quand on quitte la page
function noterTemps() {
  if (chronoEnMarche()) sauvegarder({ temps: tempsEcoule() })
}
setInterval(noterTemps, 2000)
addEventListener('pagehide', noterTemps)

surveillerMobile()
ajouterHud()
enchainerScenes(scenes, { debut: DEBUT_PARTIE, surScene: noterScene })

// Menu 🐞 en bas à gauche pour sauter directement à un cauchemar (toujours visible)
ajouterMenuDebug(
  {
    Accueil: intro,
    Prologue: prologue,
    '1. Metropolis': metropolis,
    '2. Bureau': bureau,
    '3. Horloge': horloge,
    '4. Pylône': pylone,
    '5. Dreamcore': dreamcore,
    Fin: fin,
  },
  scenes,
)
