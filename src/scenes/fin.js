import { afficherEcran, enchainerScenes } from '../engine/scenes.js'
import { viderInventaire } from '../engine/inventory.js'
import { jouerVideo } from '../engine/video.js'

// Montage de fin : début du rêve, cut sur la chambre, fin du rêve, puis écran de fin.
// Pour changer l'ordre, déplacer les noms dans la liste.
// Pour couper le rêve ailleurs qu'à la moitié, changer COUPE (entre 0 et 1).
const COUPE = 0.5

export function fin() {
  enchainerScenes([debutDuReve, reveil, finDuReve, ecranDeFin])
}

function debutDuReve(terminer) {
  jouerVideo(
    { src: 'video/dream.mp4', fin: COUPE, texte: 'Dream (première moitié)', couleur: '#0e7490' },
    terminer,
  )
}

function reveil(terminer) {
  jouerVideo(
    { src: 'video/chambre_wake.mp4', texte: 'Chambre : il se réveille', couleur: '#b45309' },
    terminer,
  )
}

function finDuReve(terminer) {
  jouerVideo(
    { src: 'video/dream.mp4', debut: COUPE, texte: 'Dream (deuxième moitié)', couleur: '#0e7490' },
    terminer,
  )
}

function ecranDeFin() {
  viderInventaire() // partie terminée : on efface la sauvegarde
  afficherEcran({
    titre: 'Fin',
    texte: "Bravo, tu t'es réveillé. Enfin, peut-être.",
    bouton: 'Rejouer',
    action: () => location.reload(),
  })
}
