import gsap from 'gsap'

// Lueurs des cinq fragments, communes au prologue (l'Ombre les vole) et à la fin
// (elles reviennent la chasser). Positions en pixels des images de la chambre (3840 × 2160).

export const LARGEUR_CHAMBRE = 3840
export const HAUTEUR_CHAMBRE = 2160

// Les cinq points hors du cadre où les fragments partent (prologue) et d'où ils reviennent (fin),
// un par cauchemar, dans l'ordre de TEXTES.fragments
export const CAUCHEMARS = [
  { x: -400, y: 300 },
  { x: 900, y: -500 },
  { x: 3000, y: -500 },
  { x: 4300, y: 500 },
  { x: 4200, y: 2500 },
]

// Position en % de la chambre
export const enX = (x) => `${(x / LARGEUR_CHAMBRE) * 100}%`
export const enY = (y) => `${(y / HAUTEUR_CHAMBRE) * 100}%`

// Une lueur cyan, centrée sur sa position (left / top). Le parent doit être un @container.
export function creerLueur({ x, y }) {
  const lueur = document.createElement('div')
  lueur.className = 'pointer-events-none absolute size-[1.4cqw] rounded-full opacity-0'
  lueur.style.background = 'radial-gradient(circle, #fff 0%, rgb(186 246 252) 35%, rgb(117 232 242 / 0) 70%)'
  lueur.style.boxShadow = '0 0 2cqw 0.6cqw rgb(117 232 242 / 0.55)'
  lueur.style.left = enX(x)
  lueur.style.top = enY(y)
  gsap.set(lueur, { xPercent: -50, yPercent: -50 })
  return lueur
}

// Nom d'un fragment, en cyan lumineux (ta voix, ton regard...)
export function creerNomFragment(texte) {
  const mot = document.createElement('span')
  mot.className = 'opacity-0'
  mot.style.color = 'rgb(186 246 252)'
  mot.style.textShadow = '0 0 0.8em rgb(117 232 242 / 0.8)'
  mot.textContent = texte
  return mot
}
