import { afficherEcran, cacherScene } from '../engine/scenes.js'
import { FILTRE_BLEU, jouerZoomCrane } from '../engine/video.js'

export function intro(terminer) {
  // Fond : le dormeur, en bleu froid
  const dormeur = document.createElement('img')
  dormeur.src = 'img/chambre.jpg'
  dormeur.alt = ''
  dormeur.style.filter = FILTRE_BLEU

  afficherEcran({
    fond: dormeur,
    couleur: '#dbeafe',
    voile: 'linear-gradient(to right, rgb(2 6 23 / 0.95), rgb(2 6 23 / 0.2) 70%)',
    titre: 'NIGHTMARE',
    texte: 'Six cauchemars te séparent du réveil. Trouve comment sortir de chacun.',
    bouton: "S'endormir",
    note: 'Le jeu passe en plein écran. Échap pour en sortir.',
    action: commencer,
  })

  function commencer() {
    passerEnPleinEcran()
    cacherScene(() => jouerZoomCrane({}, terminer))
  }
}

// Équivalent de F11. Les navigateurs ne l'autorisent qu'après un clic du joueur.
function passerEnPleinEcran() {
  // ?. et catch : si le navigateur refuse (iPhone par exemple), le jeu continue normalement
  document.documentElement.requestFullscreen?.().catch(() => {})
}
