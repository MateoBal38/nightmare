import { afficherEcran, cacherScene } from '../engine/scenes.js'
import { FILTRE_BLEU, jouerVideo } from '../engine/video.js'
import { ambiance } from '../engine/son.js'
import { demarrerChrono } from '../engine/chrono.js'

export function intro(terminer) {
  // Ambiance rêveuse et un peu étrange (elle démarre au premier clic du joueur)
  ambiance('accueil')

  // Fond : le dormeur, en bleu froid
  const dormeur = document.createElement('img')
  dormeur.src = 'img/chambre.webp'
  dormeur.alt = ''
  dormeur.style.filter = FILTRE_BLEU

  afficherEcran({
    fond: dormeur,
    couleur: '#dbeafe',
    voile: 'linear-gradient(to right, rgb(2 6 23 / 0.95), rgb(2 6 23 / 0.2) 70%)',
    titre: 'NIGHTMARE',
    texte: 'Cinq cauchemars te séparent du réveil. Trouve comment sortir de chacun.',
    bouton: "S'endormir",
    note: 'Le jeu passe en plein écran. Échap pour en sortir.',
    action: commencer,
  })

  function commencer() {
    passerEnPleinEcran()
    demarrerChrono()
    ambiance('passage') // la vidéo n'a pas de son : l'ambiance continue, plus bas
    // Vidéo d'introduction, jouée une seule fois au début de la partie
    cacherScene(() =>
      jouerVideo({ src: 'video/intro.mp4', texte: 'Introduction', couleur: '#020617' }, terminer),
    )
  }
}

// Équivalent de F11. Les navigateurs ne l'autorisent qu'après un clic du joueur.
function passerEnPleinEcran() {
  // ?. et catch : si le navigateur refuse (iPhone par exemple), le jeu continue normalement
  document.documentElement.requestFullscreen?.().catch(() => {})
}
