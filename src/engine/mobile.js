// Sur téléphone ou tablette (écran tactile, ou fenêtre trop étroite), on prévient
// que le jeu est pensé pour un ordinateur : torche à la souris, terminal au clavier,
// immobilité de la souris dans la chambre... Le joueur peut quand même continuer.
const PETIT_ECRAN = '(pointer: coarse), (max-width: 820px)'
const CLE = 'nightmare-mobile-ignore'

export function surveillerMobile() {
  const requete = window.matchMedia(PETIT_ECRAN)
  let message = null

  function mettreAJour() {
    const ignore = sessionStorage.getItem(CLE) === '1'
    if (requete.matches && !ignore) message ??= afficher()
    else {
      message?.remove()
      message = null
    }
  }

  function afficher() {
    const ecran = document.createElement('div')
    ecran.className =
      'fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black px-8 py-12 text-center text-[#e9e4dc]'
    ecran.innerHTML = `
      <div class="flex max-w-[34ch] flex-col items-center gap-6">
        <svg viewBox="0 0 48 32" class="w-16 text-[#e9e4dc]/70" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <rect x="6" y="3" width="36" height="22" rx="1.5"/><path d="M2 29h44"/>
        </svg>
        <p class="text-xs tracking-[0.4em] text-[#e9e4dc]/50 uppercase">Nightmare</p>
        <h1 class="font-serif text-3xl leading-tight">À jouer sur ordinateur</h1>
        <div class="h-px w-12 bg-[#e9e4dc]/40"></div>
        <p class="leading-relaxed text-[#e9e4dc]/80">
          Les énigmes se jouent à la souris et au clavier, en plein écran.
          Ouvre le jeu sur un ordinateur pour en profiter.
        </p>
        <button class="mt-2 cursor-pointer text-sm tracking-widest text-[#e9e4dc]/50 underline underline-offset-4 hover:text-[#e9e4dc]">
          Continuer quand même
        </button>
      </div>`
    ecran.querySelector('button').addEventListener('click', () => {
      sessionStorage.setItem(CLE, '1')
      mettreAJour()
    })
    document.body.append(ecran)
    return ecran
  }

  requete.addEventListener('change', mettreAJour)
  mettreAJour()
}
