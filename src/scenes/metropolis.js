import gsap from 'gsap'
import { afficherMessage, afficherRooms, reussir } from '../engine/scenes.js'
import { ambiance, bruitage } from '../engine/son.js'

const QUESTION = "Mot... Homme enterré ?"
const MOTS = ['Ombre', 'Présence', 'Flou', 'Murmure', 'Silence', 'Reflet', 'Écho', 'Cendre', 'Cauchemar', 'Oubli']
const BON_ETAGE = 6
const TEXTE_ARRIVEE = 'Cet endroit me terrifie… Je devrais aller voir cette lumière qui clignote.'
const TEXTE_PAPIER = 'On dirait une bombe de peinture noire... Il y avait des graffitis sur le parking...'
const texteArbre = mot => `« ${mot}. »`
const TEXTE_PANNEAU = 'Cette chose me fixe sans bouger...'
const INDICE = '« Retourne dans la rue. Regarde de plus près le panneau P et compte. »'

// Étage, centre (x, y) et largeur en pixels sur elevator_buttons.webp (2560 × 1440).
const ETAGES = [
  [24, 1074, 291], [25, 1250, 294], [26, 1412, 304], [27, 1561, 303],
  [20, 1089, 369], [21, 1265, 379], [22, 1425, 396], [23, 1570, 398],
  [16, 1097, 443], [17, 1271, 461], [18, 1429, 486], [19, 1574, 492],
  [11, 1098, 513], [12, 1267, 536], [14, 1423, 568], [15, 1570, 579],
  [7, 1092, 583], [8, 1256, 611], [9, 1411, 646], [10, 1562, 660],
  ['3M', 1164, 663], [5, 1319, 700], [6, 1472, 731],
  [3, 1140, 733, 190], [4, 1467, 796, 194],
  ['Lobby', 1129, 798, 182], [2, 1455, 856, 194],
  ['A', 1206, 878], ['B', 1356, 908], ['C', 1128, 933],
  ['D', 1275, 957], ['E', 1429, 978],
]

// Garder l’historique des tirages entre les parties, indépendamment de l’inventaire.
let historique = []
function tirerMot() {
  const cle = 'metropolis-mots'
  try {
    const sauvegarde = JSON.parse(localStorage.getItem(cle))
    if (Array.isArray(sauvegarde)) historique = sauvegarde.filter(mot => MOTS.includes(mot))
  } catch { /* Le tirage fonctionne aussi sans stockage. */ }

  let choix = MOTS.filter(mot => !historique.includes(mot))
  if (!choix.length) {
    choix = MOTS.filter(mot => mot !== historique.at(-1))
    historique = []
  }
  const mot = choix[Math.floor(Math.random() * choix.length)]
  historique.push(mot)
  try {
    localStorage.setItem(cle, JSON.stringify(historique))
  } catch { /* Conserver l’historique en mémoire. */ }
  return mot
}

