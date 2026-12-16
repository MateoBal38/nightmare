// Chronomètre de la partie : démarre au clic sur "S'endormir" (ou "Reprendre"), s'arrête à la fin.
// Il ne compte pas le temps passé hors de l'onglet (joueur parti ailleurs).

let debut = null // moment du dernier départ (performance.now), null si arrêté
let cumul = 0 // temps déjà compté avant ce départ, en ms
let enPause = false

// Démarre le chrono à 0, ou à "dejaEcoule" ms pour une partie reprise après un rechargement
export function demarrerChrono(dejaEcoule = 0) {
  cumul = dejaEcoule
  debut = performance.now()
  enPause = false
}

export function arreterChrono() {
  if (debut !== null) cumul += performance.now() - debut
  debut = null
  return cumul
}

export function tempsEcoule() {
  return cumul + (debut !== null ? performance.now() - debut : 0)
}

export function chronoEnMarche() {
  return debut !== null || enPause
}

// "12:05" ou "1:02:05"
export function formaterTemps(ms) {
  const secondes = Math.floor(ms / 1000)
  const h = Math.floor(secondes / 3600)
  const m = Math.floor(secondes / 60) % 60
  const s = String(secondes % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

// "23 min 12 s" pour l'écran de fin
export function formaterTempsLong(ms) {
  const secondes = Math.round(ms / 1000)
  const m = Math.floor(secondes / 60)
  const s = secondes % 60
  return m > 0 ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`
}

// Onglet caché : on met le chrono en pause, et on le relance au retour
document.addEventListener('visibilitychange', () => {
  if (document.hidden && debut !== null) {
    arreterChrono()
    enPause = true
  } else if (!document.hidden && enPause) {
    enPause = false
    debut = performance.now()
  }
})
