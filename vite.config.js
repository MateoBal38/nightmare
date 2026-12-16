import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Liste tous les fichiers de public/img, public/son et public/video.
// Le jeu l'importe avec : import fichiers from 'virtual:assets'
// pour tout précharger au lancement (un fichier ajouté est pris en compte tout seul).
function listeDesAssets() {
  const id = 'virtual:assets'
  const dossiers = ['img', 'son', 'video']

  function lister(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((entree) => {
      const chemin = join(dossier, entree.name)
      if (entree.isDirectory()) return lister(chemin)
      return entree.name.startsWith('.') ? [] : [relative('public', chemin).replaceAll('\\', '/')]
    })
  }

  return {
    name: 'liste-des-assets',
    resolveId: (source) => (source === id ? '\0' + id : null),
    load(source) {
      if (source !== '\0' + id) return null
      const fichiers = dossiers.flatMap((dossier) => lister(join('public', dossier)))
      return `export default ${JSON.stringify(fichiers)}`
    },
  }
}

export default defineConfig({
  // Chemins relatifs : le site marche quel que soit le dossier où il est hébergé
  base: './',
  plugins: [tailwindcss(), listeDesAssets()],
})
