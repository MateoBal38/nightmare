// Sauvegarde de la partie dans le navigateur (localStorage), pour survivre à un rechargement.
// On garde : la scène en cours, le temps du chrono et les fragments déjà retrouvés.
// Un cauchemar interrompu recommence depuis son début (son inventaire n'est pas gardé).

const CLE = 'nightmare-partie'

function lire() {
  try {
    const partie = JSON.parse(localStorage.getItem(CLE))
    return partie && typeof partie === 'object' ? partie : null
  } catch {
    return null
  }
}

function ecrire(partie) {
  try {
    localStorage.setItem(CLE, JSON.stringify(partie))
  } catch {
    /* Navigation privée ou stockage plein : le jeu continue sans sauvegarde. */
  }
}

// Partie en cours, ou null s'il n'y en a pas : { scene, temps, fragments }
export function partieSauvegardee() {
  const partie = lire()
  return Number.isInteger(partie?.scene) ? partie : null
}

// Met à jour une partie de la sauvegarde, par exemple sauvegarder({ scene: 4 })
export function sauvegarder(changements) {
  ecrire({ fragments: [], temps: 0, ...lire(), ...changements })
}

export function effacerSauvegarde() {
  try {
    localStorage.removeItem(CLE)
  } catch {
    /* rien à effacer */
  }
}

// --- Fragments -------------------------------------------------------------
// Un fragment par cauchemar, identifié par le nom du cauchemar ('metropolis', 'bureau'...).

export function fragmentsRetrouves() {
  const fragments = lire()?.fragments
  return Array.isArray(fragments) ? fragments : []
}

export function retrouverFragment(id) {
  const fragments = fragmentsRetrouves()
  if (!fragments.includes(id)) sauvegarder({ fragments: [...fragments, id] })
}
