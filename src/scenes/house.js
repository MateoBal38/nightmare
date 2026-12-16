import gsap from 'gsap'
import { afficherRooms, afficherMessage, reussir } from '../engine/scenes.js'
import { ambiance } from '../engine/son.js'

// Mécanique : un poème dehors (room 1) donne l'ordre des objets à toucher dedans (room 2).
// Solution : miroir, escalier, chaise, porte du fond.
const ORDRE = ['miroir', 'escalier', 'chaise', 'porte']
const POEME =
  '« Salue ton double, monte sans partir, repose-toi sans dormir, et alors seulement, sors. »'

// Message affiché quand on touche un objet au bon moment
const REACTIONS = {
  miroir: 'Ton reflet te salue en premier.',
  escalier: 'Tu montes. Tu es toujours en bas.',
  chaise: "Tu t'assieds. La maison retient son souffle.",
}

export function house(terminer) {
  ambiance({ generale: 0.5 }) // maison liminale, trop calme
  let etape = 0

  const dehors = {
    nom: 'House - Dehors',
    image: 'img/house1.webp',
    cadrage: '50% 66%', // image verticale : on garde la partie avec la maison
    zones: [
      {
        nom: 'Maison',
        x: 30,
        y: 45,
        largeur: 31,
        hauteur: 50,
        action: () => afficherMessage(POEME),
      },
    ],
    preparer() {
      afficherMessage('Quelle jolie maison. Quelque chose est gravé sur la façade.')
    },
  }

  const dedans = {
    nom: 'House - Dedans',
    image: 'img/house2.webp',
    cadrage: '50% 66%',
    zones: [
      { nom: 'Escalier', x: 6, y: 0, largeur: 23, hauteur: 100, action: () => toucher('escalier') },
      { nom: 'Porte du fond', x: 50, y: 14, largeur: 13, hauteur: 58, action: () => toucher('porte') },
      { nom: 'Miroir', x: 72, y: 6, largeur: 8, hauteur: 38, action: () => toucher('miroir') },
      { nom: 'Chaise', x: 67, y: 52, largeur: 17, hauteur: 45, action: () => toucher('chaise') },
    ],
  }

  function toucher(objet) {
    if (objet !== ORDRE[etape]) {
      etape = 0
      // La lumière vacille : tout est à refaire
      gsap.fromTo('#game', { opacity: 0.1 }, { opacity: 1, duration: 0.15, repeat: 3 })
      afficherMessage('La maison grince. Elle a tout oublié, recommence.')
      return
    }

    etape++
    if (etape === ORDRE.length) {
      reussir('La porte cède. Derrière, il fait enfin doux.', terminer)
    } else {
      afficherMessage(REACTIONS[objet])
    }
  }

  afficherRooms([dehors, dedans], 0, 'La maison')
}
