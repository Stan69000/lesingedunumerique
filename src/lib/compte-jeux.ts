/** « 3 jeux et 1 outil » : partagé entre la construction du site et le script de la page. */
export function enCompte(nbJeux: number, nbOutils: number): string {
  const parties = [
    nbJeux > 0 && `${nbJeux} ${nbJeux > 1 ? 'jeux' : 'jeu'}`,
    nbOutils > 0 && `${nbOutils} ${nbOutils > 1 ? 'outils' : 'outil'}`,
  ].filter(Boolean);
  return parties.join(' et ') || 'Aucun jeu';
}
