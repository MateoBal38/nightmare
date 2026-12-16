// Tous les textes du jeu, au même endroit.
//
// Règles d'écriture :
//   - Le narrateur tutoie le joueur, au présent : « Tu entends… », jamais « je ».
//   - Ce que disent les cauchemars (créatures, voix) est entre « ».
//   - Les consignes d'interface restent courtes et neutres.
//   - Un indice reste abstrait : il oriente le regard, sans donner la réponse.
//
// Typographie : écrire normalement ' ... ? ! : « » et « 3 h 40 ».
// typographier() pose tout seul les apostrophes courbes, les points de suspension
// et les espaces insécables. Seul TEXTES_TERMINAL (bureau) est laissé brut, comme un vrai terminal.

const ESPACE = '\u00a0' // espace insécable, avant : et dans les guillemets
const FINE = '\u202f' // espace fine insécable, avant ? ! ;

// --- Le fil rouge : les cinq fragments ----------------------------------------
// Chaque cauchemar t'a volé un fragment de toi. Tu le reprends en t'échappant.
// Les cinq réunis permettent d'affronter l'Ombre, derrière le volet de ta chambre.
const FRAGMENTS = {
  metropolis: 'la Voix',
  bureau: 'le Regard',
  horloge: 'le Temps',
  pylone: 'la Lumière',
  dreamcore: 'le Souvenir',
}

