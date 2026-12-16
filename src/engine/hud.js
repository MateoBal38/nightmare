import { basculerSon, sonCoupe } from './son.js'
import { chronoEnMarche, formaterTemps, tempsEcoule } from './chrono.js'
import { progression } from './scenes.js'

// Petit bandeau discret en haut à gauche : bouton du son, chronomètre de la partie,
// et dessous une fine barre qui se remplit au fil des cauchemars.
// Toujours au-dessus du jeu et des cinématiques.
export function ajouterHud() {
  const hud = document.createElement('div')
  hud.className = 'fixed top-3 left-3 z-[60] flex flex-col gap-1 select-none'

  const ligne = document.createElement('div')
  ligne.className = 'flex items-center gap-3 font-mono text-xs text-white/45'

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

  // Barre de progression : un trait de 2 px, sans texte
  const barre = document.createElement('div')
  barre.className = 'relative ml-1.5 h-0.5 w-[calc(100%-0.375rem)] overflow-hidden bg-white/10'
  barre.setAttribute('aria-hidden', 'true')
  barre.hidden = true
  const remplissage = document.createElement('div')
  remplissage.className = 'absolute inset-y-0 left-0 w-0 bg-white/45 transition-[width] duration-[1500ms] ease-out'
  barre.append(remplissage)

  ligne.append(son, chrono)
  hud.append(ligne, barre)
  document.body.append(hud)

  // Mise à jour deux fois par seconde (chrono et barre masqués tant que la partie n'a pas commencé)
  setInterval(() => {
    const enJeu = chronoEnMarche()
    chrono.hidden = !enJeu
    barre.hidden = !enJeu
    if (!enJeu) return
    chrono.textContent = formaterTemps(tempsEcoule())
    remplissage.style.width = `${progression() * 100}%`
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
