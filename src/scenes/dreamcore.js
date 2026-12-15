import gsap from 'gsap'
import { afficherRooms, afficherMessage } from '../engine/scenes.js'

// Mécanique : un poème dehors (room 1) donne l'ordre des objets à toucher dedans (room 2).
// Solution : miroir, escalier, chaise, porte du fond.
const ORDRE = ['miroir', 'escalier', 'chaise', 'porte']
const TEXTE_ARRIVEE =
  '« Salue ton double, monte sans partir, repose-toi sans dormir, et alors seulement, sors. »'

export function dreamcore(terminer) {
  let etape = 0
  let premiereVisite = true

  const dehors = {
    nom: 'Dreamcore - Dehors',
    image: 'img/dreamcore/outside.jpg',
    zones: [
      {
        nom: 'Maison',
        x: 38,
        y: 34,
        largeur: 26,
        hauteur: 31,
        action: () => afficherRooms([dedans]),
      },
    ],
    preparer() {
      if (!premiereVisite) return
      premiereVisite = false
      afficherMessage(TEXTE_ARRIVEE)
      return () => document.querySelector('#message')?.remove()
    },
  }

  const dedans = {
    nom: 'Dreamcore - Dedans',
    image: 'img/dreamcore/inside.jpg',
    fleches: { gauche: () => afficherRooms([dehors]) },
    zones: [
      { nom: 'Escalier', x: 48, y: 22, largeur: 25, hauteur: 37, action: () => toucher('escalier') },
      { nom: 'Porte du fond', x: 76, y: 3, largeur: 9, hauteur: 49, action: () => toucher('porte') },
      { nom: 'Miroir', x: 6, y: 5, largeur: 8, hauteur: 38, action: () => toucher('miroir') },
      { nom: 'Chaise', x: 35, y: 49, largeur: 13, hauteur: 29, action: () => toucher('chaise') },
    ],
  }

  function toucher(objet) {
    if (objet !== ORDRE[etape]) {
      etape = 0
      // La lumière vacille : tout est à refaire
      gsap.fromTo('#game', { opacity: 0.1 }, { opacity: 1, duration: 0.15, repeat: 3 })
      return
    }

    etape++
    if (etape === ORDRE.length) terminer()
  }

  afficherRooms([dehors], 0, 'Dreamcore')
}
