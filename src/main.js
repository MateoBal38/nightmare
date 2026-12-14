import './style.css'
import { enchainerScenes } from './engine/scenes.js'
import { afficherInventaire } from './engine/inventory.js'
import { jouerVideo } from './engine/video.js'
import { intro } from './scenes/intro.js'
import { cauchemar1 } from './scenes/cauchemar1.js'
import { cauchemar2 } from './scenes/cauchemar2.js'
import { cauchemar3 } from './scenes/cauchemar3.js'
import { cauchemar4 } from './scenes/cauchemar4.js'
import { fin } from './scenes/fin.js'

// Cinématique jouée entre deux cauchemars
function dezoom(terminer) {
  jouerVideo(
    {
      src: 'video/dezoom.mp4',
      texte: 'On ressort du crâne... puis on replonge',
      couleur: '#312e81',
      zoom: 0.3,
    },
    terminer,
  )
}

// Affiche les items déjà sauvegardés
afficherInventaire()

// Déroulé complet du jeu, dans l'ordre.
// Chaque scène est une fonction qui reçoit "terminer" et l'appelle quand elle est finie.
// Astuce : pour tester un cauchemar directement, mettre les scènes d'avant en commentaire.
enchainerScenes([
  intro,
  cauchemar1,
  dezoom,
  cauchemar2,
  dezoom,
  cauchemar3,
  dezoom,
  cauchemar4,
  fin,
])