export const TEXTES = typographier({
  fragments: FRAGMENTS,
  // Ligne ajoutée sous le message de sortie de chaque cauchemar
  fragmentRetrouve: (nom) => `Fragment retrouvé : ${nom}`,

  avertissement: {
    surtitre: 'Avant de dormir',
    titre: 'Avertissement',
    paragraphes: [
      {
        gras: 'Photosensibilité.',
        texte:
          'Ce jeu contient des lumières clignotantes, des flashs et des images soudaines qui peuvent provoquer des crises chez les personnes épileptiques ou photosensibles.',
      },
      {
        gras: 'Public averti.',
        texte:
          "Cauchemars, créatures, apparitions brusques : l'expérience est pensée pour mettre mal à l'aise. Elle est déconseillée aux plus jeunes.",
      },
    ],
    son: "Le son fait partie de l'expérience : un casque est conseillé. Tu peux le couper à tout moment avec l'icône en haut à gauche, ou la touche M.",
    entrer: "J'ai compris, entrer",
  },

  accueil: {
    texte: "Cinq cauchemars gardent ce que l'Ombre t'a pris. Reprends tout, avant le réveil.",
    commencer: "S'endormir",
    reprendre: 'Reprendre le rêve',
    recommencer: 'Recommencer depuis le début',
    pleinEcran: 'Le jeu passe en plein écran. Échap pour en sortir.',
  },

  // Juste après la vidéo d'introduction : la porte et la main rouge (scenes/nightmare.js)
  nightmare: "Tu cauchemardes une nouvelle fois. Pour t'en sortir, il va falloir que tu explores la source de tes peurs.",

  // Ensuite, le prologue : ta chambre, l'Ombre derrière le volet,
  // et les cinq fragments qu'elle t'arrache un à un
  prologue: {
    ouverture: "Chaque nuit, l'Ombre revient. Elle attend derrière le volet de ta chambre.",
    vol: "Pendant que tu dors, elle se nourrit de toi. Elle t'a déjà pris…",
    // Les cinq fragments, dans l'ordre des cauchemars (voir fragments plus haut)
    fragments: ['ta voix', 'ton regard', 'ton temps', 'ta lumière', 'tes souvenirs'],
    cachette: 'Elle les a cachés au fond de cinq cauchemars, là où tu ne voulais jamais retourner.',
    appel: "Va les reprendre. Réunis, ils seront assez forts pour la chasser.",
  },

  inventaire: {
    ajout: (nom) => `${nom} : ajouté à l'inventaire`,
  },

  cinematique: {
    passer: 'Passer ▸',
  },

  metropolis: {
    // Titre affiché à l'arrivée, et ce que ce cauchemar t'a pris (son fragment, sans le nommer)
    lieu: { titre: 'Metropolis', perte: 'Ici, ta voix ne porte plus.' },
    arrivee: 'Cet endroit te glace. Au loin, une lumière clignote.',
    // Le mot du parking est tiré au hasard à chaque partie
    arbre: (mot) => `Sous l'arbre, un murmure : « ${mot}. »`,
    papier: 'Une bombe de peinture noire... Il y avait des graffitis sur le parking.',
    panneau: "Quelque chose est accroché derrière le panneau...",
    silhouette: 'Cette chose te fixe sans bouger...',
    question: "« Un mot... L'homme enterré... Lequel ? »",
    placeholder: 'Ta réponse...',
    repondre: 'Répondre',
    creatureDissoute: 'La créature se dissout.',
    boutons: 'Tant d’étages. Un seul mène hors de cette ville.',
    // Après un mauvais étage (et la créature qui surgit)
    mauvaisEtage: '« Pas ici. Retourne voir le panneau P de plus près… et compte. »',
    sortie: "L'ascenseur s'élève. Sous toi, la ville s'éteint. Tu peux de nouveau parler.",
  },

  bureau: {
    lieu: { titre: 'Le poste de surveillance', perte: "Ici, ce sont eux qui regardent. Plus toi." },
    arrivee: 'Tout est éteint. Trouve le local électrique.',
    oeil: 'Il te surveille… Et si tu le filmais à ton tour ?',
    boutonBloque: "Il t’empêche d’appuyer sur le bouton…",
    cameraApparue: "Qui a posé cette caméra là… ?",
    camera: 'Une caméra. Il te faut un point de vue en hauteur.',
    installation: 'La caméra filme le local électrique. L’œil a disparu.',
    courant: 'Les écrans du poste de surveillance viennent de se rallumer.',
    codeTrouve: 'Sur le mur de gauche, quelque chose clignote.',
    boitierEteint: 'Un boîtier éteint. Il attend un mot que tu ne connais pas encore.',
    boitierTitre: 'Boîtier à code',
    boitierPlaceholder: 'Mot de passe',
    boitierValider: 'Valider',
    sortie: 'Le boîtier cède. Un à un, les yeux se ferment. Plus personne ne te regarde.',
  },

  horloge: {
    lieu: { titre: 'La salle des horloges', perte: "Ici, le temps ne t'appartient plus." },
    arrivee: 'Ces horloges ont fondu... Seules trois ont encore des aiguilles.',
    horlogeHaut: "Il ne lui reste qu'une petite aiguille, plantée sur le 4. Il est 4 h.",
    horlogeBasGauche: 'La petite aiguille tombe sur le 6, la grande sur le 2. Elle indique 6 h 10.',
    horlogeBasDroite: 'Seule sa grande aiguille tient encore, sur le 8. Elle compte 40 minutes.',
    salle: 'Une porte de lumière, et un carré étrange dans le mur du fond.',
    porteFermee: "La lumière est dure comme du verre. Ce n'est pas encore l'heure.",
    carreFerme: "Un carré de pierre froide, gravé d'un petit cadran. Il attend quelque chose qui fait tic-tac.",
    montreTremble: 'La montre tremble dans ta poche...',
    carreOuvert: 'Un cliquetis. Le carré du mur se déverrouille.',
    panneauTitre: "Le carré s'ouvre sur un cadran",
    heures: 'Heures',
    minutes: 'Minutes',
    valider: 'Arrêter le temps',
    bonneHeure: 'Un déclic. À gauche, la lumière frémit.',
    mauvaiseHeure: "Rien ne bouge. Le temps n'est pas encore complet.",
    sortie: 'Les aiguilles repartent. Tu traverses la lumière, et le temps est de nouveau à toi.',
  },

  pylone: {
    lieu: { titre: 'Le désert des lampadaires', perte: "Ici, ta lumière s'est éteinte." },
    arrivee: "Tout est si vide... Pourtant, quelque chose t'observe.",
    // À chaque ouverture du boîtier
    boitier: 'Ce lampadaire clignotait étrangement... Suis sa séquence, à partir de la lumière rouge.',
    erreur: 'Signal refusé. Regarde mieux la lumière.',
    sortie: "R, Ê, V, E. Le courant revient, le désert s'efface. La lumière reste avec toi.",
  },

  dreamcore: {
    lieu: { titre: 'Dreamcore', perte: "Ici, tu as oublié d'où tu viens." },
    arrivee: 'Cet endroit t’est familier. Trop familier...',
    maison: '... Tu ne devrais pas rester ici trop longtemps.',
    couteau: 'Il est écrit sur la lame que ce couteau sert à ouvrir les corps...',
    sortie: 'Le dernier ballon éclate. Quelque part, des enfants applaudissent. Tu te souviens : cette maison était la tienne.',
  },

  fin: {
    // Phrases qui apparaissent au fil du défilement
    phrases: [
      "L'Ombre t'attend derrière le volet.",
      "Elle n'a plus rien à te prendre.",
      'Le volet se lève.',
      'Enfin, un rêve.',
      'Puis, doucement, le jour.',
    ],
    // Consigne en bas de l'écran, selon l'avancement
    actions: [
      "Fais défiler pour affronter l'Ombre",
      'Fais défiler pour ouvrir le volet',
      'Fais défiler pour entrer dans le rêve',
      'Fais défiler pour te réveiller',
    ],
    titre: 'Réveil',
    texte: "Les cinq fragments sont réunis. L'Ombre n'a plus de prise sur toi. Dehors, il fait jour : tu peux ouvrir les yeux.",
    rejouer: 'Se rendormir',
    duree: (temps) => `Réveillé en ${temps}`,
    merci: "Merci d'avoir joué à Nightmare.",
  },
})

