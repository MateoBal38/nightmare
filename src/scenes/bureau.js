import gsap from 'gsap'
import { afficherRooms, afficherMessage, placer, reussir } from '../engine/scenes.js'

// Mécanique : jeu de mémoire. Les yeux s'allument dans un ordre au hasard,
// il faut recliquer sur les caméras dans le même ordre.
// Solution : cliquer sur le terminal pour lancer, puis réussir les 3 manches.
const LONGUEURS = [3, 4, 5] // nombre d'yeux à retenir à chaque manche

// Position des 8 caméras sur l'image, en %
const CAMERAS = [
  { x: 7.8, y: 3, largeur: 21.7, hauteur: 26 },
  { x: 30.6, y: 7.5, largeur: 18.4, hauteur: 22 },
  { x: 50, y: 7.8, largeur: 19.3, hauteur: 22 },
  { x: 70.7, y: 3, largeur: 21.8, hauteur: 26 },
  { x: 8, y: 30, largeur: 21.5, hauteur: 22 },
  { x: 30.8, y: 31.5, largeur: 18.2, hauteur: 20.5 },
  { x: 50, y: 31.5, largeur: 19.3, hauteur: 20.5 },
  { x: 70.7, y: 30.5, largeur: 21.5, hauteur: 21.5 },
]
const TERMINAL = { x: 34.9, y: 56, largeur: 19.8, hauteur: 20 }

export function bureau(terminer) {
  let manche = 0
  let sequence = [] // numéros des caméras à retrouver
  let position = 0 // où en est le joueur dans la séquence
  let auJoueur = false // true quand le joueur peut cliquer sur les caméras
  let lueurs = [] // un cadre lumineux par caméra
  let ecran = null // texte du terminal
  let lecture = null // animation en cours

  const poste = {
    nom: 'Bureau - Poste de surveillance',
    image: 'img/bureau.png',
    zones: [
      ...CAMERAS.map((camera, i) => ({
        nom: `Caméra ${i + 1}`,
        ...camera,
        action: () => choisirCamera(i),
      })),
      { nom: 'Terminal', ...TERMINAL, action: lancerManche },
    ],
    preparer(room) {
      lueurs = CAMERAS.map((camera) => {
        const lueur = document.createElement('div')
        lueur.className =
          'pointer-events-none border-4 border-red-500 bg-red-500/40 opacity-0 shadow-[0_0_40px_red]'
        return placer(lueur, camera)
      })
      ecran = document.createElement('p')
      ecran.className =
        'pointer-events-none overflow-hidden bg-[#14161f] p-[0.8cqw] font-mono text-[1.2cqw] leading-snug whitespace-pre-line text-green-400'
      placer(ecran, TERMINAL)
      room.append(...lueurs, ecran)
      ecrire('Elles te regardent.\nRegarde-les aussi.\n\n> Cliquer ici')

      return () => lecture?.kill()
    },
  }

  function ecrire(texte) {
    ecran.textContent = `user@kali:~$ ${manche + 1}/${LONGUEURS.length}\n${texte}`
  }

  // Tire une séquence au hasard et la montre au joueur
  function lancerManche() {
    if (lecture?.isActive() || auJoueur) return

    sequence = []
    while (sequence.length < LONGUEURS[manche]) {
      const numero = Math.floor(Math.random() * CAMERAS.length)
      if (numero !== sequence.at(-1)) sequence.push(numero) // jamais deux fois de suite la même
    }
    position = 0
    ecrire('Mémorise...')

    lecture = gsap.timeline({
      onComplete: () => {
        auJoueur = true
        ecrire("À toi. Dans l'ordre.")
      },
    })
    sequence.forEach((numero) => {
      lecture
        .to(lueurs[numero], { opacity: 1, duration: 0.15, delay: 0.3 })
        .to(lueurs[numero], { opacity: 0, duration: 0.25, delay: 0.35 })
    })
  }

  function choisirCamera(numero) {
    if (!auJoueur) return
    gsap.fromTo(lueurs[numero], { opacity: 1 }, { opacity: 0, duration: 0.4 })

    if (numero !== sequence[position]) {
      auJoueur = false
      ecrire('ERREUR\n\n> Cliquer pour réessayer')
      afficherMessage("Les yeux ont ri. Ce n'était pas le bon ordre.")
      return
    }

    position++
    if (position < sequence.length) return

    // Séquence complète : manche suivante ou sortie
    auJoueur = false
    if (manche === LONGUEURS.length - 1) {
      reussir('Un par un, les yeux se ferment. Tu peux quitter le poste.', terminer)
    } else {
      manche++
      ecrire('OK\n\n> Cliquer pour continuer')
    }
  }

  afficherRooms([poste], 0, 'Le poste de surveillance')
}
