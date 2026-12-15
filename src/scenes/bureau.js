import gsap from 'gsap'
import { afficherRooms, afficherMessage, placer, reussir } from '../engine/scenes.js'

// Mécanique : les 8 écrans du mur sont en NO SIGNAL. Le joueur fouille le terminal
// (ls, cd, cat) ; chaque bonne étape rallume un écran. Au bout du chemin, mdp.txt
// donne le code de la porte de droite.
// Solution : ls, cd cameras, ls, cd archives, ls, cd 2h47, ls, cat mdp.txt,
// puis taper le mot de passe sur la porte.

// ---------------------------------------------------------------------------
// Réglages faciles à modifier
// ---------------------------------------------------------------------------

const MOT_DE_PASSE = 'INSOMNIE'
const DOSSIER_DEPART = '/home/gardien'

// Système de fichiers : un dossier est un objet, un fichier est une chaîne (son contenu)
const FICHIERS = {
  home: {
    gardien: {
      'notes.txt': 'Ils sont dans les caméras.',
      cameras: {
        cam01: { 'flux.log': 'Couloir B. Rien à signaler.' },
        cam02: { 'flux.log': 'Parking. Rien à signaler.' },
        cam03: { 'flux.log': 'Escalier. Quelque chose a bougé. Puis plus rien.' },
        cam04: { 'flux.log': 'Signal perdu à 2h47.' },
        archives: {
          '2h47': {
            'mdp.txt': `Porte de sortie : ${MOT_DE_PASSE}`,
          },
        },
      },
    },
  },
}

// Chemin idéal, une étape par écran. Une étape est validée quand le joueur tape
// la bonne commande ("commande") sur le bon chemin ("chemin" = dossier listé,
// dossier d'arrivée du cd, ou fichier lu).
const ETAPES = [
  { commande: 'ls', chemin: '/home/gardien' },
  { commande: 'cd', chemin: '/home/gardien/cameras' },
  { commande: 'ls', chemin: '/home/gardien/cameras' },
  { commande: 'cd', chemin: '/home/gardien/cameras/archives' },
  { commande: 'ls', chemin: '/home/gardien/cameras/archives' },
  { commande: 'cd', chemin: '/home/gardien/cameras/archives/2h47' },
  { commande: 'ls', chemin: '/home/gardien/cameras/archives/2h47' },
  { commande: 'cat', chemin: '/home/gardien/cameras/archives/2h47/mdp.txt' },
]

// Écran allumé par chaque étape : ORDRE_ALLUMAGE[0] = écran de la 1re étape, etc.
// Numéros des écrans : 1 2 3 4 en haut, 5 6 7 8 en bas (de gauche à droite).
const ORDRE_ALLUMAGE = [1, 2, 3, 4, 5, 6, 7, 8]

// ---------------------------------------------------------------------------
// Positions mesurées sur bureaux.png (2560 × 1440 px, donc pile en 16:9 comme la room)
// ---------------------------------------------------------------------------

const LARGEUR_IMAGE = 2560
const HAUTEUR_IMAGE = 1440

// Les 4 coins de chaque écran en pixels : haut-gauche, haut-droite, bas-droite, bas-gauche.
// Les écrans des bords sont un peu de biais, d'où des coins qui ne sont pas alignés.
const ECRANS = [
  [[446, 138], [838, 163], [838, 400], [445, 377]],
  [[858, 177], [1272, 177], [1272, 400], [858, 400]],
  [[1290, 177], [1703, 177], [1703, 400], [1290, 400]],
  [[1722, 168], [2119, 117], [2117, 377], [1722, 398]],
  [[446, 406], [838, 421], [838, 650], [445, 655]],
  [[858, 422], [1272, 422], [1272, 649], [858, 649]],
  [[1290, 422], [1703, 422], [1703, 650], [1290, 650]],
  [[1724, 430], [2117, 407], [2117, 652], [1724, 650]],
]

// Écran vert du terminal et porte de droite, en % de la room
const TERMINAL = { x: 41.3, y: 48.6, largeur: 17.5, hauteur: 16.9 }
const PORTE = { x: 93.6, y: 9, largeur: 6.4, hauteur: 80 }

// Transforme 4 coins en pixels en une position en % + un clip-path qui suit la forme de l'écran
function zoneEcran(coins) {
  const xs = coins.map(([x]) => x)
  const ys = coins.map(([, y]) => y)
  const gauche = Math.min(...xs)
  const haut = Math.min(...ys)
  const largeur = Math.max(...xs) - gauche
  const hauteur = Math.max(...ys) - haut
  const points = coins
    .map(([x, y]) => `${((x - gauche) / largeur) * 100}% ${((y - haut) / hauteur) * 100}%`)
    .join(', ')
  return {
    x: (gauche / LARGEUR_IMAGE) * 100,
    y: (haut / HAUTEUR_IMAGE) * 100,
    largeur: (largeur / LARGEUR_IMAGE) * 100,
    hauteur: (hauteur / HAUTEUR_IMAGE) * 100,
    clip: `polygon(${points})`,
  }
}

