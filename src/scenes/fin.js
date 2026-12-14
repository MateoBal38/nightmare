import { afficherEcran } from '../engine/scenes.js'
import { viderInventaire } from '../engine/inventory.js'
import { jouerVideo } from '../engine/video.js'

// Deux cinématiques à la suite (rêve apaisé puis réveil), puis l'écran de fin
export function fin() {
  jouerVideo(
    { src: 'video/reve.mp4', texte: 'Un rêve apaisé...', couleur: '#0e7490', zoom: 1.3 },
    reveil,
  )

  function reveil() {
    jouerVideo(
      { src: 'video/reveil.mp4', texte: 'Le personnage se réveille', couleur: '#b45309', zoom: 1.3 },
      ecranDeFin,
    )
  }

  function ecranDeFin() {
    viderInventaire() // partie terminée : on efface la sauvegarde
    afficherEcran({
      titre: 'Fin',
      texte: "Bravo, tu t'es réveillé !",
      bouton: 'Rejouer',
      action: () => location.reload(),
    })
  }
}