// Textes du terminal du bureau : laissés tels quels (guillemets droits, pas d'espaces insécables)
export const TEXTES_TERMINAL = {
  bienvenue: ['Poste de surveillance - session gardien', "Tape 'help' pour l'aide.", ''],
  fichiers: {
    notes: 'Ils sont dans les caméras. Les archives gardent tout.',
    cam01: 'Couloir B. Rien à signaler.',
    cam02: 'Parking. Rien à signaler.',
    cam03: 'Escalier. Quelque chose a bougé. Puis plus rien.',
    cam04: 'Signal perdu à 2h47. Enregistrement archivé.',
    mdp: (code) => `Code du boîtier : ${code}`,
  },
  aide: [
    'Commandes disponibles :',
    '  ls [dossier]     liste le contenu du dossier',
    '  cd <dossier>     entre dans un dossier (cd .. pour remonter)',
    '  cat <fichier>    affiche le contenu d’un fichier',
    '  help             affiche cette aide',
    'Flèche du haut : commandes précédentes.',
  ],
  introuvable: (commande, nom) => `${commande}: ${nom}: aucun fichier ou dossier de ce nom`,
  pasUnDossier: (nom) => `cd: ${nom}: n'est pas un dossier`,
  estUnDossier: (nom) => `cat: ${nom}: est un dossier`,
  catSansFichier: 'cat: il manque le nom du fichier',
  inconnue: (nom) => `${nom}: command not found`,
}

// ---------------------------------------------------------------------------


// Typographie française sur un texte
export function typo(texte) {
  return texte
    .replace(/\.\.\./g, '…')
    .replace(/'/g, '’')
    .replace(/\s*([?!;])/g, `${FINE}$1`)
    .replace(/\s+:/g, `${ESPACE}:`)
    .replace(/«\s*/g, `«${ESPACE}`)
    .replace(/\s*»/g, `${ESPACE}»`)
    .replace(/(\d) h (\d)/g, `$1${ESPACE}h${ESPACE}$2`) // 6 h 10
    .replace(/(\d) (?=\p{L})/gu, `$1${ESPACE}`) // 40 minutes, 4 h
}

// Applique typo() à tous les textes d'un objet, y compris ceux renvoyés par des fonctions
function typographier(valeur) {
  if (typeof valeur === 'string') return typo(valeur)
  if (typeof valeur === 'function') return (...args) => typo(valeur(...args))
  if (Array.isArray(valeur)) return valeur.map(typographier)
  return Object.fromEntries(Object.entries(valeur).map(([cle, v]) => [cle, typographier(v)]))
}