// ---------------------------------------------------------------------------
// Le cauchemar
// ---------------------------------------------------------------------------

export function bureau(terminer) {
  let dossier = DOSSIER_DEPART // dossier courant du terminal
  let avancement = 0 // nombre d'étapes de ETAPES validées
  let lignes = [] // tout ce qui est affiché dans le terminal
  let historique = [] // commandes tapées, pour la flèche du haut
  let ecrans = [] // { brouillage, flash, allume } pour chaque écran du mur

  // Éléments créés dans preparer()
  let mini = null // aperçu du terminal dans l'écran vert
  let fenetre = null // terminal en grand (modale)
  let sortie = null // zone de texte de la modale
  let saisie = null // champ de commande de la modale
  let invite = null // "gardien@poste:~$" devant le champ
  let porte = null // modale du code de la porte

  const poste = {
    nom: 'Bureau - Poste de surveillance',
    image: 'img/bureaux.png',
    zones: [
      { nom: 'Terminal', ...TERMINAL, action: ouvrirTerminal },
      { nom: 'Porte', ...PORTE, action: ouvrirPorte },
    ],
    preparer(room) {
      ecrans = ECRANS.map((coins) => creerEcran(room, zoneEcran(coins)))
      creerMiniTerminal(room)
      creerFenetreTerminal(room)
      creerPorte(room)

      afficher('Poste de surveillance - session gardien', "Tape 'help' pour l'aide.", '')
      afficherMessage('Plus aucun signal. Le terminal du bureau est encore allumé.')
      document.addEventListener('keydown', echap)
      return () => document.removeEventListener('keydown', echap)
    },
  }

  // --- Écrans du mur ------------------------------------------------------

  // Un écran = un cadre découpé à la forme de l'écran, avec le brouillage NO SIGNAL
  // et un voile blanc pour le flash. On cache le brouillage pour voir l'image du PNG.
  function creerEcran(room, zone) {
    const cadre = placer(document.createElement('div'), zone)
    cadre.className = 'pointer-events-none overflow-hidden'
    cadre.style.clipPath = zone.clip

    const brouillage = document.createElement('div')
    brouillage.className = 'no-signal absolute inset-0'
    brouillage.innerHTML = '<span>NO SIGNAL</span>'

    const flash = document.createElement('div')
    flash.className = 'absolute inset-0 bg-white opacity-0'

    cadre.append(brouillage, flash)
    room.append(cadre)
    return { brouillage, flash, allume: false }
  }

  // Allume ou éteint un écran (numéro de 1 à 8), avec un flash blanc rapide
  function changerEcran(numero, allume) {
    const ecran = ecrans[numero - 1]
    if (!ecran || ecran.allume === allume) return
    ecran.allume = allume
    gsap.fromTo(ecran.flash, { opacity: 0.9 }, { opacity: 0, duration: 0.35, ease: 'power2.out' })
    gsap.to(ecran.brouillage, { opacity: allume ? 0 : 1, duration: 0.1 })
  }

  // Met les écrans d'accord avec l'avancement : les "avancement" premiers sont allumés
  function majEcrans() {
    ORDRE_ALLUMAGE.forEach((numero, i) => changerEcran(numero, i < avancement))
  }

  // --- Système de fichiers -------------------------------------------------

  // Transforme un chemin tapé ("..", "cameras/archives", "/home", "~") en chemin absolu
  function resoudre(chemin = '') {
    const morceaux = chemin.startsWith('/') ? [] : dossier.split('/').filter(Boolean)
    for (const nom of chemin.split('/')) {
      if (nom === '' || nom === '.') continue
      if (nom === '~') morceaux.splice(0, morceaux.length, ...DOSSIER_DEPART.split('/').filter(Boolean))
      else if (nom === '..') morceaux.pop()
      else morceaux.push(nom)
    }
    return '/' + morceaux.join('/')
  }

  // Renvoie ce qu'il y a à un chemin absolu : un objet (dossier), une chaîne (fichier) ou undefined
  function trouver(chemin) {
    let element = FICHIERS
    for (const nom of chemin.split('/').filter(Boolean)) {
      if (typeof element !== 'object' || !Object.hasOwn(element, nom)) return undefined
      element = element[nom]
    }
    return element
  }

  // --- Commandes ------------------------------------------------------------

  // Chaque commande reçoit son argument et renvoie le chemin sur lequel elle a agi
  // (pour vérifier les étapes), ou rien si elle a échoué.
  const COMMANDES = {
    help() {
      afficher(
        'Commandes disponibles :',
        '  ls [dossier]     liste le contenu du dossier',
        '  cd <dossier>     entre dans un dossier (cd .. pour remonter)',
        '  cat <fichier>    affiche le contenu d’un fichier',
        '  help             affiche cette aide',
        'Flèche du haut : commandes précédentes.',
      )
    },

    ls(argument) {
      const chemin = resoudre(argument)
      const element = trouver(chemin)
      if (element === undefined) return afficher(`ls: ${argument}: aucun fichier ou dossier de ce nom`)
      if (typeof element === 'string') {
        afficher(argument) // ls sur un fichier affiche juste son nom
        return chemin
      }
      // Les dossiers finissent par "/" pour les distinguer des fichiers
      const noms = Object.entries(element).map(([nom, contenu]) =>
        typeof contenu === 'object' ? `${nom}/` : nom,
      )
      afficher(noms.join('   ') || '(vide)')
      return chemin
    },

    cd(argument = '~') {
      const chemin = resoudre(argument)
      const element = trouver(chemin)
      if (element === undefined) return afficher(`cd: ${argument}: aucun fichier ou dossier de ce nom`)
      if (typeof element === 'string') return afficher(`cd: ${argument}: n'est pas un dossier`)
      dossier = chemin
      return chemin
    },

    cat(argument) {
      if (!argument) return afficher('cat: il manque le nom du fichier')
      const chemin = resoudre(argument)
      const element = trouver(chemin)
      if (element === undefined) return afficher(`cat: ${argument}: aucun fichier ou dossier de ce nom`)
      if (typeof element === 'object') return afficher(`cat: ${argument}: est un dossier`)
      afficher(element)
      return chemin
    },
  }

  function executer(texte) {
    afficher(`${invitation()} ${texte}`)
    const [nom, argument] = texte.trim().split(/\s+/)
    if (!nom) return

    historique.push(texte)
    if (!Object.hasOwn(COMMANDES, nom)) {
      afficher(`${nom}: command not found`)
      return
    }

    const chemin = COMMANDES[nom](argument)

    // Bonne commande au bon endroit : étape suivante validée
    const etape = ETAPES[avancement]
    if (etape && chemin && nom === etape.commande && chemin === etape.chemin) avancement++

    // Après un cd, on perd les étapes qui menaient plus loin que le dossier courant.
    // Ex. : "cd .." depuis 2h47 annule "cd 2h47" et "ls" dans 2h47, leurs écrans s'éteignent.
    if (nom === 'cd') {
      let gardees = 0
      while (gardees < avancement && estDansOuEgal(dossier, ETAPES[gardees].chemin)) gardees++
      avancement = gardees
    }

    majEcrans()
    if (avancement === ETAPES.length && nom === 'cat') {
      afficher('', 'Tous les écrans sont allumés. Quelque chose vous regarde.')
    }
  }

  // true si "chemin" est "dossierParent" ou un de ses sous-dossiers.
  // Pour un fichier (étape "cat"), on regarde le dossier qui le contient.
  function estDansOuEgal(chemin, dossierParent) {
    if (typeof trouver(dossierParent) === 'string') dossierParent = resoudre(dossierParent + '/..')
    return chemin === dossierParent || chemin.startsWith(dossierParent + '/')
  }

  // --- Affichage du terminal -----------------------------------------------

  function invitation() {
    const court = dossier.replace(DOSSIER_DEPART, '~')
    return `gardien@poste:${court}$`
  }

  // Ajoute des lignes dans le terminal (mini et grand)
  function afficher(...nouvelles) {
    lignes.push(...nouvelles)
    if (sortie) {
      sortie.textContent = lignes.join('\n')
      sortie.scrollTop = sortie.scrollHeight
    }
    if (invite) invite.textContent = invitation()
    // L'écran vert ne montre que les dernières lignes
    if (mini) mini.textContent = [...lignes.slice(-6), `${invitation()} █`].join('\n')
  }

  function creerMiniTerminal(room) {
    mini = placer(document.createElement('pre'), TERMINAL)
    mini.className =
      'ecran-crt pointer-events-none overflow-hidden p-[0.5cqw] font-mono text-[0.75cqw] leading-tight whitespace-pre-wrap'
    room.append(mini)
  }

  function creerFenetreTerminal(room) {
    fenetre = document.createElement('div')
    fenetre.className = 'absolute inset-0 z-20 hidden place-items-center bg-black/70'
    fenetre.addEventListener('click', (e) => {
      if (e.target === fenetre) fermer(fenetre) // clic à côté = fermer
    })

    fenetre.innerHTML = `
      <div class="ecran-crt flex h-[36cqw] w-[62cqw] flex-col rounded-md border border-green-900 font-mono text-[1.1cqw] shadow-[0_0_4cqw_rgb(34_197_94/0.25)]">
        <div class="flex items-center justify-between border-b border-green-900 px-[1cqw] py-[0.4cqw] text-[0.9cqw] text-green-600">
          <span>gardien@poste — terminal</span>
          <button data-fermer class="cursor-pointer px-[0.5cqw] hover:text-green-300" title="Fermer (Échap)">✕</button>
        </div>
        <pre data-sortie class="flex-1 overflow-y-auto px-[1cqw] pt-[0.8cqw] leading-snug whitespace-pre-wrap"></pre>
        <label class="flex gap-[0.6cqw] px-[1cqw] pb-[0.8cqw]">
          <span data-invite class="whitespace-nowrap"></span>
          <input data-saisie class="flex-1 bg-transparent text-inherit caret-green-300 outline-none"
            autocomplete="off" autocapitalize="off" spellcheck="false" />
        </label>
      </div>`

    sortie = fenetre.querySelector('[data-sortie]')
    saisie = fenetre.querySelector('[data-saisie]')
    invite = fenetre.querySelector('[data-invite]')
    fenetre.querySelector('[data-fermer]').addEventListener('click', () => fermer(fenetre))
    // Un clic n'importe où dans la fenêtre remet le curseur dans le champ
    sortie.addEventListener('click', () => saisie.focus())

    let position = 0 // position dans l'historique (flèche haut / bas)
    saisie.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        executer(saisie.value)
        saisie.value = ''
        position = historique.length
      } else if (e.key === 'ArrowUp' && historique.length > 0) {
        e.preventDefault() // sinon le curseur part au début du texte
        position = Math.max(0, position - 1)
        saisie.value = historique[position]
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        position = Math.min(historique.length, position + 1)
        saisie.value = historique[position] ?? ''
      }
    })

    room.append(fenetre)
  }

  function ouvrirTerminal() {
    ouvrir(fenetre)
    afficher() // rafraîchit le texte de la grande fenêtre
    saisie.focus()
  }

  // --- Porte à code --------------------------------------------------------

  function creerPorte(room) {
    porte = document.createElement('div')
    porte.className = 'absolute inset-0 z-20 hidden place-items-center bg-black/70'
    porte.addEventListener('click', (e) => {
      if (e.target === porte) fermer(porte)
    })

    porte.innerHTML = `
      <form data-boitier class="flex w-[30cqw] flex-col gap-[1.2cqw] rounded-md border border-white/30 bg-neutral-950 p-[2cqw] font-mono text-[1.2cqw]">
        <p class="tracking-widest text-white/70">PORTE VERROUILLÉE</p>
        <input data-code class="border border-white/30 bg-black px-[1cqw] py-[0.6cqw] tracking-[0.3em] uppercase outline-none focus:border-white/70"
          placeholder="MOT DE PASSE" autocomplete="off" spellcheck="false" />
        <button class="cursor-pointer border border-white/30 py-[0.6cqw] hover:bg-white/10">VALIDER</button>
      </form>`

    const boitier = porte.querySelector('[data-boitier]')
    const code = porte.querySelector('[data-code]')

    boitier.addEventListener('submit', (e) => {
      e.preventDefault() // pas de rechargement de la page
      if (code.value.trim().toUpperCase() === MOT_DE_PASSE) {
        fermer(porte)
        onSuccess()
      } else {
        refuser(boitier, code)
      }
    })

    room.append(porte)
  }

  function ouvrirPorte() {
    ouvrir(porte)
    porte.querySelector('[data-code]').focus()
  }

  // Mauvais code : le boîtier tremble et passe au rouge, puis le champ se vide
  function refuser(boitier, code) {
    gsap
      .timeline({ onComplete: () => (code.value = '') })
      .set(boitier, { borderColor: '#ef4444', color: '#ef4444' })
      .fromTo(boitier, { x: -12 }, { x: 12, duration: 0.06, repeat: 5, yoyo: true, ease: 'none' })
      .to(boitier, { x: 0, duration: 0.06 })
      .to(boitier, { borderColor: 'rgb(255 255 255 / 0.3)', color: '#fff', duration: 0.6 })
  }

  // Bon code : à brancher sur la suite. Pour l'instant, on termine le cauchemar.
  function onSuccess() {
    reussir('La porte cède. Derrière, les yeux se ferment un par un.', terminer)
  }

  // --- Ouverture / fermeture des modales -------------------------------------

  function ouvrir(modale) {
    modale.classList.replace('hidden', 'grid')
    gsap.fromTo(modale, { opacity: 0 }, { opacity: 1, duration: 0.2 })
  }

  function fermer(modale) {
    modale.classList.replace('grid', 'hidden')
  }

  function echap(e) {
    if (e.key !== 'Escape') return
    fermer(fenetre)
    fermer(porte)
  }

  afficherRooms([poste])
}