export function metropolis(terminer) {
  // Vent dans la rue, et des murmures tant que la créature garde l'ascenseur
  ambiance('metropolis')
  const mot = tirerMot()
  let passageLibre = false
  // Conserver la position du faisceau entre les vues.
  let x = 50
  let y = 25
  function ajouterObscurite(room, effet) {
    const voile = document.createElement('div')
    voile.className = 'obscurite-metropolis pointer-events-none absolute inset-0'
    room.append(voile)

    function eclairer() {
      voile.style.background = `radial-gradient(circle 7cqw at ${x}% ${y}%, transparent 20%, rgb(0 0 0 / 0.99))`
    }

    function suivrePointeur(event) {
      const cadre = room.getBoundingClientRect()
      x = 100 * (event.clientX - cadre.left) / cadre.width
      y = 100 * (event.clientY - cadre.top) / cadre.height
      eclairer()
    }

    eclairer()
    room.addEventListener('pointermove', suivrePointeur)
    room.addEventListener('pointerdown', suivrePointeur)
    if (effet) voile.classList.add(effet)
  }

  function eclairerDecor(room, effet) {
    ajouterObscurite(room)
    const fond = room.querySelector('img')
    if (!fond) return
    const lumiere = fond.cloneNode()
    lumiere.classList.add(effet, 'pointer-events-none')
    room.append(lumiere)
  }

  let premiereVisite = true
  const retourRue = () => afficherRooms([rue])
  const rue = {
    nom: 'Metropolis - Rue',
    image: 'img/metropolis/street.webp',
    preparer(room) {
      ajouterObscurite(room)
      const halo = document.createElement('div')
      halo.className = 'lampadaire-metropolis pointer-events-none absolute'
      room.append(halo)
      if (premiereVisite) {
        premiereVisite = false
        afficherMessage(TEXTE_ARRIVEE)
      }
    },
    fleches: { gauche: () => afficherRooms([parking]) },
    zones: [
      {
        nom: 'Panneau P',
        x: 44, y: 52, largeur: 3.5, hauteur: 7,
        action: () => afficherRooms([panneau]),
      },
      {
        nom: 'Entrée du bâtiment',
        x: 81, y: 57, largeur: 7.3, hauteur: 20,
        action: () => afficherRooms([ascenseur]),
      },
    ],
  }

  const parking = {
    nom: 'Metropolis - Parking',
    image: 'img/metropolis/parking.webp',
    zones: [{
      nom: 'Ombre au pied de l’arbre',
      x: 65, y: 77, largeur: 5.5, hauteur: 16,
      action: () => afficherMessage(texteArbre(mot)),
    }],
    preparer: ajouterObscurite,
    fleches: { droite: retourRue },
  }

  function lirePapier(event) {
    const dialogue = document.createElement('dialog')
    dialogue.className = 'm-auto bg-transparent backdrop:bg-black/75'
    dialogue.setAttribute('aria-label', 'Papier trouvé sous le panneau P')

    const papier = document.createElement('img')
    papier.src = 'img/metropolis/paper.webp'
    papier.alt = 'Une bombe de peinture entourée de points d’interrogation'
    papier.className = 'size-[min(94vw,92dvh)] object-contain'

    const fermer = document.createElement('button')
    fermer.className = 'absolute right-0 top-0 size-10 cursor-pointer rounded-full border border-white/50 bg-black/80 text-2xl text-white hover:bg-stone-800'
    fermer.setAttribute('aria-label', 'Fermer le papier')
    fermer.textContent = '×'
    fermer.addEventListener('click', () => dialogue.close())
    dialogue.addEventListener('close', () => {
      dialogue.remove()
      afficherMessage(TEXTE_PAPIER)
    })
    dialogue.append(papier, fermer)
    event.currentTarget.parentElement.append(dialogue)
    dialogue.showModal()
  }

  let premiereVisitePanneau = true
  const panneau = {
    nom: 'Metropolis - Panneau de parking',
    image: 'img/metropolis/parking_sign.webp',
    zones: [
      {
        nom: 'Papier sous le panneau P',
        x: 45.7, y: 68.5, largeur: 8, hauteur: 5,
        action: lirePapier,
      },
      {
        nom: 'Silhouette au loin',
        x: 71.2, y: 58, largeur: 3.8, hauteur: 6.5,
        action: () => afficherMessage(TEXTE_PANNEAU),
      },
    ],
    preparer(room) {
      ajouterObscurite(room)
      if (premiereVisitePanneau) {
        premiereVisitePanneau = false
        afficherMessage("On dirait qu'il y a quelque chose d'accroché derrière le panneau...")
      }
    },
    fleches: { gauche: retourRue },
  }

  function dissoudre(creature) {
    return creature.animate([
      { opacity: 1, filter: 'blur(0)', transform: 'translateY(0)' },
      { opacity: 0, filter: 'blur(2cqw)', transform: 'translateY(-12%)' },
    ], { duration: 1500, easing: 'ease-in', fill: 'forwards' })
  }

  function preparerAscenseur(room) {
    ajouterObscurite(room, 'lumiere-ascenseur')
    if (passageLibre) return

    const monstre = document.createElement('img')
    monstre.src = 'img/metropolis/monster.webp'
    monstre.alt = 'Une créature bloque les portes de l’ascenseur'
    monstre.className = 'pointer-events-none absolute top-0 left-1/2 h-[81%] -translate-x-1/2'

    const dialogue = document.createElement('form')
    dialogue.className = 'absolute bottom-[2%] left-1/2 w-[66%] -translate-x-1/2 bg-black/90 p-[1cqw] text-center text-[1.4cqw] text-stone-200'
    dialogue.innerHTML = `
      <label for="reponse-monstre" class="block font-serif"></label>
      <div class="mt-[0.6cqw] flex justify-center gap-[0.6cqw]">
        <input id="reponse-monstre" autocomplete="off" placeholder="Ta réponse…"
          class="w-[24cqw] border-b border-white/50 px-2 py-1">
        <button class="cursor-pointer border border-white/40 px-3 hover:bg-white/15">Répondre</button>
      </div>`
    dialogue.querySelector('label').textContent = QUESTION
    const champ = dialogue.querySelector('input')
    // La torche révèle la créature, le dialogue reste toujours lisible.
    room.querySelector('.obscurite-metropolis').before(monstre)
    room.append(dialogue)

    const normaliser = texte => texte.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    let evaporation
    dialogue.addEventListener('submit', (event) => {
      event.preventDefault()
      if (!champ.value.trim() || evaporation) return
      if (normaliser(champ.value) !== normaliser(mot)) {
        champ.select()
        champ.animate(
          [{ borderBottomColor: '#ff4545' }, { borderBottomColor: 'rgb(255 255 255 / 0.5)' }],
          { duration: 700, easing: 'ease-in' },
        )
        return
      }

      dialogue.remove()
      room.inert = true
      evaporation = dissoudre(monstre)
      ambiance('metropolis-libre') // les murmures s'éteignent avec la créature
      evaporation.onfinish = () => {
        monstre.remove()
        passageLibre = true
        room.inert = false
      }
    })
    return () => evaporation?.cancel()
  }

  const ascenseur = {
    nom: 'Metropolis - Ascenseur',
    image: 'img/metropolis/elevator.webp',
    preparer: preparerAscenseur,
    fleches: { gauche: retourRue },
    zones: [{
      nom: 'Portes de l’ascenseur',
      x: 35, y: 11, largeur: 30, hauteur: 73,
      action: () => {
        if (passageLibre) afficherRooms([boutons])
        else document.querySelector('#reponse-monstre')?.focus()
      },
    }],
  }

  function preparerBoutons(room) {
    const corps = document.createElement('img')
    corps.src = 'img/metropolis/monster_elevator_headless.webp'
    corps.alt = 'Une créature encadre le panneau de l’ascenseur'
    corps.className = 'pointer-events-none absolute inset-0 h-full w-full'

    // Pose de référence sur le décor 2560 × 1440. La tête pivote sur son centre.
    const tete = document.createElement('img')
    tete.src = 'img/metropolis/monster_head.webp'
    tete.alt = ''
    tete.className = 'pointer-events-none absolute left-[80.6%] top-[45.3%] w-[25.04%] -translate-x-1/2 -translate-y-1/2'
    tete.style.transform = 'rotate(-124.4deg)'
    eclairerDecor(room, 'lumiere-boutons')
    const creature = document.createElement('div')
    creature.className = 'pointer-events-none absolute inset-0'
    creature.append(corps, tete)
    room.append(creature)

    const grosPlan = document.createElement('div')
    grosPlan.className = 'pointer-events-none absolute inset-0 z-10 grid place-items-center overflow-hidden bg-black invisible'
    const visage = document.createElement('img')
    visage.src = 'img/metropolis/monster_jumpscare.webp'
    visage.alt = ''
    visage.className = 'absolute h-full'
    grosPlan.append(visage)
    room.append(grosPlan)

    let attaque
    function choisirEtage(etage) {
      if (room.inert) return
      room.inert = true
      document.querySelector('#message')?.remove()
      if (etage === BON_ETAGE) {
        reussir("Ce lieu obscur s'efface.", terminer)
        return
      }

      const reduire = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      attaque = gsap.timeline({
        onComplete() {
          room.inert = false
          afficherMessage(INDICE)
        },
      })
      // La tête se redresse, fixe le joueur, puis le visage surgit.
      attaque
        .to(tete, { rotation: 0, duration: reduire ? 0 : 0.8, ease: 'power2.inOut' })
        .set(grosPlan, { visibility: 'visible' }, '+=0.3')
        .call(() => bruitage('jumpscare'))
        .fromTo(visage,
          { scale: reduire ? 1.4 : 0.55, xPercent: reduire ? 0 : 72 },
          { scale: reduire ? 1.4 : 1.95, xPercent: 0, duration: 0.16, ease: 'power3.out' })
        .set(tete, { rotation: -124.4 })
        .set(grosPlan, { visibility: 'hidden' }, '+=0.75')
    }

    for (const [etage, cx, cy, largeur = 66] of ETAGES) {
      const touche = document.createElement('button')
      touche.className = 'touche-etage'
      touche.setAttribute('aria-label', `Étage ${etage}`)
      touche.style.left = `${100 * cx / 2560}%`
      touche.style.top = `${100 * cy / 1440}%`
      touche.style.width = `${100 * largeur / 2560}%`
      if (largeur > 100) {
        touche.style.height = '3%'
        touche.style.rotate = etage === 3 || etage === 'Lobby' ? '8deg' : '5deg'
      }
      touche.addEventListener('click', () => choisirEtage(etage))
      room.append(touche)
    }
    return () => attaque?.kill()
  }

  const boutons = {
    nom: 'Metropolis - Boutons de l’ascenseur',
    image: 'img/metropolis/elevator_buttons.webp',
    preparer: preparerBoutons,
    fleches: { gauche: () => afficherRooms([ascenseur]) },
  }

  afficherRooms([rue], 0, 'Metropolis')
}
