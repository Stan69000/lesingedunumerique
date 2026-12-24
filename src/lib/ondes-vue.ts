/** Appelle une seule fois quand le bloc est resté à l'écran quatre secondes : le voir passer ne compte pas. */
export function surLecture(bloc: Element, action: () => void, delai = 4000): void {
  if (!('IntersectionObserver' in window)) return;
  let minuteur = 0;
  const observateur = new IntersectionObserver(([entree]) => {
    clearTimeout(minuteur);
    // Un bloc plus haut que l'écran n'est jamais visible en entier : on regarde la place qu'il y prend.
    const assez = entree.isIntersecting && (entree.intersectionRatio >= 0.5 || entree.intersectionRect.height >= innerHeight * 0.4);
    if (assez) minuteur = window.setTimeout(() => { observateur.disconnect(); action(); }, delai);
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.5] });
  observateur.observe(bloc);
}
