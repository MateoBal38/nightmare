import { basculerSon, sonCoupe } from './son.js'
import { chronoEnMarche, formaterTemps, tempsEcoule } from './chrono.js'

// Petit bandeau discret en haut à gauche : bouton du son et chronomètre de la partie.
// Toujours au-dessus du jeu et des cinématiques.
export function ajouterHud() {
  const hud = document.createElement('div')
  hud.className =
    'fixed top-3 left-3 z-[60] flex items-center gap-3 font-mono text-xs text-white/45 select-none'

  const son = document.createElement('button')
  son.className =
    'grid size-7 cursor-pointer place-items-center text-white/50 transition-colors hover:text-white'
  function dessinerSon() {
    const coupe = sonCoupe()
    son.title = coupe ? 'Remettre le son (M)' : 'Couper le son (M)'
    son.setAttribute('aria-label', son.title)
    son.innerHTML = icone(coupe)
  }
  son.addEventListener('click', () => {
    basculerSon()
    dessinerSon()
  })
  // Raccourci clavier M, sauf quand le joueur écrit dans un champ (terminal, réponses...)
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'm' || e.target.closest?.('input, textarea')) return
    basculerSon()
    dessinerSon()
  })
  dessinerSon()

  const chrono = document.createElement('span')
  chrono.className = 'tabular-nums tracking-wider'
  chrono.title = 'Temps de la partie'
  chrono.hidden = true

  hud.append(son, chrono)
  document.body.append(hud)

  // Mise à jour du chrono deux fois par seconde (masqué tant que la partie n'a pas commencé)
  setInterval(() => {
    chrono.hidden = !chronoEnMarche()
    if (!chrono.hidden) chrono.textContent = formaterTemps(tempsEcoule())
  }, 500)
}

// Haut-parleur en trait fin, barré quand le son est coupé
function icone(coupe) {
  const ondes = coupe
    ? '<path d="M16 9l5 6M21 9l-5 6"/>'
    : '<path d="M16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10"/>'
  return `<svg viewBox="0 0 24 24" class="size-[18px]" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 9.5h3l4-3.5v12l-4-3.5H4z"/>${ondes}</svg>`
}
