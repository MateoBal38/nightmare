import gsap from 'gsap'
import { afficherRooms, afficherMessage, placer, reussir } from '../engine/scenes.js'
import { ambiance, jouerSon, prechargerSons } from '../engine/son.js'

// Mécanique : morse. La vidéo du désert (jouée en boucle) fait clignoter le signal,
// il faut le recopier avec les boutons • et — du boîtier fixé au pylône de gauche.
// Solution : .-. . ...- .  (RÊVE en morse)
const CODE = '.-.....-.'

export function pylone(terminer) {
  // Nuit dans le désert, bourdonnement et grésillement des lampadaires
  ambiance({ foret: 0.5, bourdonnement: 0.15, neon: 0.25 })
  prechargerSons('bouton-court', 'bouton-long', 'gresillement')
  let saisie = ''
  let premiereVisite = true

  const desert = {
    nom: 'Pylône - Le désert',
    video: 'video/pylone.mp4',
    zones: [
      // Le boîtier sur le pylône de gauche
      { nom: 'Boîtier', x: 19, y: 63, largeur: 6.5, hauteur: 11, action: () => afficherRooms([boitier]) },
    ],
    preparer() {
      if (premiereVisite) {
        premiereVisite = false
        afficherMessage('Au loin, une lumière essaie de dire quelque chose.')
      }
    },
  }

  // Positions en % mesurées sur boitier.png (1920 × 1080)
  const boitier = {
    nom: 'Pylône - Le boîtier',
    image: 'img/boitier.png',
    zones: [
      { nom: '•', x: 34, y: 57, largeur: 9.8, hauteur: 17.6, action: (e) => appuyer('.', e) },
      { nom: '—', x: 53.8, y: 56.4, largeur: 9.4, hauteur: 17, action: (e) => appuyer('-', e) },
    ],
    fleches: { gauche: () => afficherRooms([desert]) },
    preparer(room) {
      const ecran = document.createElement('p')
      ecran.id = 'ecran-morse'
      ecran.className =
        'pointer-events-none flex items-center justify-center font-mono text-[3cqw] font-bold tracking-[0.3em] text-amber-200 [text-shadow:0_0_1cqw_rgb(253_186_116/0.9)]'
      placer(ecran, { x: 32.2, y: 22.8, largeur: 32.2, hauteur: 28 })
      room.append(ecran)
      afficherSaisie()
    },
  }

  // Montre les signes déjà tapés, et des _ pour ceux qui manquent
  function afficherSaisie() {
    const ecran = document.querySelector('#ecran-morse')
    if (!ecran) return
    ecran.textContent = saisie
      .padEnd(CODE.length, '_')
      .replaceAll('.', '•')
      .replaceAll('-', '—')
  }

  function appuyer(signe, event) {
    // Le bouton s'illumine un instant (la zone cliquable elle-même est invisible)
    const bouton = event.currentTarget
    const halo = document.createElement('div')
    halo.className = 'pointer-events-none absolute bg-white/40 shadow-[0_0_2cqw_0.5cqw_rgb(255_255_255/0.5)]'
    Object.assign(halo.style, {
      left: bouton.style.left,
      top: bouton.style.top,
      width: bouton.style.width,
      height: bouton.style.height,
    })
    bouton.after(halo)
    gsap.to(halo, { opacity: 0, duration: 0.35, onComplete: () => halo.remove() })

    jouerSon(signe === '.' ? 'bouton-court' : 'bouton-long')
    saisie += signe
    afficherSaisie()
    if (saisie.length < CODE.length) return

    if (saisie === CODE) {
      reussir("R, Ê, V, E. Le courant revient, le désert s'efface.", terminer)
    } else {
      saisie = ''
      jouerSon('gresillement', 0.7)
      gsap.fromTo('#ecran-morse', { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' })
      afficherSaisie()
      afficherMessage('Signal refusé. Regarde mieux la lumière.')
    }
  }

  afficherRooms([desert], 0, 'Le désert des pylônes')
}
