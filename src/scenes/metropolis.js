import { afficherRooms, reussir } from '../engine/scenes.js'

const QUESTION = 'Je te suis dans la lumière et disparais dans le noir. Qui suis-je ?'
const REPONSE = 'ombre'

export function metropolis(terminer) {
  let passageLibre = false
  // Conserver la position du faisceau entre les vues.
  let x = 50
  let y = 25
  function ajouterObscurite(room, effet) {
    const voile = document.createElement('div')
    voile.className = 'obscurite-metropolis pointer-events-none absolute inset-0'
    room.append(voile)

    function eclairer() {
      voile.style.background = `radial-gradient(circle 7cqw at ${x}% ${y}%, transparent 20%, rgb(0 0 0 / 0.95))`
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

  const retourRue = () => afficherRooms([rue])
  const rue = {
    nom: 'Metropolis - Rue',
    image: 'img/metropolis/street.png',
    preparer(room) {
      ajouterObscurite(room)
      const halo = document.createElement('div')
      halo.className = 'lampadaire-metropolis pointer-events-none absolute'
      room.append(halo)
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
    image: 'img/metropolis/parking.png',
    preparer: ajouterObscurite,
    fleches: { droite: retourRue },
  }

  const panneau = {
    nom: 'Metropolis - Panneau de parking',
    image: 'img/metropolis/parking_sign.png',
    preparer: ajouterObscurite,
    fleches: { gauche: retourRue },
  }

  function preparerAscenseur(room) {
    ajouterObscurite(room, 'lumiere-ascenseur')
    if (passageLibre) return

    const monstre = document.createElement('img')
    monstre.src = 'img/metropolis/monster.png'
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

    const normaliser = texte => texte.trim().toLowerCase().replace(/^(?:[ldt]['’]|(?:la|le|une?|mon|ma|ton|ta)\s+)/, '')
    let evaporation
    dialogue.addEventListener('submit', (event) => {
      event.preventDefault()
      if (!champ.value.trim() || evaporation) return
      if (normaliser(champ.value) !== normaliser(REPONSE)) {
        champ.select()
        dialogue.animate([{ translate: '-1% 0' }, { translate: '1% 0' }, { translate: '0 0' }], 240)
        return
      }

      dialogue.remove()
      room.inert = true
      evaporation = monstre.animate([
        { opacity: 1, filter: 'blur(0)', transform: 'translateY(0)' },
        { opacity: 0, filter: 'blur(2cqw)', transform: 'translateY(-12%)' },
      ], { duration: 1500, easing: 'ease-in', fill: 'forwards' })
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
    image: 'img/metropolis/elevator.png',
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
    corps.src = 'img/metropolis/monster_elevator_headless.png'
    corps.alt = 'Une créature encadre le panneau de l’ascenseur'
    corps.className = 'pointer-events-none absolute inset-0 h-full w-full'

    // Pose de référence sur le décor 2560 × 1440. La tête pivote sur son centre.
    const tete = document.createElement('img')
    tete.src = 'img/metropolis/monster_head.png'
    tete.alt = ''
    tete.className = 'pointer-events-none absolute left-[80.6%] top-[45.3%] w-[25.04%] -translate-x-1/2 -translate-y-1/2'
    tete.style.transform = 'rotate(-124.4deg)'
    eclairerDecor(room, 'lumiere-boutons')
    room.append(corps, tete)
  }

  const boutons = {
    nom: 'Metropolis - Boutons de l’ascenseur',
    image: 'img/metropolis/elevator_buttons.png',
    preparer: preparerBoutons,
    fleches: { gauche: () => afficherRooms([ascenseur]) },
    // Sortie provisoire en attendant l’énigme de Metropolis.
    zones: [{
      nom: 'Lobby',
      x: 40.3, y: 52.8, largeur: 7.6, hauteur: 5,
      action: () => reussir('Les portes se referment.', terminer),
    }],
  }

  afficherRooms([rue], 0, 'Metropolis')
}
