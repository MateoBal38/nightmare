import gsap from 'gsap'
import { afficherRooms, afficherMessage, placer, reussir } from '../engine/scenes.js'
import { ambiance, bruitage } from '../engine/son.js'
import { ajouterItem, dessinerItem, possedeItem, retirerItem } from '../engine/inventory.js'
import { TEXTES, TEXTES_TERMINAL } from '../textes.js'

const T = TEXTES.bureau

// Mécanique : les 8 écrans du mur sont en NO SIGNAL. Le joueur fouille le terminal
// (ls, cd, cat) ; chaque bonne étape rallume un écran. Au bout du chemin, mdp.txt
// donne le code du boîtier électrique du mur de gauche (voyant rouge).
// Solution : ls, cd cameras, ls, cd archives, ls, cd 2h47, ls, cat mdp.txt,
// puis taper le mot de passe sur le boîtier à code du mur de gauche.

// ---------------------------------------------------------------------------
// Réglages faciles à modifier
// ---------------------------------------------------------------------------

const MOT_DE_PASSE = 'INSOMNIE'
const DOSSIER_DEPART = '/home/gardien'

// Système de fichiers : un dossier est un objet, un fichier est une chaîne (son contenu)
const FICHIERS = {
  home: {
    gardien: {
      'notes.txt': TEXTES_TERMINAL.fichiers.notes,
      cameras: {
        cam01: { 'flux.log': TEXTES_TERMINAL.fichiers.cam01 },
        cam02: { 'flux.log': TEXTES_TERMINAL.fichiers.cam02 },
        cam03: { 'flux.log': TEXTES_TERMINAL.fichiers.cam03 },
        cam04: { 'flux.log': TEXTES_TERMINAL.fichiers.cam04 },
        archives: {
          '2h47': {
            'mdp.txt': TEXTES_TERMINAL.fichiers.mdp(MOT_DE_PASSE),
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

// Texture de neige des écrans NO SIGNAL : 160 × 160 pixels gris au hasard, dessinés une fois
// dans un canvas (bien plus léger à afficher qu'un filtre SVG de bruit)
function creerBruit() {
  const toile = document.createElement('canvas')
  toile.width = toile.height = 160
  const contexte = toile.getContext('2d')
  const pixels = contexte.createImageData(160, 160)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gris = Math.random() * 255
    pixels.data.set([gris, gris, gris, 255], i)
  }
  contexte.putImageData(pixels, 0, 0)
  document.documentElement.style.setProperty('--bruit', `url(${toile.toDataURL()})`)
}
creerBruit()

// ---------------------------------------------------------------------------
// Positions mesurées sur bureaux.webp (2560 × 1440 px, donc pile en 16:9 comme la room)
// ---------------------------------------------------------------------------

const LARGEUR_IMAGE = 2560
const HAUTEUR_IMAGE = 1440

// Les 4 coins de chaque écran en pixels : haut-gauche, haut-droite, bas-droite, bas-gauche.
// Les écrans des bords sont tournés vers le bureau : ils sont vus en perspective,
// d'où des coins qui ne sont pas alignés (mesurés là où commence la neige de l'image).
const ECRANS = [
  [[447, 136], [835, 180], [838, 404], [443, 377]],
  [[858, 177], [1272, 177], [1272, 400], [858, 400]],
  [[1290, 177], [1703, 177], [1703, 400], [1290, 400]],
  [[1724, 179], [2115, 130], [2116, 375], [1720, 402]],
  [[445, 408], [836, 428], [837, 654], [446, 657]],
  [[858, 422], [1272, 422], [1272, 649], [858, 649]],
  [[1290, 422], [1703, 422], [1703, 650], [1290, 650]],
  [[1724, 428], [2115, 405], [2114, 656], [1723, 654]],
]

// Écran vert du terminal et boîtier électrique du mur de gauche, en % de la room
const TERMINAL = { x: 41.3, y: 48.6, largeur: 17.5, hauteur: 16.9 }
const BOITIER = { x: 9, y: 37.3, largeur: 3.3, hauteur: 6.1 }

// Taille "à plat" d'un écran : la moyenne de ses côtés opposés
function tailleEcran([hg, hd, bd, bg]) {
  const distance = ([x1, y1], [x2, y2]) => Math.hypot(x2 - x1, y2 - y1)
  return {
    largeur: (distance(hg, hd) + distance(bg, bd)) / 2,
    hauteur: (distance(hg, bg) + distance(hd, bd)) / 2,
  }
}

// Perspective : calcule la transformation CSS (matrix3d) qui envoie un rectangle
// largeur × hauteur sur les 4 coins de l'écran. C'est une homographie : on résout
// le système de 8 équations (2 par coin) par la méthode de Gauss.
function perspective(coins, largeur, hauteur) {
  const depart = [[0, 0], [largeur, 0], [largeur, hauteur], [0, hauteur]]
  const lignes = []
  depart.forEach(([x, y], i) => {
    const [u, v] = coins[i]
    lignes.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u])
    lignes.push([0, 0, 0, x, y, 1, -v * x, -v * y, v])
  })
  for (let col = 0; col < 8; col++) {
    // Pivot : la ligne avec la plus grande valeur dans cette colonne
    let pivot = col
    for (let l = col + 1; l < 8; l++) {
      if (Math.abs(lignes[l][col]) > Math.abs(lignes[pivot][col])) pivot = l
    }
    ;[lignes[col], lignes[pivot]] = [lignes[pivot], lignes[col]]
    for (let l = 0; l < 8; l++) {
      if (l === col) continue
      const facteur = lignes[l][col] / lignes[col][col]
      for (let c = col; c < 9; c++) lignes[l][c] -= facteur * lignes[col][c]
    }
  }
  const [a, b, c, d, e, f, g, h] = lignes.map((ligne, i) => ligne[8] / ligne[i])
  // matrix3d se lit colonne par colonne
  return `matrix3d(${[a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, 1].join(', ')})`
}

// ---------------------------------------------------------------------------
// Le cauchemar
// ---------------------------------------------------------------------------

export function bureau(terminer) {
  ambiance('bureau') // néons du poste de surveillance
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
  let clavier = null // modale de saisie du code du boîtier
  let voyant = null // voyant rouge du boîtier, éteint tant que mdp.txt n'a pas été lu
  let codeLu = false // devient vrai à la première lecture de mdp.txt (et le reste)

  let oeilVu = false
  let grognementJoue = false
  let cameraVue = false
  let cameraPosee = false
  let courant = false
  let premiereVisite = true

  function placerCamera(room, escalier) {
    const support = document.createElement('button')
    support.className = 'absolute w-[6.64%] -translate-x-1/2 -translate-y-1/2'
    support.style.cursor = escalier ? 'default' : 'pointer'
    support.style.left = escalier ? '41%' : '45.3%'
    support.style.top = escalier ? '12.5%' : '60%'
    const camera = dessinerItem('camera')
    camera.className = 'block w-full'
    camera.draggable = false
    camera.style.transform = escalier ? 'rotate(27deg) scaleX(-1)' : 'rotate(40deg)'
    support.append(camera)
    room.append(support)

    if (cameraPosee) {
      support.disabled = true
      return
    }
    support.setAttribute('aria-label', escalier ? 'Installer la caméra' : 'Ramasser la caméra')
    // Garder la surface cliquable, sans silhouette ni indice au survol.
    let zonePose
    if (escalier) {
      camera.style.visibility = 'hidden'
      // Étendre le clic jusqu'au boîtier mural sous la caméra sans déplacer l'image.
      zonePose = document.createElement('span')
      zonePose.className = 'absolute -inset-x-[55%] -top-[35%] -bottom-[125%]'
      support.append(zonePose)
    }
    support.addEventListener('click', () => {
      if (escalier) {
        if (!possedeItem('camera')) return
        retirerItem('camera')
        cameraPosee = true
        zonePose.remove()
        support.disabled = true
        camera.style.visibility = 'visible'
        afficherMessage(T.installation)
      } else {
        ajouterItem('camera')
        support.remove()
        afficherMessage(T.camera)
      }
      bruitage('clic')
    })
  }

  const retourPoste = () => afficherRooms([poste])
  const vueFenetre = {
    nom: 'Bureau - Fenêtre',
    image: 'img/bureau/window.png',
    preparer(room) {
      if (!oeilVu || cameraPosee || possedeItem('camera')) return
      placerCamera(room, false)
      if (!cameraVue) afficherMessage(T.cameraApparue)
      cameraVue = true
    },
    fleches: { gauche: retourPoste },
  }
  const escalier = {
    nom: 'Bureau - Escalier',
    image: 'img/bureau/staircase.png',
    preparer(room) {
      if (cameraPosee || (oeilVu && possedeItem('camera'))) placerCamera(room, true)
    },
    fleches: { gauche: () => afficherRooms([localElectrique]), droite: retourPoste },
  }
  const localElectrique = {
    nom: 'Bureau - Local électrique',
    get image() {
      return cameraPosee ? 'img/bureau/electric_room.png' : 'img/bureau/electric_room_eye.png'
    },
    fleches: {
      droite() {
        if (oeilVu && !grognementJoue) {
          grognementJoue = true
          bruitage('grognement')
        }
        afficherRooms([escalier])
      },
    },
    preparer(room) {
      const bouton = placer(document.createElement('button'), {
        x: 50.9, y: 54.8, largeur: 3.2, hauteur: 5.7,
      })
      bouton.className = 'rounded-full enabled:cursor-pointer enabled:hover:ring-2 enabled:hover:ring-white/60 disabled:bg-black/50'
      bouton.setAttribute('aria-label', 'Rétablir le courant')
      bouton.disabled = courant
      let refus
      bouton.addEventListener('click', () => {
        if (!cameraPosee) {
          if (refus?.playState === 'running') return
          afficherMessage(T.boutonBloque)
          refus = bouton.animate([
            { boxShadow: '0 0 0 0 transparent' },
            { boxShadow: '0 0 2cqw 0.8cqw #ff1717', backgroundColor: '#ff2525' },
            { boxShadow: '0 0 0 0 transparent' },
          ], { duration: 420, iterations: 2 })
          return
        }
        courant = true
        bouton.disabled = true
        bruitage('ecran-allume')
        afficherMessage(T.courant)
      })
      room.append(bouton)
      if (cameraPosee) return
      if (!oeilVu) afficherMessage(T.oeil)
      oeilVu = true
      // Coordonnées de l’iris sur le décor 16:9 réduit à 800 × 450.
      const oeil = { x: 591, y: 133, diametre: 64, course: 35 }
      const pupille = document.createElement('div')
      pupille.className = 'pointer-events-none absolute aspect-square rounded-full bg-black'
      pupille.style.left = (oeil.x - oeil.diametre / 2) / 800 * 100 + '%'
      pupille.style.top = (oeil.y - oeil.diametre / 2) / 450 * 100 + '%'
      pupille.style.width = oeil.diametre / 800 * 100 + '%'
      room.append(pupille)

      function suivre(event) {
        const cadre = room.getBoundingClientRect()
        const dx = (event.clientX - cadre.left) * 800 / cadre.width - oeil.x
        const dy = (event.clientY - cadre.top) * 450 / cadre.height - oeil.y
        // Déplacement progressif à proximité, limité au bord de l’iris.
        const facteur = 100 * oeil.course / (oeil.diametre * Math.hypot(dx, dy, 90))
        pupille.style.transform = `translate(${dx * facteur}%, ${dy * facteur}%)`
      }

      window.addEventListener('pointermove', suivre)
      return () => window.removeEventListener('pointermove', suivre)
    },
  }

  const poste = {
    nom: 'Bureau - Poste de surveillance',
    image: 'img/bureaux.webp',
    fleches: { gauche: () => afficherRooms([escalier]), droite: () => afficherRooms([vueFenetre]) },
    zones: [
      { nom: 'Terminal', ...TERMINAL, action: () => courant ? ouvrirTerminal() : afficherMessage(T.arrivee) },
      { nom: 'Boîtier', ...BOITIER, action: () => courant ? ouvrirClavier() : afficherMessage(T.arrivee) },
    ],
    preparer(room) {
      // Calque à la taille de l'image (en pixels de bureaux.webp), réduit à la taille de la room :
      // les coins des écrans restent ainsi justes quelle que soit la taille de la fenêtre.
      const calque = document.createElement('div')
      calque.className = 'pointer-events-none absolute top-0 left-0 origin-top-left'
      calque.style.width = `${LARGEUR_IMAGE}px`
      calque.style.height = `${HAUTEUR_IMAGE}px`
      room.append(calque)
      const redimensionner = new ResizeObserver(() => {
        calque.style.transform = `scale(${room.clientWidth / LARGEUR_IMAGE})`
      })
      redimensionner.observe(room)
      ecrans = ECRANS.map((coins) => creerEcran(calque, coins))
      if (!courant) {
        const noir = placer(document.createElement('div'), TERMINAL)
        noir.className = 'pointer-events-none bg-neutral-950'
        room.append(noir)
        if (premiereVisite) afficherMessage(T.arrivee)
        premiereVisite = false
        return () => redimensionner.disconnect()
      }
      // Restaurer le mur sans rejouer les flashs et les sons à chaque retour.
      for (const numero of ORDRE_ALLUMAGE.slice(0, avancement)) {
        const ecran = ecrans[numero - 1]
        ecran.allume = true
        ecran.brouillage.style.opacity = '0'
      }
      creerMiniTerminal(room)
      creerFenetreTerminal(room)
      creerClavier(room)
      creerVoyant(room)

      if (lignes.length === 0) {
        afficher(...TEXTES_TERMINAL.bienvenue)
      } else {
        afficher()
      }
      document.addEventListener('keydown', echap)
      document.addEventListener('pointerdown', clicAcote)
      return () => {
        document.removeEventListener('keydown', echap)
        document.removeEventListener('pointerdown', clicAcote)
        redimensionner.disconnect()
      }
    },
  }

  // --- Écrans du mur ------------------------------------------------------

  // Un écran = un rectangle déformé en perspective sur les 4 coins de l'écran, avec le
  // brouillage NO SIGNAL et un voile blanc pour le flash. On cache le brouillage pour voir l'image du PNG.
  function creerEcran(calque, coins) {
    const { largeur, hauteur } = tailleEcran(coins)
    const cadre = document.createElement('div')
    cadre.className = 'absolute top-0 left-0 origin-top-left overflow-hidden'
    cadre.style.width = `${largeur}px`
    cadre.style.height = `${hauteur}px`
    cadre.style.fontSize = '38px' // taille du texte NO SIGNAL, en pixels de l'image
    cadre.style.transform = perspective(coins, largeur, hauteur)

    const brouillage = document.createElement('div')
    brouillage.className = courant ? 'no-signal absolute inset-0' : 'absolute inset-0 bg-neutral-950'
    if (courant) brouillage.innerHTML = '<span>NO SIGNAL</span>'

    const flash = document.createElement('div')
    flash.className = 'absolute inset-0 bg-white opacity-0'

    cadre.append(brouillage, flash)
    calque.append(cadre)
    return { brouillage, flash, allume: false }
  }

  // Allume ou éteint un écran (numéro de 1 à 8), avec un flash blanc rapide
  function changerEcran(numero, allume) {
    const ecran = ecrans[numero - 1]
    if (!ecran || ecran.allume === allume) return
    ecran.allume = allume
    bruitage('ecran-allume')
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
      afficher(...TEXTES_TERMINAL.aide)
    },

    ls(argument) {
      const chemin = resoudre(argument)
      const element = trouver(chemin)
      if (element === undefined) return afficher(TEXTES_TERMINAL.introuvable('ls', argument))
      if (typeof element === 'string') {
        afficher(argument) // ls sur un fichier affiche juste son nom
        return chemin
      }
      // Comme sous Fedora : les dossiers en bleu gras, les fichiers en blanc
      const noms = Object.entries(element).flatMap(([nom, contenu], i) => [
        { texte: i > 0 ? '   ' : '' },
        { texte: nom, classe: typeof contenu === 'object' ? 'dossier' : '' },
      ])
      afficher(noms.length > 0 ? noms : '')
      return chemin
    },

    cd(argument = '~') {
      const chemin = resoudre(argument)
      const element = trouver(chemin)
      if (element === undefined) return afficher(TEXTES_TERMINAL.introuvable('cd', argument))
      if (typeof element === 'string') return afficher(TEXTES_TERMINAL.pasUnDossier(argument))
      dossier = chemin
      return chemin
    },

    cat(argument) {
      if (!argument) return afficher(TEXTES_TERMINAL.catSansFichier)
      const chemin = resoudre(argument)
      const element = trouver(chemin)
      if (element === undefined) return afficher(TEXTES_TERMINAL.introuvable('cat', argument))
      if (typeof element === 'object') return afficher(TEXTES_TERMINAL.estUnDossier(argument))
      afficher(element)
      return chemin
    },
  }

  function executer(texte) {
    afficher(ligneCommande(texte))
    const [nom, argument] = texte.trim().split(/\s+/)
    if (!nom) return

    historique.push(texte)
    if (!Object.hasOwn(COMMANDES, nom)) {
      afficher(TEXTES_TERMINAL.inconnue(nom))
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
    // mdp.txt lu : le boîtier s'allume et devient utilisable
    if (nom === 'cat' && chemin === ETAPES.at(-1).chemin && !codeLu) {
      codeLu = true
      voyant?.classList.add('voyant-allume')
      afficherMessage(T.codeTrouve)
    }
  }

  // true si "chemin" est "dossierParent" ou un de ses sous-dossiers.
  // Pour un fichier (étape "cat"), on regarde le dossier qui le contient.
  function estDansOuEgal(chemin, dossierParent) {
    if (typeof trouver(dossierParent) === 'string') dossierParent = resoudre(dossierParent + '/..')
    return chemin === dossierParent || chemin.startsWith(dossierParent + '/')
  }


  // --- Affichage du terminal -----------------------------------------------

  // Invite façon Fedora : [gardien@poste ~]$ (seul le nom du dossier courant est affiché)
  function invitation() {
    const nom = dossier === DOSSIER_DEPART ? '~' : dossier.split('/').pop() || '/'
    return `[gardien@poste ${nom}]$`
  }

  // Une ligne de commande tapée : invite en vert, commande en blanc
  function ligneCommande(texte) {
    return [{ texte: invitation(), classe: 'invite' }, { texte: ` ${texte}` }]
  }

  // Ajoute des lignes dans le terminal (aperçu et fenêtre).
  // Une ligne est soit un texte (en blanc), soit une liste de morceaux { texte, classe }.
  function afficher(...nouvelles) {
    lignes.push(...nouvelles)
    if (sortie) {
      dessinerLignes(sortie, lignes)
      sortie.scrollTop = sortie.scrollHeight
    }
    if (invite) invite.textContent = invitation()
    // L'écran vert ne montre que les dernières lignes, avec un curseur
    if (mini) dessinerLignes(mini, [...lignes.slice(-6), [...ligneCommande(''), { texte: '█' }]])
  }

  function dessinerLignes(conteneur, liste) {
    conteneur.replaceChildren(
      ...liste.map((ligne) => {
        const div = document.createElement('div')
        const morceaux = typeof ligne === 'string' ? [{ texte: ligne }] : ligne
        for (const { texte, classe } of morceaux) {
          const span = document.createElement('span')
          span.textContent = texte
          if (classe) span.className = classe
          div.append(span)
        }
        if (!div.textContent) div.textContent = '\u00a0' // garde la hauteur d'une ligne vide
        return div
      }),
    )
  }

  function creerMiniTerminal(room) {
    mini = placer(document.createElement('div'), TERMINAL)
    mini.className =
      'terminal pointer-events-none overflow-hidden p-[0.5cqw] text-[0.7cqw] leading-tight whitespace-pre-wrap'
    room.append(mini)
  }

  // Fenêtre du terminal : posée sur le bas de la room (écran vert + bureau),
  // pour laisser voir le mur d'écrans au-dessus. Pas de fond assombri.
  function creerFenetreTerminal(room) {
    fenetre = document.createElement('div')
    fenetre.className =
      'terminal absolute top-[48%] left-1/2 z-20 hidden h-[25cqw] w-[44cqw] -translate-x-1/2 flex-col overflow-hidden rounded-[0.5cqw] text-[0.95cqw] shadow-[0_1cqw_3cqw_rgb(0_0_0/0.8)]'

    fenetre.innerHTML = `
      <div class="relative flex shrink-0 items-center justify-center rounded-t-[0.5cqw] bg-[#2b2b2b] py-[0.4cqw] text-[0.85cqw] font-bold text-white/80">
        <span>gardien@poste:~</span>
        <button data-fermer class="absolute right-[0.6cqw] grid size-[1.3cqw] cursor-pointer place-items-center rounded-full bg-white/10 text-[0.7cqw] hover:bg-white/25" title="Fermer (Échap)">✕</button>
      </div>
      <div data-sortie class="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-[0.8cqw] pt-[0.6cqw] leading-snug whitespace-pre-wrap"></div>
      <label class="flex shrink-0 gap-[0.5cqw] px-[0.8cqw] pb-[0.6cqw]">
        <span data-invite class="invite whitespace-nowrap"></span>
        <input data-saisie class="min-w-0 flex-1 bg-transparent text-white caret-white outline-none"
          autocomplete="off" autocapitalize="off" spellcheck="false" />
      </label>`

    sortie = fenetre.querySelector('[data-sortie]')
    saisie = fenetre.querySelector('[data-saisie]')
    invite = fenetre.querySelector('[data-invite]')
    fenetre.querySelector('[data-fermer]').addEventListener('click', () => fermer(fenetre))
    // Un clic dans le texte remet le curseur dans le champ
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
    fermer(clavier)
    ouvrir(fenetre)
    afficher() // rafraîchit le texte de la fenêtre
    saisie.focus()
  }

  // --- Boîtier à code ------------------------------------------------------

  // Petit voyant rouge sur le boîtier : éteint au début, il clignote une fois mdp.txt lu
  function creerVoyant(room) {
    voyant = document.createElement('div')
    voyant.className = `voyant pointer-events-none absolute${codeLu ? ' voyant-allume' : ''}`
    voyant.style.left = `${BOITIER.x + BOITIER.largeur * 0.7}%`
    voyant.style.top = `${BOITIER.y + BOITIER.hauteur * 0.2}%`
    room.append(voyant)
  }

  function creerClavier(room) {
    clavier = document.createElement('div')
    clavier.className = 'absolute inset-0 z-20 hidden place-items-center bg-black/70'
    clavier.addEventListener('click', (e) => {
      if (e.target === clavier) fermer(clavier) // clic à côté = fermer
    })

    clavier.innerHTML = `
      <form data-boitier class="flex w-[30cqw] flex-col gap-[1.2cqw] rounded-md border border-white/30 bg-neutral-950 p-[2cqw] font-mono text-[1.2cqw]">
        <p class="tracking-widest text-white/70 uppercase">${T.boitierTitre}</p>
        <input data-code class="border border-white/30 bg-black px-[1cqw] py-[0.6cqw] tracking-[0.3em] uppercase outline-none placeholder:uppercase focus:border-white/70"
          placeholder="${T.boitierPlaceholder}" autocomplete="off" spellcheck="false" />
        <button class="cursor-pointer border border-white/30 py-[0.6cqw] uppercase hover:bg-white/10">${T.boitierValider}</button>
      </form>`

    const boitier = clavier.querySelector('[data-boitier]')
    const code = clavier.querySelector('[data-code]')

    boitier.addEventListener('submit', (e) => {
      e.preventDefault() // pas de rechargement de la page
      if (code.value.trim().toUpperCase() === MOT_DE_PASSE) {
        fermer(clavier)
        onSuccess()
      } else {
        refuser(boitier, code)
      }
    })

    room.append(clavier)
  }

  function ouvrirClavier() {
    if (!codeLu) {
      afficherMessage(T.boitierEteint)
      return
    }
    fermer(fenetre)
    ouvrir(clavier)
    clavier.querySelector('[data-code]').focus()
  }

  // Mauvais code : le boîtier tremble et passe au rouge, puis le champ se vide
  function refuser(boitier, code) {
    bruitage('erreur')
    gsap
      .timeline({ onComplete: () => (code.value = '') })
      .set(boitier, { borderColor: '#ef4444', color: '#ef4444' })
      .fromTo(boitier, { x: -12 }, { x: 12, duration: 0.06, repeat: 5, yoyo: true, ease: 'none' })
      .to(boitier, { x: 0, duration: 0.06 })
      .to(boitier, { borderColor: 'rgb(255 255 255 / 0.3)', color: '#fff', duration: 0.6 })
  }

  // Bon code : à brancher sur la suite. Pour l'instant, on termine le cauchemar.
  function onSuccess() {
    reussir(T.sortie, terminer, 'bureau')
  }

  // --- Ouverture / fermeture des fenêtres ------------------------------------

  function ouvrir(modale) {
    modale.classList.replace('hidden', modale === fenetre ? 'flex' : 'grid')
    gsap.fromTo(modale, { opacity: 0 }, { opacity: 1, duration: 0.2 })
  }

  function fermer(modale) {
    modale.classList.remove('flex', 'grid')
    modale.classList.add('hidden')
  }

  function echap(e) {
    if (e.key !== 'Escape') return
    fermer(fenetre)
    fermer(clavier)
  }

  // Un clic en dehors du terminal le ferme (le terminal n'a pas de fond assombri)
  function clicAcote(e) {
    if (!fenetre.contains(e.target)) fermer(fenetre)
  }

  afficherRooms([poste], 0, T.lieu)
}
