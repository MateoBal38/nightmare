import { allerALaScene } from './scenes.js'
import { ajouterItem, viderInventaire, ITEMS } from './inventory.js'
import { effacerSauvegarde } from './sauvegarde.js'

// Menu de debug : un bouton 🐞 en bas à gauche qui ouvre la liste des cauchemars.
// Toujours visible, en dev comme sur le site en ligne.
//   raccourcis : { 'Nom affiché': fonctionDeLaScene }
//   scenes     : la liste complète passée à enchainerScenes
export function ajouterMenuDebug(raccourcis, scenes) {
  const styleBouton = 'cursor-pointer rounded px-3 py-1 text-left hover:bg-white/20'

  const menu = document.createElement('div')
  menu.className = 'fixed bottom-4 left-4 z-[60] flex flex-col items-start gap-2 text-sm'

  const liste = document.createElement('div')
  liste.hidden = true
  liste.className = 'flex max-h-[calc(100dvh-5rem)] flex-col overflow-y-auto rounded-lg border border-white/40 bg-black/90 p-2'

  const titre = (texte) => {
    const p = document.createElement('p')
    p.className = 'px-3 pt-1 text-xs uppercase tracking-widest text-white/50'
    p.textContent = texte
    return p
  }

  const bouton = (texte, action) => {
    const b = document.createElement('button')
    b.className = styleBouton
    b.textContent = texte
    b.addEventListener('click', action)
    return b
  }

  liste.append(titre('Aller à'))
  for (const [nom, scene] of Object.entries(raccourcis)) {
    liste.append(
      bouton(nom, () => {
        liste.hidden = true
        allerALaScene(scenes.indexOf(scene))
      }),
    )
  }

  const lumiere = bouton('Désactiver l’obscurité', () => {
    const actif = document.body.classList.toggle('debug-metropolis-eclaire')
    lumiere.textContent = actif ? 'Réactiver l’obscurité' : 'Désactiver l’obscurité'
  })
  liste.append(titre('Metropolis'), lumiere)

  liste.append(titre('Inventaire'))
  for (const id of Object.keys(ITEMS)) {
    liste.append(bouton(`+ ${ITEMS[id].nom}`, () => ajouterItem(id)))
  }
  liste.append(bouton('Vider', viderInventaire))

  // Reset : inventaire et sauvegarde vidés, retour à l'accueil, comme une toute nouvelle partie
  const reset = bouton('↺ Reset', () => {
    liste.hidden = true
    effacerSauvegarde()
    allerALaScene(0)
  })
  reset.className += ' mt-2 border-t border-white/20 text-red-300'
  liste.append(reset)

  const ouvrir = bouton('🐞', () => (liste.hidden = !liste.hidden))
  ouvrir.className = 'cursor-pointer rounded-full bg-black/60 px-3 py-2 text-lg hover:bg-white/20'
  ouvrir.title = 'Menu debug'

  menu.append(liste, ouvrir)
  document.body.append(menu)
}
