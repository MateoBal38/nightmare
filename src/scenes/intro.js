import { afficherEcran, cacherScene } from '../engine/scenes.js'
import { jouerVideo } from '../engine/video.js'

export function intro(terminer) {
  // Écran d'accueil : les navigateurs exigent un clic avant de lire une vidéo avec du son
  afficherEcran({
    titre: 'Escape game',
    texte: 'Quatre cauchemars te séparent du réveil.',
    bouton: "S'endormir",
    action: () => cacherScene(lancerCinematique),
  })

  function lancerCinematique() {
    jouerVideo(
      {
        src: 'video/intro.mp4',
        texte: "Le personnage s'endort... zoom sur son crâne",
        couleur: '#1e1b4b',
        zoom: 5,
      },
      terminer,
    )
  }
}
