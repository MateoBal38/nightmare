import { afficherEcran, enchainerScenes } from '../engine/scenes.js'
import { viderInventaire } from '../engine/inventory.js'
import { FILTRE_JAUNE, jouerVideo, jouerZoomCrane } from '../engine/video.js'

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

// On ressort du crâne une dernière fois, avec une lumière jaune de matin
function reveil(terminer) {
  jouerZoomCrane({ dezoom: true, filtre: FILTRE_JAUNE }, terminer)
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
