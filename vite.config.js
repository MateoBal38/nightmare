import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Chemins relatifs : le site marche quel que soit le dossier où il est hébergé
  base: './',
  plugins: [tailwindcss()],
})
